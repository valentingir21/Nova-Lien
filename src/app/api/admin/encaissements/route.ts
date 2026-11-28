import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadCharges } from "@/lib/admin/activity";
import { paymentsCsv } from "@/lib/domain/activity";

/** Export CSV des encaissements d'une période (déclaration et comptabilité). */
export async function GET(request: NextRequest) {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin") return new NextResponse("Non autorisé", { status: 401 });
  const sp = request.nextUrl.searchParams;
  const ok = (d: string | null) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const from = ok(sp.get("du")) ? sp.get("du")! : `${new Date().getFullYear()}-01-01`;
  const to = ok(sp.get("au")) ? sp.get("au")! : `${new Date().getFullYear()}-12-31`;
  const supabase = await createClient();
  const csv = paymentsCsv(await loadCharges(supabase), from, to);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="encaissements-${from}-${to}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
