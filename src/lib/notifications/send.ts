import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { CONTACT_EMAIL, EMAIL_FROM } from "@/lib/site";
import type { Email } from "./templates";

export type Channel = "email" | "sms";
export type SendResult = { status: "sent" | "skipped" | "failed"; reason?: string };

/**
 * Point d'entrée unique pour toutes les notifications.
 * - SMS : pas encore de fournisseur, journalisé en « skipped » (interface prête).
 * - E-mail sans clé Resend valide : journalisé en « skipped » (console + notification_log),
 *   jamais d'échec silencieux. Visible dans l'admin (Réglages > Notifications).
 * - dedupeKey : empêche les doublons (rappels J-2 notamment).
 */
export async function sendNotification(
  channel: Channel,
  msg: { kind: string; to: string | null | undefined; email?: Email; smsText?: string; relatedId?: string | null; dedupeKey?: string },
): Promise<SendResult> {
  const db = createAdminClient();
  const log = async (status: SendResult["status"], error?: string) => {
    const { error: logErr } = await db.from("notification_log").insert({
      kind: msg.kind,
      channel,
      recipient: msg.to ?? null,
      subject: msg.email?.subject ?? msg.smsText?.slice(0, 120) ?? null,
      related_id: msg.relatedId ?? null,
      // La clé anti-doublon n'est posée que sur un envoi réussi.
      dedupe_key: status === "sent" ? (msg.dedupeKey ?? null) : null,
      status,
      error: error ?? null,
    });
    if (logErr && logErr.code !== "23505") console.error("[notifications] journal impossible :", logErr.message);
  };

  if (msg.dedupeKey) {
    const { data } = await db.from("notification_log").select("id").eq("dedupe_key", msg.dedupeKey).eq("status", "sent").maybeSingle();
    if (data) return { status: "skipped", reason: "déjà envoyé" };
  }
  if (!msg.to) {
    await log("skipped", "Destinataire sans adresse");
    return { status: "skipped", reason: "pas de destinataire" };
  }

  if (channel === "sms") {
    // Branchement futur d'un fournisseur SMS (ex. Brevo, Twilio) ici.
    await log("skipped", "SMS bientôt disponible");
    return { status: "skipped", reason: "SMS non disponible" };
  }

  if (!msg.email) {
    await log("failed", "Contenu manquant");
    return { status: "failed" };
  }
  const key = env.resendKey;
  if (!key) {
    console.info(`[notifications] (skipped, pas de clé Resend) ${msg.kind} → ${msg.to} : ${msg.email.subject}`);
    await log("skipped", "Clé Resend absente ou invalide");
    return { status: "skipped", reason: "Resend non configuré" };
  }
  try {
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: msg.to,
      replyTo: CONTACT_EMAIL,
      subject: msg.email.subject,
      html: msg.email.html,
      text: msg.email.text,
    });
    if (error) {
      await log("failed", error.message);
      return { status: "failed", reason: error.message };
    }
    await log("sent");
    return { status: "sent" };
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    await log("failed", m);
    return { status: "failed", reason: m };
  }
}

/** Adresse de notification de l'administratrice (réglage, sinon boîte par défaut). */
export async function adminInbox(): Promise<string> {
  const db = createAdminClient();
  const { data } = await db.from("settings").select("admin_notify_email").eq("id", 1).maybeSingle();
  return data?.admin_notify_email || CONTACT_EMAIL;
}
