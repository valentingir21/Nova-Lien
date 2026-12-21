import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
import { linkErrorReason } from "@/lib/email-link";


/**
 * Point d'arrivée du lien de connexion par e-mail (et des e-mails d'invitation
 * ou de mot de passe oublié envoyés avant la page « Continuer », qui passent
 * désormais par /connexion/continuer) : vérifie le jeton et ouvre la session.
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
    const reason = linkErrorReason(type, Boolean(searchParams.get("invitation")));
    return NextResponse.redirect(new URL(`/connexion?erreur=${reason}`, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
