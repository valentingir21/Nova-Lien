import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { addDays, parisToUtc, parisYmd } from "@/lib/domain/dates";
import { sendNotification } from "@/lib/notifications/send";
import { reminderEmail } from "@/lib/notifications/templates";
import { EQUIPMENT, labelOf } from "@/lib/schemas/options";
import { appUrl } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Rappel automatique à J-2 (Vercel Cron, une exécution par jour sur le plan Hobby).
 * Cible : les rendez-vous à confirmer ou confirmés dont la date (heure de Paris)
 * est dans deux jours. Anti-doublon : reminder_sent_at + clé unique dans notification_log.
 */
export async function GET(request: NextRequest) {
  const auth = request.headers.get("authorization");
  if (!env.cronSecret || auth !== `Bearer ${env.cronSecret}`) return new NextResponse("Non autorisé", { status: 401 });

  const db = createAdminClient();
  const { data: settings } = await db.from("settings").select("reminders_enabled").eq("id", 1).single();
  if (settings && !settings.reminders_enabled) return NextResponse.json({ ok: true, skipped: "rappels désactivés" });

  const target = addDays(parisYmd(), 2);
  const { data: appts, error } = await db
    .from("appointments")
    .select("id, starts_at, status, place_label, place_address, equipment, pre_instructions, dogs(name, clients(first_name, email, client_preferences(notify_email)))")
    .gte("starts_at", parisToUtc(target).toISOString())
    .lt("starts_at", parisToUtc(addDays(target, 1)).toISOString())
    .in("status", ["to_confirm", "confirmed"])
    .is("reminder_sent_at", null);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  const results: { id: string; status: string }[] = [];
  for (const a of appts ?? []) {
    const dog = a.dogs as unknown as { name: string; clients: { first_name: string; email: string | null; client_preferences: { notify_email: boolean } | null } };
    if (dog.clients.client_preferences?.notify_email === false) {
      results.push({ id: a.id, status: "préférence : pas d'e-mail" });
      continue;
    }
    const res = await sendNotification("email", {
      kind: "reminder_j2",
      to: dog.clients.email,
      relatedId: a.id,
      dedupeKey: `reminder:${a.id}`,
      email: reminderEmail({
        firstName: dog.clients.first_name,
        dogName: dog.name,
        startsAt: a.starts_at,
        place: [a.place_label, a.place_address].filter(Boolean).join(", ") || null,
        equipment: a.equipment.map((e) => labelOf(EQUIPMENT, e).toLowerCase()),
        instructions: a.pre_instructions,
        confirmed: a.status === "confirmed",
        url: `${appUrl()}/espace-client/rendez-vous`,
      }),
    });
    if (res.status === "sent") await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
    results.push({ id: a.id, status: res.status });
  }
  return NextResponse.json({ ok: true, date: target, count: results.length, results });
}
