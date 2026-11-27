import { NextResponse, type NextRequest } from "next/server";
import { PREVIEW_COOKIE } from "@/lib/auth";

/** Quitte l'aperçu « Voir comme le client » et revient au dossier. */
export async function GET(request: NextRequest) {
  const dog = request.nextUrl.searchParams.get("dog");
  const target = dog && /^[0-9a-f-]{36}$/.test(dog) ? `/admin/dossiers/${dog}` : "/admin";
  const res = NextResponse.redirect(new URL(target, request.nextUrl.origin));
  res.cookies.delete(PREVIEW_COOKIE);
  return res;
}
