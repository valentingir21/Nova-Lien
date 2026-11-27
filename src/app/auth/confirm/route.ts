import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** N'autorise que des redirections internes (évite les redirections ouvertes). */
function safeNext(next: string | null, fallback: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

/**
 * Point d'arrivée des liens envoyés par e-mail (invitation, lien de connexion,
 * mot de passe oublié) : vérifie le jeton côté serveur et ouvre la session.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"), "/espace");

  // Lien au format « implicite » (jetons dans le fragment #, invisible côté serveur) :
  // le fragment est conservé par le navigateur lors de la redirection.
  if (!tokenHash && !code) {
    return NextResponse.redirect(new URL(`/auth/callback?next=${encodeURIComponent(next)}`, origin));
  }

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  if (!ok) return NextResponse.redirect(new URL("/connexion?erreur=lien", origin));
  return NextResponse.redirect(new URL(next, origin));
}
