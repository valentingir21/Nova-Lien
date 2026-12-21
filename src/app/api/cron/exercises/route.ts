import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ServerSupabase } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { addDays, fmtShort, parisHm, parisYmd } from "@/lib/domain/dates";
import { isoWeekday, remainingToday } from "@/lib/domain/exercises";
import { loadToday } from "@/lib/espace/exercises";
import { publishScheduledReports } from "@/lib/admin/publish";
import { exerciseInbox } from "@/lib/admin/exerciseInbox";
import { sendPushToClient } from "@/lib/notifications/push";
import { adminInbox, sendNotification } from "@/lib/notifications/send";
import { adminDigestEmail, trainingReminderEmail, type DigestLine } from "@/lib/notifications/templates";
import { appUrl } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Créneau de 15 minutes (« 18:15 ») contenant l'instant, à l'heure de Paris. */
function slotOf(at: Date) {
  const [h, m] = parisHm(at).split(":").map(Number);
  return `${String(h).padStart(2, "0")}:${String(Math.floor(m / 15) * 15).padStart(2, "0")}`;
}

/**
 * Vercel Cron, toutes les 15 minutes (plan Pro) :
 * 0. publication des comptes rendus programmés ;
 * 1. rappels d'entraînement des clients à l'heure choisie (push et / ou e-mail),
 *    jamais en pause, jamais quand tout est déjà fait, jamais deux fois le même jour ;
 * 2. récapitulatif quotidien pour Amandine à l'heure réglée.
 * Le créneau précédent est aussi traité : un passage manqué est rattrapé, sans doublon.
 */
export async function GET(request: NextRequest) {
  const auth = request.headers.get("authorization");
  if (!env.cronSecret || auth !== `Bearer ${env.cronSecret}`) return new NextResponse("Non autorisé", { status: 401 });

  const db = createAdminClient();
  const now = new Date();
  const today = parisYmd(now);
  const wd = isoWeekday(today);
  const slots = [...new Set([slotOf(now), slotOf(new Date(now.getTime() - 15 * 60 * 1000))])];
  const results: { client: string; push?: string; email?: string; skipped?: string }[] = [];

  // ------------------------------------------------------------- comptes rendus programmés
  const published = await publishScheduledReports();

  // ------------------------------------------------------------- rappels clients
  const { data: prefs } = await db
    .from("reminder_preferences")
    .select("client_id, at_time, weekdays, via_push, via_email, clients(first_name, email, archived_at, client_preferences(notify_email))")
    .eq("enabled", true)
    .in("at_time", slots)
    .contains("weekdays", [wd]);

  for (const p of prefs ?? []) {
    const cl = p.clients as unknown as { first_name: string; email: string | null; archived_at: string | null; client_preferences: { notify_email: boolean } | null } | null;
    if (!cl || cl.archived_at) continue;
    const dedupe = `train:${p.client_id}:${today}`;
    const { data: already } = await db
      .from("notification_log")
      .select("id")
      .eq("kind", "training_reminder")
      .eq("related_id", p.client_id)
      .gte("created_at", new Date(now.getTime() - 20 * 3600 * 1000).toISOString())
      .limit(1);
    if (already?.length) {
      results.push({ client: p.client_id, skipped: "déjà rappelé aujourd'hui" });
      continue;
    }
    const { data: dogs } = await db.from("dogs").select("id, name").eq("client_id", p.client_id).is("archived_at", null);
    const todo: { dog: string; titles: string[] }[] = [];
    for (const d of dogs ?? []) {
      const t = await loadToday(d.id, db as unknown as ServerSupabase);
      if (remainingToday(t.plan) === 0) continue;
      const titles = t.plan.items.filter((i) => i.counted && i.slots.some((sl) => !sl.done)).map((i) => t.rows.find((r) => r.id === i.exerciseId)?.title ?? "");
      todo.push({ dog: d.name, titles: titles.filter(Boolean) });
    }
    if (todo.length === 0) {
      results.push({ client: p.client_id, skipped: "rien à faire (ou en pause)" });
      continue;
    }
    const dogNames = todo.map((x) => x.dog).join(" et ");
    const titles = todo.flatMap((x) => x.titles);
    const r: (typeof results)[number] = { client: p.client_id };
    if (p.via_push) {
      const res = await sendPushToClient(
        p.client_id,
        { title: `Un petit moment avec ${dogNames} ?`, body: titles.length ? `Au programme : ${titles.slice(0, 3).join(", ")}.` : "Votre programme du jour vous attend.", url: "/espace-client/exercices", tag: `rappel-${today}` },
        { kind: "training_reminder", dedupeKey: `${dedupe}:push` },
      );
      r.push = res.status;
    }
    if (p.via_email && cl.client_preferences?.notify_email !== false) {
      const res = await sendNotification("email", {
        kind: "training_reminder",
        to: cl.email,
        relatedId: p.client_id,
        dedupeKey: `${dedupe}:email`,
        email: trainingReminderEmail({ firstName: cl.first_name, dogName: dogNames, remaining: titles.slice(0, 5), url: `${appUrl()}/espace-client/exercices` }),
      });
      r.email = res.status;
    }
    results.push(r);
  }

  // ------------------------------------------------------------- récapitulatif Amandine
  let digest: string = "pas l'heure";
  const { data: settings } = await db.from("settings").select("admin_digest_enabled, admin_digest_hour").eq("id", 1).single();
  const hour = Number(parisHm(now).split(":")[0]);
  if (settings?.admin_digest_enabled && hour === settings.admin_digest_hour) {
    const key = `digest:${today}`;
    // Un seul récapitulatif par jour, même s'il n'a pas pu partir (Resend absent) : pas de doublon dans le journal.
    const { data: done } = await db
      .from("notification_log")
      .select("id")
      .eq("kind", "admin_digest")
      .gte("created_at", new Date(now.getTime() - 20 * 3600 * 1000).toISOString())
      .limit(1)
      .maybeSingle();
    if (done) digest = "déjà envoyé";
    else {
      const since = addDays(today, -1);
      const [{ data: logs }, inbox, { count: requestsNew }, { count: contactsNew }] = await Promise.all([
        db.from("exercise_logs").select("dog_id, feeling, note, created_at, dogs(name, clients(first_name, last_name))").gte("created_at", new Date(now.getTime() - 24 * 3600 * 1000).toISOString()),
        exerciseInbox(db),
        db.from("client_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
        db.from("contact_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
      ]);
      const byDog = new Map<string, DigestLine & { e: number; m: number; h: number }>();
      for (const l of logs ?? []) {
        const dog = l.dogs as unknown as { name: string; clients: { first_name: string; last_name: string } };
        const cur = byDog.get(l.dog_id) ?? { dogName: dog.name, clientName: `${dog.clients.first_name} ${dog.clients.last_name}`.trim(), moments: 0, feelings: "", notes: 0, url: `${appUrl()}/admin/dossiers/${l.dog_id}?onglet=exercices`, e: 0, m: 0, h: 0 };
        cur.moments++;
        if (l.note) cur.notes++;
        if (l.feeling === "easy") cur.e++;
        if (l.feeling === "mixed") cur.m++;
        if (l.feeling === "hard") cur.h++;
        byDog.set(l.dog_id, cur);
      }
      const lines = [...byDog.values()].map((x) => ({ ...x, feelings: [x.e && `${x.e} facile`, x.m && `${x.m} mitigé`, x.h && `${x.h} difficile`].filter(Boolean).join(", ") }));
      const nothing = lines.length === 0 && !inbox.blocked.length && !inbox.levelRequests.length && !inbox.videos.length && !requestsNew && !contactsNew;
      if (nothing) digest = "rien à signaler";
      else {
        const res = await sendNotification("email", {
          kind: "admin_digest",
          to: await adminInbox(),
          dedupeKey: key,
          email: adminDigestEmail({
            date: today,
            lines,
            blocked: inbox.blocked.length,
            levelRequests: inbox.levelRequests.length,
            videos: inbox.videos.filter((v) => v.at >= since).length,
            inactive: inbox.inactive.map((d) => `${d.name} (${d.client})`),
            requests: requestsNew ?? 0,
            contacts: contactsNew ?? 0,
            url: `${appUrl()}/admin`,
          }),
        });
        digest = res.status;
      }
    }
  }

  return NextResponse.json({ ok: true, date: today, published, slots, reminders: results.length, results, digest, at: fmtShort(now) });
}
