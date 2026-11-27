import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { buildClientExport } from "@/lib/rgpd/export";

/** Export complet (y compris notes privées) pour répondre à une demande d'accès. Admin uniquement. */
export async function GET(_: Request, { params }: { params: Promise<{ clientId: string }> }) {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin") return new NextResponse("Non autorisé", { status: 401 });
  const { clientId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(clientId)) return new NextResponse("Requête invalide", { status: 400 });
  const data = await buildClientExport(clientId, { full: true });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nova-lien-export-${clientId.slice(0, 8)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
