import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildIcs } from "@/lib/domain/ics";
import { labelOf, APPOINTMENT_TYPES } from "@/lib/schemas/options";

/** Fichier .ics d'un rendez-vous (lecture via RLS : seulement ses propres rendez-vous). */
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: a } = await supabase
    .from("appointments")
    .select("id, starts_at, duration_min, type, place_label, place_address, pre_instructions, equipment, dogs(name)")
    .eq("id", id)
    .maybeSingle();
  if (!a) return new NextResponse("Rendez-vous introuvable", { status: 404 });
  const dog = (a.dogs as unknown as { name: string } | null)?.name ?? "";
  const details = [
    a.equipment.length ? `À prévoir : ${a.equipment.join(", ")}.` : "",
    a.pre_instructions ?? "",
  ]
    .filter(Boolean)
    .join("\n");
  const ics = buildIcs({
    uid: a.id,
    start: new Date(a.starts_at),
    durationMin: a.duration_min,
    title: `NOVA LIEN : ${labelOf(APPOINTMENT_TYPES, a.type)} avec ${dog}`,
    location: [a.place_label, a.place_address].filter(Boolean).join(", "),
    description: details,
  });
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="nova-lien-${a.starts_at.slice(0, 10)}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
