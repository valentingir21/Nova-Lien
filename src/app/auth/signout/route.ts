import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PREVIEW_COOKIE } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const res = NextResponse.redirect(new URL("/connexion?au-revoir=1", request.nextUrl.origin), { status: 303 });
  res.cookies.delete(PREVIEW_COOKIE);
  return res;
}
