import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildIcsFeed } from "@/lib/domain/ics";
import { APPOINTMENT_TYPES, labelOf } from "@/lib/schemas/options";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Abonnement agenda d'Amandine (Google Agenda, Apple Calendrier) : URL privée
 * et secrète, régénérable dans les Réglages. Aucune donnée sensible : prénom du
 * client, nom du chien, type de séance et lieu seulement.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const clean = token.replace(/\.ics$/, "");
  const db = createAdminClient();
  const { data: secret } = await db.from("admin_secrets").select("value").eq("key", "ics_token").maybeSingle();
  const ok = !!secret?.value && clean.length === secret.value.length && timingSafeEqual(Buffer.from(clean), Buffer.from(secret.value));
  if (!ok) return new NextResponse("Introuvable", { status: 404 });
  const from = new Date(Date.now() - 30 * 86400000).toISOString();
  const to = new Date(Date.now() + 180 * 86400000).toISOString();
  const { data: appts } = await db
    .from("appointments")
    .select("id, starts_at, duration_min, type, status, place_label, place_address, dogs(name, clients(first_name))")
    .gte("starts_at", from)
    .lt("starts_at", to)
    .in("status", ["to_confirm", "confirmed", "done"])
    .order("starts_at");
  const events = (appts ?? []).map((x) => {
    const dog = x.dogs as unknown as { name: string; clients: { first_name: string } };
    return {
      uid: x.id,
      start: new Date(x.starts_at),
      durationMin: x.duration_min,
      title: `${dog.clients.first_name} et ${dog.name} : ${labelOf(APPOINTMENT_TYPES, x.type).toLowerCase()}${x.status === "to_confirm" ? " (à confirmer)" : ""}`,
      location: [x.place_label, x.place_address].filter(Boolean).join(", ") || null,
    };
  });
  return new NextResponse(buildIcsFeed(events, "NOVA LIEN"), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=900", "X-Robots-Tag": "noindex" },
  });
}
