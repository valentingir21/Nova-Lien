import "server-only";
import webpush from "web-push";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export type PushPayload = { title: string; body: string; url: string; tag?: string };

/**
 * Envoie une notification push à tous les appareils d'un client.
 * Sans clés VAPID : journalisé en « skipped », comme les e-mails sans Resend.
 * Les abonnements expirés (404 / 410) sont supprimés.
 */
export async function sendPushToClient(clientId: string, payload: PushPayload, meta: { kind: string; dedupeKey?: string }) {
  const db = createAdminClient();
  const vapid = env.vapid;
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth, failures").eq("client_id", clientId);
  const log = (status: "sent" | "skipped" | "failed", error?: string) =>
    db.from("notification_log").insert({
      kind: meta.kind,
      channel: "push",
      recipient: `client:${clientId}`,
      subject: payload.title,
      related_id: clientId,
      dedupe_key: status === "sent" ? (meta.dedupeKey ?? null) : null,
      status,
      error: error ?? null,
    });
  if (!subs?.length) {
    await log("skipped", "Aucun appareil abonné");
    return { status: "skipped" as const, sent: 0 };
  }
  if (!vapid) {
    console.info(`[push] (skipped, pas de clés VAPID) ${meta.kind} → ${clientId}`);
    await log("skipped", "Clés VAPID absentes");
    return { status: "skipped" as const, sent: 0 };
  }
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  let sent = 0;
  let lastError = "";
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 6, urgency: "normal" });
      sent++;
      await db.from("push_subscriptions").update({ failures: 0, last_success_at: new Date().toISOString() }).eq("id", s.id);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      lastError = e instanceof Error ? e.message : String(e);
      if (code === 404 || code === 410 || s.failures >= 4) await db.from("push_subscriptions").delete().eq("id", s.id);
      else await db.from("push_subscriptions").update({ failures: s.failures + 1 }).eq("id", s.id);
    }
  }
  await log(sent > 0 ? "sent" : "failed", sent > 0 ? undefined : lastError);
  return { status: sent > 0 ? ("sent" as const) : ("failed" as const), sent };
}
