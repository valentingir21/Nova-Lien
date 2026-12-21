"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parisYmd } from "@/lib/domain/dates";
import { loadSinceLastSession, sinceLastSessionText } from "@/lib/admin/since";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyClient } from "@/lib/notifications/notify";

async function notifyExercise(exerciseId: string, kind: "admin_reply" | "level_validated", title: string, body: string) {
  const db = createAdminClient();
  const { data: ex } = await db.from("duo_exercises").select("dog_id, dogs(client_id)").eq("id", exerciseId).single();
  const clientId = (ex?.dogs as unknown as { client_id: string } | null)?.client_id;
  if (!ex || !clientId) return;
  await notifyClient({ clientId, dogId: ex.dog_id, kind, title, body, url: `/espace-client/exercices/${exerciseId}${kind === "admin_reply" ? "#echanges" : "#historique"}`, section: "exercices" });
}

type R<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const uuid = z.string().uuid();
const fail = (error: string) => ({ ok: false as const, error });

async function guard() {
  try {
    return await assertAdmin();
  } catch {
    return null;
  }
}

/* ============================ Bibliothèque ============================ */

export async function createExerciseTemplate() {
  if (!(await guard())) redirect("/connexion");
  const supabase = await createClient();
  const { data } = await supabase.from("exercise_templates").insert({ title: "Nouvel exercice", status: "draft" }).select("id").single();
  if (data) {
    await supabase.from("exercise_template_levels").insert({ template_id: data.id, position: 1, name: "À la maison" });
    await supabase.from("exercise_template_steps").insert({ template_id: data.id, position: 1, body: "" });
  }
  redirect(data ? `/admin/modeles/exercices/${data.id}` : "/admin/modeles");
}

/** Duplique un modèle complet (niveaux, étapes, médias), en brouillon. */
export async function duplicateTemplate(id: string) {
  if (!(await guard())) redirect("/connexion");
  if (!uuid.safeParse(id).success) redirect("/admin/modeles");
  const supabase = await createClient();
  const [{ data: t }, { data: levels }, { data: steps }, { data: media }] = await Promise.all([
    supabase.from("exercise_templates").select("*").eq("id", id).single(),
    supabase.from("exercise_template_levels").select("*").eq("template_id", id).order("position"),
    supabase.from("exercise_template_steps").select("*").eq("template_id", id).order("position"),
    supabase.from("exercise_template_media").select("*").eq("template_id", id).order("position"),
  ]);
  if (!t) redirect("/admin/modeles");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, created_at, updated_at, updated_by, ...rest } = t;
  const { data: copy } = await supabase
    .from("exercise_templates")
    .insert({ ...rest, title: `${t.title} (copie)`, status: "draft", is_example: false, is_demo: false })
    .select("id")
    .single();
  if (!copy) redirect(`/admin/modeles/exercices/${id}`);
  if (levels?.length)
    await supabase.from("exercise_template_levels").insert(levels.map((l) => ({ template_id: copy.id, position: l.position, name: l.name, context: l.context, advance_criteria: l.advance_criteria, back_criteria: l.back_criteria })));
  if (steps?.length) await supabase.from("exercise_template_steps").insert(steps.map((x) => ({ template_id: copy.id, position: x.position, body: x.body, tip: x.tip })));
  if (media?.length) await supabase.from("exercise_template_media").insert(media.map((m) => ({ template_id: copy.id, resource_id: m.resource_id, position: m.position })));
  void created_at;
  void updated_at;
  void updated_by;
  redirect(`/admin/modeles/exercices/${copy.id}`);
}

export async function setTemplateStatus(id: string, status: "draft" | "published"): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = await supabase.from("exercise_templates").update({ status }).eq("id", id);
  if (error) return fail("Action impossible.");
  revalidatePath("/admin/modeles", "layout");
  return { ok: true };
}

export async function deleteTemplate(id: string) {
  if (!(await guard())) redirect("/connexion");
  const supabase = await createClient();
  await supabase.from("exercise_templates").delete().eq("id", id);
  redirect("/admin/modeles");
}

type ChildTable = "exercise_template_levels" | "exercise_template_steps";

export async function addTemplateChild(table: ChildTable, templateId: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(templateId).success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: last } = await supabase.from(table).select("position").eq("template_id", templateId).order("position", { ascending: false }).limit(1).maybeSingle();
  const position = (last?.position ?? 0) + 1;
  const { error } =
    table === "exercise_template_levels"
      ? await supabase.from(table).insert({ template_id: templateId, position, name: `Niveau ${position}` })
      : await supabase.from(table).insert({ template_id: templateId, position, body: "" });
  if (error) return fail("Ajout impossible.");
  revalidatePath(`/admin/modeles/exercices/${templateId}`);
  return { ok: true };
}

/** Déplace une étape ou un niveau d'un cran (et renumérote proprement). */
export async function moveTemplateChild(table: ChildTable, id: string, dir: -1 | 1): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: row } = await supabase.from(table).select("template_id").eq("id", id).single();
  if (!row) return fail("Introuvable.");
  const { data: rows } = await supabase.from(table).select("id, position").eq("template_id", row.template_id).order("position");
  const list = [...(rows ?? [])];
  const i = list.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return { ok: true };
  [list[i], list[j]] = [list[j], list[i]];
  for (let k = 0; k < list.length; k++) if (list[k].position !== k + 1) await supabase.from(table).update({ position: k + 1 }).eq("id", list[k].id);
  revalidatePath(`/admin/modeles/exercices/${row.template_id}`);
  return { ok: true };
}

export async function deleteTemplateChild(table: ChildTable, id: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data: row } = await supabase.from(table).delete().eq("id", id).select("template_id").maybeSingle();
  if (row) {
    const { data: rows } = await supabase.from(table).select("id, position").eq("template_id", row.template_id).order("position");
    for (let k = 0; k < (rows ?? []).length; k++) if (rows![k].position !== k + 1) await supabase.from(table).update({ position: k + 1 }).eq("id", rows![k].id);
    revalidatePath(`/admin/modeles/exercices/${row.template_id}`);
  }
  return { ok: true };
}

export async function toggleTemplateMedia(templateId: string, resourceId: string, on: boolean): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!uuid.safeParse(templateId).success || !uuid.safeParse(resourceId).success) return fail("Requête invalide.");
  const supabase = await createClient();
  if (on) {
    const { count } = await supabase.from("exercise_template_media").select("id", { count: "exact", head: true }).eq("template_id", templateId);
    const { error } = await supabase.from("exercise_template_media").upsert({ template_id: templateId, resource_id: resourceId, position: (count ?? 0) + 1 }, { onConflict: "template_id,resource_id", ignoreDuplicates: true });
    if (error) return fail("Média non ajouté.");
  } else {
    await supabase.from("exercise_template_media").delete().eq("template_id", templateId).eq("resource_id", resourceId);
  }
  revalidatePath(`/admin/modeles/exercices/${templateId}`);
  return { ok: true };
}

/* ============================ Exercices d'un duo ============================ */

/**
 * Assigne un exercice à un duo, depuis un compte rendu (reportId) ou
 * directement depuis le dossier. Les réglages du modèle servent de point de départ.
 */
export async function assignExercise(input: { dogId: string; templateId?: string | null; reportId?: string | null }): Promise<R<{ id: string }>> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = z.object({ dogId: uuid, templateId: uuid.nullable().optional(), reportId: uuid.nullable().optional() }).safeParse(input);
  if (!p.success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { dogId, templateId, reportId } = p.data;
  let start = parisYmd();
  let end: string | null = null;
  let position = 1;
  if (reportId) {
    const { data: rep } = await supabase.from("session_reports").select("dog_id, session_date, next_appointment_id").eq("id", reportId).single();
    if (!rep || rep.dog_id !== dogId) return fail("Compte rendu introuvable.");
    start = parisYmd(rep.session_date);
    if (rep.next_appointment_id) {
      const { data: n } = await supabase.from("appointments").select("starts_at").eq("id", rep.next_appointment_id).maybeSingle();
      if (n) end = parisYmd(n.starts_at);
    }
    const { count } = await supabase.from("duo_exercises").select("id", { count: "exact", head: true }).eq("report_id", reportId);
    position = (count ?? 0) + 1;
  }
  let row: Record<string, unknown> = { title: "Nouvel exercice", frequency_type: "daily", frequency_target: 1 };
  if (templateId) {
    const [{ data: t }, { count: levels }] = await Promise.all([
      supabase.from("exercise_templates").select("title, category, frequency_type, frequency_target, duration_minutes, resource_id").eq("id", templateId).single(),
      supabase.from("exercise_template_levels").select("id", { count: "exact", head: true }).eq("template_id", templateId),
    ]);
    if (!t) return fail("Modèle introuvable.");
    row = { ...t, template_id: templateId, current_level: (levels ?? 0) > 0 ? 1 : null };
  }
  const { data, error } = await supabase
    .from("duo_exercises")
    .insert({ ...(row as { title: string }), dog_id: dogId, report_id: reportId ?? null, start_date: start, end_date: end, position })
    .select("id")
    .single();
  if (error || !data) return fail("Exercice non ajouté.");
  if (reportId) revalidatePath(`/admin/comptes-rendus/${reportId}`);
  revalidatePath(`/admin/dossiers/${dogId}`);
  return { ok: true, id: data.id };
}

export async function setExerciseStatus(id: string, status: "active" | "paused" | "done"): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("duo_exercises")
    .update({ status, closed_at: status === "done" ? new Date().toISOString() : null })
    .eq("id", id)
    .select("dog_id")
    .single();
  if (error || !data) return fail("Action impossible.");
  revalidatePath(`/admin/dossiers/${data.dog_id}`);
  return { ok: true };
}

export async function deleteExercise(id: string, path: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { error } = await supabase.from("duo_exercises").delete().eq("id", id);
  if (error) return fail("Suppression impossible.");
  revalidatePath(path);
  return { ok: true };
}

/**
 * Change le niveau (c'est TOUJOURS Amandine qui valide). Un passage vers un
 * niveau supérieur crée un jalon « niveau » chez le client, le plus valorisé.
 * Si la demande vient du client (threadId), elle est close avec la réponse.
 */
export async function setExerciseLevel(input: { exerciseId: string; level: number; threadId?: string | null; message?: string | null }): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = z.object({ exerciseId: uuid, level: z.number().int().min(1).max(30), threadId: uuid.nullable().optional(), message: z.string().trim().max(4000).nullable().optional() }).safeParse(input);
  if (!p.success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: ex } = await supabase.from("duo_exercises").select("id, dog_id, title, template_id, current_level").eq("id", p.data.exerciseId).single();
  if (!ex) return fail("Exercice introuvable.");
  const { data: lvl } = ex.template_id
    ? await supabase.from("exercise_template_levels").select("name").eq("template_id", ex.template_id).eq("position", p.data.level).maybeSingle()
    : { data: null };
  const { error } = await supabase.from("duo_exercises").update({ current_level: p.data.level }).eq("id", ex.id);
  if (error) return fail("Niveau non modifié.");
  const up = p.data.level > (ex.current_level ?? 0);
  if (up) {
    await supabase.from("milestones").insert({
      dog_id: ex.dog_id,
      exercise_id: ex.id,
      day: parisYmd(),
      kind: "level",
      title: `Nouveau niveau : ${ex.title}`,
      description: lvl ? `Niveau ${p.data.level} : ${lvl.name}, validé par Amandine.` : `Niveau ${p.data.level}, validé par Amandine.`,
    });
  }
  if (p.data.threadId) {
    const now = new Date().toISOString();
    await supabase.from("exercise_threads").update({ status: "closed", decision: "approved", admin_read_at: now, resolved_at: now }).eq("id", p.data.threadId);
    await supabase.from("exercise_messages").insert({
      thread_id: p.data.threadId,
      dog_id: ex.dog_id,
      author_role: "admin",
      body: p.data.message || `C'est validé, bravo à vous deux ! On passe au niveau ${p.data.level}${lvl ? ` : ${lvl.name}` : ""}.`,
    });
  }
  if (up) await notifyExercise(ex.id, "level_validated", "Nouveau niveau validé", `${ex.title} : ${lvl ? `niveau ${p.data.level}, ${lvl.name}` : `niveau ${p.data.level}`}. Bravo à vous deux !`);
  revalidatePath(`/admin/dossiers/${ex.dog_id}`);
  revalidatePath("/admin");
  return { ok: true };
}

/* ============================ Échanges ============================ */

/** Réponse écrite d'Amandine (visible dans l'historique de l'exercice côté client). */
export async function replyThread(input: { threadId: string; body: string; decline?: boolean; close?: boolean }): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = z.object({ threadId: uuid, body: z.string().trim().min(1, "Écrivez votre réponse.").max(4000), decline: z.boolean().optional(), close: z.boolean().optional() }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Requête invalide.");
  const supabase = await createClient();
  const { data: th } = await supabase.from("exercise_threads").select("id, dog_id, kind, exercise_id").eq("id", p.data.threadId).single();
  if (!th) return fail("Échange introuvable.");
  const { error } = await supabase.from("exercise_messages").insert({ thread_id: th.id, dog_id: th.dog_id, author_role: "admin", body: p.data.body });
  if (error) return fail("Réponse non envoyée.");
  const now = new Date().toISOString();
  await supabase
    .from("exercise_threads")
    .update({
      status: p.data.close || p.data.decline ? "closed" : "answered",
      decision: p.data.decline ? "declined" : undefined,
      admin_read_at: now,
      resolved_at: p.data.close || p.data.decline ? now : null,
      client_read_at: null,
    })
    .eq("id", th.id);
  await notifyExercise(th.exercise_id, "admin_reply", "Amandine vous a répondu", p.data.body.slice(0, 160));
  revalidatePath(`/admin/dossiers/${th.dog_id}`);
  revalidatePath("/admin");
  return { ok: true };
}

export async function markThreadRead(threadId: string): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const supabase = await createClient();
  const { data } = await supabase.from("exercise_threads").update({ admin_read_at: new Date().toISOString() }).eq("id", threadId).is("admin_read_at", null).select("dog_id").maybeSingle();
  if (data) revalidatePath(`/admin/dossiers/${data.dog_id}`);
  revalidatePath("/admin");
  return { ok: true };
}

/* ============================ Préparer la séance suivante ============================ */

const REPORT_SECTIONS = ["context", "worked_details", "observations", "vigilance", "wins"] as const;

/** Insère le résumé « Depuis la dernière séance » à la fin d'une section du compte rendu (modifiable ensuite). */
export async function insertSinceSummary(reportId: string, field: (typeof REPORT_SECTIONS)[number]): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  if (!REPORT_SECTIONS.includes(field) || !uuid.safeParse(reportId).success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: r } = await supabase.from("session_reports").select("id, dog_id, session_date, context, worked_details, observations, vigilance, wins").eq("id", reportId).single();
  if (!r) return fail("Compte rendu introuvable.");
  const before = (r[field] ?? "").trim();
  const text = sinceLastSessionText(await loadSinceLastSession(supabase, r));
  const { error } = await supabase
    .from("session_reports")
    .update({ [field]: before ? `${before}\n\n${text}` : text } as Record<(typeof REPORT_SECTIONS)[number], string>)
    .eq("id", reportId);
  if (error) return fail("Insertion impossible.");
  revalidatePath(`/admin/comptes-rendus/${reportId}`);
  return { ok: true };
}

/** Photo ou courte vidéo envoyée pour une étape : crée la ressource (réutilisable) et la rattache. */
export async function attachStepMedia(input: { stepId: string; path: string; kind: "image" | "video"; title: string }): Promise<R> {
  if (!(await guard())) return fail("Accès refusé.");
  const p = z.object({ stepId: uuid, path: z.string().startsWith("etapes/").max(300), kind: z.enum(["image", "video"]), title: z.string().trim().min(1).max(200) }).safeParse(input);
  if (!p.success) return fail("Requête invalide.");
  const supabase = await createClient();
  const { data: res, error } = await supabase
    .from("resources")
    .insert({ title: p.data.title, kind: p.data.kind, storage_path: p.data.path, visibility: "selected", category: "Étapes d'exercices", published: true })
    .select("id")
    .single();
  if (error || !res) return fail("Média non enregistré.");
  const { data: st } = await supabase.from("exercise_template_steps").update({ media_resource_id: res.id }).eq("id", p.data.stepId).select("template_id").single();
  if (st) revalidatePath(`/admin/modeles/exercices/${st.template_id}`);
  return { ok: true };
}
