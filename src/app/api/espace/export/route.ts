import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { buildClientExport } from "@/lib/rgpd/export";

/** Export JSON des données du client connecté (droit d'accès et portabilité). */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "client" || !viewer.clientId) return new NextResponse("Non autorisé", { status: 401 });
  const data = await buildClientExport(viewer.clientId, { full: false });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nova-lien-mes-donnees-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
