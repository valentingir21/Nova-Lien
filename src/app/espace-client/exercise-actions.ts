"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays, parisYmd } from "@/lib/domain/dates";
import { refreshAutoMilestones } from "@/lib/espace/milestones";
import { adminInbox, sendNotification } from "@/lib/notifications/send";
import { adminBlockedEmail } from "@/lib/notifications/templates";
import { appUrl } from "@/lib/url";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const uuid = z.string().uuid();
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const feeling = z.enum(["easy", "mixed", "hard"]).nullable().optional();
const shortText = (n: number) => z.string().trim().max(n).nullable().optional();

async function client() {
  try {
    return await assertClient();
  } catch {
    return null;
  }
}

/* ============================ Coches (file hors ligne) ============================ */

const opSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("log"),
    op: uuid,
    exerciseId: uuid,
    dogId: uuid,
    day: ymd,
    slot: z.number().int().min(1).max(50).nullable(),
    source: z.enum(["check", "guided", "walk", "situation"]),
    feeling,
    note: shortText(2000),
    doneBy: shortText(60),
    at: z.number().optional(),
  }),
  z.object({
    kind: z.literal("unlog"),
    op: uuid,
    exerciseId: uuid,
    dogId: uuid,
    day: ymd,
    slot: z.number().int().min(1).max(50).nullable(),
    targetOp: uuid.nullable().optional(),
    at: z.number().optional(),
  }),
  z.object({
    kind: z.literal("patch"),
    op: uuid,
    targetOp: uuid,
    exerciseId: uuid,
    dogId: uuid,
    day: ymd,
    slot: z.null(),
    feeling,
    note: shortText(2000),
    doneBy: shortText(60),
    at: z.number().optional(),
  }),
]);

export type SyncResult = { ok: true; done: string[]; rejected: { op: string; error: string }[] } | { ok: false; error: string };

/**
 * Rejoue les actions de la file d'attente, dans l'ordre.
 * Idempotent : une action déjà appliquée (même op) est simplement confirmée.
 * Une action refusée (jour trop ancien, exercice clôturé…) est rendue au client
 * pour qu'il la retire de sa file, sans bloquer les suivantes.
 */
export async function syncExerciseOps(raw: unknown[]): Promise<SyncResult> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client (l'aperçu est en lecture seule)." };
  if (!Array.isArray(raw) || raw.length > 200) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const today = parisYmd();
  const done: string[] = [];
  const rejected: { op: string; error: string }[] = [];
  const dogs = new Set<string>();

  for (const item of raw) {
    const p = opSchema.safeParse(item);
    if (!p.success) {
      const op = (item as { op?: string })?.op;
      if (op) rejected.push({ op, error: "Action invalide." });
      continue;
    }
    const o = p.data;
    if (o.day > addDays(today, 1)) {
      rejected.push({ op: o.op, error: "On ne peut pas cocher un jour à venir." });
      continue;
    }
    if (o.day < addDays(today, -30)) {
      rejected.push({ op: o.op, error: "Ce jour est trop ancien pour être modifié." });
      continue;
    }
    if (o.kind === "log") {
      const { error } = await supabase.rpc("log_exercise", {
        p_op: o.op,
        p_exercise: o.exerciseId,
        p_day: o.day,
        p_slot: o.slot ?? undefined,
        p_source: o.source,
        p_feeling: o.feeling ?? undefined,
        p_note: o.note ?? undefined,
        p_done_by: o.doneBy ?? undefined,
      });
      if (error) {
        // Erreur réseau ou base temporaire : on garde l'action pour plus tard.
        if (error.code === "42501" || error.code === "P0002" || error.code === "23514") rejected.push({ op: o.op, error: "Cet exercice n'est plus ouvert aux coches." });
        else return { ok: true, done, rejected };
        continue;
      }
    } else if (o.kind === "unlog") {
      let q = supabase.from("exercise_logs").delete().eq("exercise_id", o.exerciseId).eq("day", o.day);
      q = o.targetOp ? q.eq("op_id", o.targetOp) : o.slot != null ? q.eq("slot", o.slot) : q.eq("op_id", o.op);
      const { error } = await q;
      if (error) return { ok: true, done, rejected };
    } else {
      const patch: { feeling?: string | null; note?: string | null; done_by?: string | null } = {};
      if (o.feeling !== undefined) patch.feeling = o.feeling;
      if (o.note !== undefined) patch.note = o.note || null;
      if (o.doneBy !== undefined) patch.done_by = o.doneBy || null;
      const { error } = await supabase.from("exercise_logs").update(patch).eq("op_id", o.targetOp);
      if (error) return { ok: true, done, rejected };
    }
    done.push(o.op);
    dogs.add(o.dogId);
  }

  for (const d of dogs) {
    const { data: owned } = await supabase.from("dogs").select("id").eq("id", d).maybeSingle();
    if (owned) await refreshAutoMilestones(d);
  }
  if (done.length) revalidatePath("/espace-client", "layout");
  return { ok: true, done, rejected };
}

/** Photo ou vidéo jointe à une coche (mode guidé, « Montrer à Amandine »). */
export async function attachLogMedia(input: { op: string; dogId: string; path: string; kind: "image" | "video" }): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  const p = z.object({ op: uuid, dogId: uuid, path: z.string().max(300), kind: z.enum(["image", "video"]) }).safeParse(input);
  if (!p.success || !p.data.path.startsWith(`${p.data.dogId}/exercises/`)) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("exercise_logs")
    .update({ media_path: p.data.path, media_kind: p.data.kind })
    .eq("op_id", p.data.op)
    .eq("dog_id", p.data.dogId)
    .select("id");
  if (error || !data?.length) return { ok: false, error: "Le fichier n'a pas pu être joint (la coche est-elle synchronisée ?)." };
  revalidatePath("/espace-client/exercices", "layout");
  return { ok: true };
}

/* ============================ Échanges avec Amandine ============================ */

const threadSchema = z.object({
  exerciseId: uuid,
  dogId: uuid,
  kind: z.enum(["blocked", "show", "level_request"]),
  body: z.string().trim().max(4000).optional().default(""),
  mediaPath: z.string().max(300).nullable().optional(),
  mediaKind: z.enum(["image", "video"]).nullable().optional(),
});

/** « Ça bloque », « Montrer à Amandine » ou « On est prêts pour le niveau suivant ». */
export async function createThread(input: z.input<typeof threadSchema>): Promise<Result<{ id: string }>> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const p = threadSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Requête invalide." };
  const { exerciseId, dogId, kind, body, mediaPath, mediaKind } = p.data;
  if (mediaPath && !mediaPath.startsWith(`${dogId}/exercises/`)) return { ok: false, error: "Fichier invalide." };
  if (kind !== "level_request" && !body && !mediaPath) return { ok: false, error: "Décrivez en quelques mots ce qui se passe, ou ajoutez une vidéo." };
  const supabase = await createClient();

  if (kind === "level_request") {
    const { data: pending } = await supabase.from("exercise_threads").select("id").eq("exercise_id", exerciseId).eq("kind", "level_request").eq("status", "open").maybeSingle();
    if (pending) return { ok: false, error: "Votre demande est déjà entre les mains d'Amandine." };
  }
  const { data: th, error } = await supabase.from("exercise_threads").insert({ exercise_id: exerciseId, dog_id: dogId, kind }).select("id").single();
  if (error || !th) return { ok: false, error: "Votre message n'a pas pu être envoyé." };
  const text = body || (kind === "level_request" ? "Nous pensons être prêts pour le niveau suivant." : null);
  if (text || mediaPath) {
    const { error: mErr } = await supabase.from("exercise_messages").insert({
      thread_id: th.id,
      dog_id: dogId,
      body: text,
      media_path: mediaPath ?? null,
      media_kind: mediaPath ? (mediaKind ?? "video") : null,
    });
    if (mErr) return { ok: false, error: "Votre message n'a pas pu être envoyé." };
  }

  // E-mail à Amandine envoyé après la réponse : le client a son accusé tout de suite.
  if (kind === "blocked") after(async () => {
    const db = createAdminClient();
    const [{ data: settings }, { data: ex }] = await Promise.all([
      db.from("settings").select("admin_block_email").eq("id", 1).maybeSingle(),
      db.from("duo_exercises").select("title, dogs(name, clients(first_name, last_name))").eq("id", exerciseId).maybeSingle(),
    ]);
    if (settings?.admin_block_email !== false && ex) {
      const dog = ex.dogs as unknown as { name: string; clients: { first_name: string; last_name: string } };
      await sendNotification("email", {
        kind: "exercise_blocked_admin",
        to: await adminInbox(),
        relatedId: th.id,
        email: adminBlockedEmail({
          clientName: `${dog.clients.first_name} ${dog.clients.last_name}`.trim(),
          dogName: dog.name,
          exercise: ex.title,
          body: body || null,
          url: `${appUrl()}/admin/dossiers/${dogId}?onglet=exercices#echanges`,
        }),
      });
    }
  });
  revalidatePath("/espace-client/exercices", "layout");
  return { ok: true, id: th.id };
}

/** Le client complète un échange (précision, nouvelle vidéo). */
export async function addThreadMessage(input: { threadId: string; dogId: string; body?: string; mediaPath?: string | null; mediaKind?: "image" | "video" | null }): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  const p = z
    .object({ threadId: uuid, dogId: uuid, body: z.string().trim().max(4000).optional(), mediaPath: z.string().max(300).nullable().optional(), mediaKind: z.enum(["image", "video"]).nullable().optional() })
    .safeParse(input);
  if (!p.success || (!p.data.body && !p.data.mediaPath)) return { ok: false, error: "Message vide." };
  if (p.data.mediaPath && !p.data.mediaPath.startsWith(`${p.data.dogId}/exercises/`)) return { ok: false, error: "Fichier invalide." };
  const supabase = await createClient();
  const { error } = await supabase.from("exercise_messages").insert({
    thread_id: p.data.threadId,
    dog_id: p.data.dogId,
    body: p.data.body || null,
    media_path: p.data.mediaPath ?? null,
    media_kind: p.data.mediaPath ? (p.data.mediaKind ?? "video") : null,
  });
  if (error) return { ok: false, error: "Message non envoyé." };
  revalidatePath("/espace-client/exercices", "layout");
  return { ok: true };
}

/** Le client a lu les réponses d'Amandine sur un exercice. */
export async function markRepliesRead(exerciseId: string): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  if (!uuid.safeParse(exerciseId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  await supabase.from("exercise_threads").update({ client_read_at: new Date().toISOString() }).eq("exercise_id", exerciseId).neq("status", "open").is("client_read_at", null);
  return { ok: true };
}

/* ============================ Organisation ============================ */

/** Jours choisis pour un exercice « X fois par semaine ». */
export async function setDayPlan(input: { exerciseId: string; dogId: string; weekdays: number[] }): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  const p = z.object({ exerciseId: uuid, dogId: uuid, weekdays: z.array(z.number().int().min(1).max(7)).max(7) }).safeParse(input);
  if (!p.success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("exercise_day_plans")
    .upsert({ exercise_id: p.data.exerciseId, dog_id: p.data.dogId, weekdays: [...new Set(p.data.weekdays)].sort() }, { onConflict: "exercise_id" });
  if (error) return { ok: false, error: "Vos jours n'ont pas pu être enregistrés." };
  revalidatePath("/espace-client", "layout");
  return { ok: true };
}

/** Mettre l'entraînement en pause (chien malade, vacances, chaleurs). */
export async function addPause(input: { dogId: string; start: string; end: string; reason?: string }): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  const p = z.object({ dogId: uuid, start: ymd, end: ymd, reason: z.string().trim().max(200).optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "Dates invalides." };
  const today = parisYmd();
  if (p.data.end < p.data.start) return { ok: false, error: "La date de fin doit suivre la date de début." };
  if (p.data.start < addDays(today, -7)) return { ok: false, error: "Une pause peut commencer au plus tôt il y a 7 jours." };
  if (p.data.end > addDays(p.data.start, 90)) return { ok: false, error: "Une pause dure 90 jours au maximum." };
  const supabase = await createClient();
  const { error } = await supabase.from("duo_pauses").insert({ dog_id: p.data.dogId, start_date: p.data.start, end_date: p.data.end, reason: p.data.reason || null });
  if (error) return { ok: false, error: "La pause n'a pas pu être enregistrée." };
  revalidatePath("/espace-client", "layout");
  return { ok: true };
}

/** Reprendre plus tôt : la pause s'arrête hier (ou disparaît si elle n'a pas commencé). */
export async function endPause(pauseId: string): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  if (!uuid.safeParse(pauseId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const today = parisYmd();
  const { data: pause } = await supabase.from("duo_pauses").select("id, start_date").eq("id", pauseId).maybeSingle();
  if (!pause) return { ok: false, error: "Pause introuvable." };
  const { error } =
    pause.start_date >= today
      ? await supabase.from("duo_pauses").delete().eq("id", pauseId)
      : await supabase.from("duo_pauses").update({ end_date: addDays(today, -1) }).eq("id", pauseId);
  if (error) return { ok: false, error: "Action impossible." };
  revalidatePath("/espace-client", "layout");
  return { ok: true };
}

/* ============================ Rappels et push ============================ */

const reminderSchema = z.object({
  enabled: z.boolean(),
  at_time: z.string().regex(/^([01]\d|2[0-3]):(00|15|30|45)$/),
  weekdays: z.array(z.number().int().min(1).max(7)).min(1, "Choisissez au moins un jour.").max(7),
  via_push: z.boolean(),
  via_email: z.boolean(),
});

export async function saveReminderPrefs(input: z.input<typeof reminderSchema>): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const p = reminderSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Réglage invalide." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("reminder_preferences")
    .upsert({ client_id: viewer.clientId, ...p.data, weekdays: [...new Set(p.data.weekdays)].sort() }, { onConflict: "client_id" });
  if (error) return { ok: false, error: "Le rappel n'a pas pu être enregistré." };
  revalidatePath("/espace-client/compte");
  return { ok: true };
}

const subSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(300), auth: z.string().min(5).max(200) }),
});

/** Enregistre l'abonnement push de cet appareil (un même appareil n'est abonné qu'une fois). */
export async function savePushSubscription(sub: unknown, userAgent?: string): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const p = subSchema.safeParse(sub);
  if (!p.success) return { ok: false, error: "Abonnement invalide." };
  // L'appareil a pu être abonné par un autre compte : on remplace (clé secrète, après vérification du client).
  const db = createAdminClient();
  await db.from("push_subscriptions").delete().eq("endpoint", p.data.endpoint);
  const { error } = await db.from("push_subscriptions").insert({
    client_id: viewer.clientId,
    user_id: viewer.userId,
    endpoint: p.data.endpoint,
    p256dh: p.data.keys.p256dh,
    auth: p.data.keys.auth,
    user_agent: (userAgent ?? "").slice(0, 300) || null,
  });
  if (error) return { ok: false, error: "Les notifications n'ont pas pu être activées." };
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return { ok: true };
}

/** Notification de test sur les appareils du client (depuis « Mon compte »). */
export async function sendTestPush(): Promise<Result<{ sent: number }>> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const { sendPushToClient } = await import("@/lib/notifications/push");
  const res = await sendPushToClient(viewer.clientId, { title: "NOVA LIEN", body: "Les rappels sont bien activés sur cet appareil.", url: "/espace-client/exercices", tag: "test" }, { kind: "push_test" });
  if (res.status === "skipped") return { ok: false, error: "Notifications non configurées sur le serveur, ou aucun appareil abonné." };
  if (res.status === "failed") return { ok: false, error: "La notification n'a pas pu partir." };
  return { ok: true, sent: res.sent };
}
