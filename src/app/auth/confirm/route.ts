import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";


/**
 * Point d'arrivée des liens envoyés par e-mail (invitation, lien de connexion,
 * mot de passe oublié) : vérifie le jeton côté serveur et ouvre la session.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"), "/espace-client");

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

  if (!ok) {
    // Lien expiré ou déjà utilisé : message adapté au type de lien, jamais d'erreur technique.
    const reason = type === "invite" || searchParams.get("invitation") ? "invitation" : type === "recovery" ? "mot-de-passe" : "lien";
    return NextResponse.redirect(new URL(`/connexion?erreur=${reason}`, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
