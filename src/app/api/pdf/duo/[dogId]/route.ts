import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { duoPdf } from "@/lib/pdf/documents";

export const runtime = "nodejs";

/** PDF de la fiche du duo. Version client (sans notes privées) ou admin (?version=admin). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ dogId: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Non autorisé", { status: 401 });
  const { dogId } = await params;
  const supabase = await createClient();
  const { data: dog } = await supabase.from("dogs").select("*").eq("id", dogId).maybeSingle();
  if (!dog) return new NextResponse("Introuvable", { status: 404 });
  const admin = viewer.role === "admin" && request.nextUrl.searchParams.get("version") === "admin";
  const [{ data: client }, { data: problems }, { data: objectives }, notes] = await Promise.all([
    supabase.from("clients").select("*").eq("id", dog.client_id).single(),
    supabase.from("duo_problems").select("*, duo_problem_private(human_attitude, visible_to_client)").eq("dog_id", dogId).order("position"),
    supabase.from("duo_objectives").select("*").eq("dog_id", dogId).maybeSingle(),
    admin ? supabase.from("private_notes").select("*").eq("dog_id", dogId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const pdf = await duoPdf({
    dog: dog as unknown as Record<string, unknown>,
    client: (client ?? {}) as unknown as Record<string, unknown>,
    // « Attitude de l'humain » : version admin, ou si Amandine l'a rendue visible au client.
    problems: (problems ?? []).map(({ duo_problem_private: pv, ...p }) => {
      const priv = (Array.isArray(pv) ? pv[0] : pv) as { human_attitude: string | null; visible_to_client: boolean } | null;
      return { ...p, human_attitude: priv && (admin || priv.visible_to_client) ? priv.human_attitude : null };
    }) as unknown as Record<string, unknown>[],
    objectives: objectives as unknown as Record<string, unknown> | null,
    privateNotes: notes.data as unknown as Record<string, unknown> | null,
    admin,
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="fiche-${dog.name.toLowerCase()}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
