import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendNotification } from "./send";
import type { Email } from "./templates";

export type ClientEvent = {
  clientId: string;
  dogId?: string | null;
  /** report_published, appointment_created, appointment_changed, admin_reply, resource_shared, level_validated, request_handled… */
  kind: string;
  title: string;
  body?: string | null;
  url: string;
  /** Rubrique concernée (pastille de « Plus » sur mobile). */
  section?: "seances" | "rendez-vous" | "exercices" | "ressources" | "duo" | "objectifs" | "forfait" | "compte";
  dedupeKey?: string;
  /** E-mail envoyé en plus, si le client l'accepte (préférence notify_email). */
  email?: Email;
};

/**
 * Point d'entrée UNIQUE des événements vers un client : crée la notification
 * de la cloche, puis envoie l'e-mail si le client l'a accepté.
 * La notification existe toujours, même si l'e-mail ne part pas (Resend absent).
 */
export async function notifyClient(e: ClientEvent) {
  const db = createAdminClient();
  const { error } = await db.from("client_notifications").insert({
    client_id: e.clientId,
    dog_id: e.dogId ?? null,
    kind: e.kind,
    title: e.title.slice(0, 200),
    body: e.body?.slice(0, 500) ?? null,
    url: e.url,
    section: e.section ?? null,
    dedupe_key: e.dedupeKey ?? null,
  });
  if (error && error.code === "23505") return { status: "duplicate" as const };
  if (!e.email) return { status: "in-app" as const };
  const { data: c } = await db.from("clients").select("email, client_preferences(notify_email)").eq("id", e.clientId).maybeSingle();
  const prefs = c?.client_preferences as unknown as { notify_email: boolean } | null;
  if (!c?.email || prefs?.notify_email === false) return { status: "in-app" as const };
  const res = await sendNotification("email", { kind: e.kind, to: c.email, relatedId: e.dogId ?? null, dedupeKey: e.dedupeKey, email: e.email });
  return { status: res.status };
}
