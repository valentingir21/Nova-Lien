import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadReportView } from "@/lib/espace/report";
import { reportPdf } from "@/lib/pdf/documents";

export const runtime = "nodejs";

/** PDF d'un compte rendu. Client : publié uniquement, sans notes privées. Admin : ?notes=1 pour les inclure. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Non autorisé", { status: 401 });
  const { id } = await params;
  const supabase = await createClient();
  const isAdmin = viewer.role === "admin";
  const view = await loadReportView(supabase, id, { forClient: !isAdmin });
  if (!view) return new NextResponse("Introuvable", { status: 404 });
  const { data: dog } = await supabase.from("dogs").select("name").eq("id", view.report.dog_id).single();
  let note: string | null = null;
  if (isAdmin && request.nextUrl.searchParams.get("notes") === "1") {
    const { data } = await supabase.from("report_private_notes").select("content").eq("report_id", id).maybeSingle();
    note = data?.content ?? null;
  }
  const pdf = await reportPdf(view, dog?.name ?? "", note);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="compte-rendu-${(dog?.name ?? "duo").toLowerCase()}-${view.report.session_date.slice(0, 10)}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
