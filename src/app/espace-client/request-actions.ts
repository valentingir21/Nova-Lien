"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminInbox, sendNotification } from "@/lib/notifications/send";
import { adminCancellationEmail } from "@/lib/notifications/templates";
import { appUrl } from "@/lib/url";

type Result = { ok: true } | { ok: false; error: string };
const uuid = z.string().uuid();

async function client() {
  try {
    return await assertClient();
  } catch {
    return null;
  }
}

const requestSchema = z.object({
  kind: z.enum(["correction", "cancellation", "renewal"]),
  dogId: uuid,
  appointmentId: uuid.nullable().optional(),
  body: z.string().trim().max(4000).optional().default(""),
  availability: z.string().trim().max(1000).optional().default(""),
});

/**
 * Demandes du client vers Amandine : « Signaler une correction », « Je ne pourrai
 * pas venir », « Et après ? ». Elles arrivent dans le fil « À traiter ».
 * Pas d'e-mail par demande (récapitulatif quotidien), sauf pour une annulation.
 */
export async function submitRequest(input: z.input<typeof requestSchema>): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client (l'aperçu est en lecture seule)." };
  const p = requestSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Demande invalide." };
  const { kind, dogId, appointmentId, body, availability } = p.data;
  if (kind === "correction" && body.length < 3) return { ok: false, error: "Précisez en quelques mots ce qu'il faut corriger." };
  if (kind === "cancellation" && !appointmentId) return { ok: false, error: "Rendez-vous manquant." };
  const supabase = await createClient();
  if (kind === "cancellation") {
    const { data: pending } = await supabase.from("client_requests").select("id").eq("appointment_id", appointmentId!).eq("kind", "cancellation").eq("status", "new").maybeSingle();
    if (pending) return { ok: false, error: "Votre demande est déjà entre les mains d'Amandine." };
  }
  const { error } = await supabase.from("client_requests").insert({
    client_id: viewer.clientId,
    dog_id: dogId,
    kind,
    appointment_id: appointmentId ?? null,
    body: body || null,
    availability: availability || null,
  });
  if (error) return { ok: false, error: "Votre demande n'a pas pu être envoyée." };

  if (kind === "cancellation") {
    const db = createAdminClient();
    const { data: a } = await db.from("appointments").select("starts_at, dogs(name, clients(first_name, last_name))").eq("id", appointmentId!).single();
    if (a) {
      const dog = a.dogs as unknown as { name: string; clients: { first_name: string; last_name: string } };
      await sendNotification("email", {
        kind: "cancellation_request_admin",
        to: await adminInbox(),
        relatedId: appointmentId,
        email: adminCancellationEmail({
          clientName: `${dog.clients.first_name} ${dog.clients.last_name}`.trim(),
          dogName: dog.name,
          startsAt: a.starts_at,
          message: body || null,
          availability: availability || null,
          url: `${appUrl()}/admin`,
        }),
      });
    }
  }
  revalidatePath("/espace-client", "layout");
  return { ok: true };
}

/** Le client met à jour ses coordonnées (Amandine est prévenue, changement historisé). */
export async function updateMyContact(input: { phone: string; address: string; preference: string | null }): Promise<Result> {
  if (!(await client())) return { ok: false, error: "Action réservée au client." };
  const p = z
    .object({ phone: z.string().trim().max(40), address: z.string().trim().max(300), preference: z.enum(["phone", "sms", "email", "any"]).nullable() })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "Coordonnées invalides." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_my_contact", { p_phone: p.data.phone, p_address: p.data.address, p_preference: (p.data.preference ?? null) as unknown as string });
  if (error) return { ok: false, error: "Vos coordonnées n'ont pas pu être enregistrées." };
  revalidatePath("/espace-client/duo");
  return { ok: true };
}

/** Réévaluation de la charge mentale d'une problématique (une fois par semaine au plus). */
export async function checkinProblem(input: { problemId: string; dogId: string; value: number }): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const p = z.object({ problemId: uuid, dogId: uuid, value: z.number().int().min(1).max(10) }).safeParse(input);
  if (!p.success) return { ok: false, error: "Valeur invalide." };
  const supabase = await createClient();
  const { error } = await supabase.from("problem_checkins").insert({ problem_id: p.data.problemId, dog_id: p.data.dogId, value: p.data.value });
  if (error) return { ok: false, error: "Vous avez déjà fait le point cette semaine sur ce sujet. Rendez-vous dans quelques jours !" };
  const { data: prob } = await supabase.from("duo_problems").select("problem, mental_load").eq("id", p.data.problemId).single();
  await supabase.from("client_requests").insert({
    client_id: viewer.clientId,
    dog_id: p.data.dogId,
    kind: "checkin",
    body: `${prob?.problem ?? "Problématique"} : ${prob?.mental_load ?? "?"} au bilan, ${p.data.value} aujourd'hui.`,
  });
  revalidatePath("/espace-client/objectifs");
  return { ok: true };
}

/** Cloche : marquer une ou toutes les notifications comme lues. */
export async function markNotificationsRead(ids: string[] | "all"): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const supabase = await createClient();
  let q = supabase.from("client_notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (ids !== "all") {
    if (!ids.every((i) => uuid.safeParse(i).success)) return { ok: false, error: "Requête invalide." };
    q = q.in("id", ids);
  }
  await q;
  revalidatePath("/espace-client", "layout");
  return { ok: true };
}

/** Favoris de la bibliothèque. */
export async function toggleFavorite(resourceId: string, on: boolean): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  if (!uuid.safeParse(resourceId).success) return { ok: false, error: "Requête invalide." };
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("resource_favorites").upsert({ client_id: viewer.clientId, resource_id: resourceId }, { ignoreDuplicates: true })
    : await supabase.from("resource_favorites").delete().eq("resource_id", resourceId).eq("client_id", viewer.clientId);
  if (error) return { ok: false, error: "Action impossible." };
  return { ok: true };
}

/** Visite guidée terminée (première connexion ou relancée depuis Mon compte). */
export async function markTourDone(): Promise<Result> {
  const viewer = await client();
  if (!viewer) return { ok: false, error: "Action réservée au client." };
  const supabase = await createClient();
  await supabase.from("client_preferences").update({ tour_done_at: new Date().toISOString() }).eq("client_id", viewer.clientId);
  return { ok: true };
}
