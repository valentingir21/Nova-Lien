import type { EmailOtpType } from "@supabase/supabase-js";

/**
 * Liens envoyés par e-mail (invitation, mot de passe oublié).
 *
 * Ils mènent d'abord à la page « Continuer » : l'ouvrir ne consomme pas le
 * lien, seul le clic sur le bouton le fait. Les messageries qui « ouvrent »
 * les liens pour les analyser ne peuvent donc plus les épuiser avant le client.
 */
export const CONTINUE_PATH = "/connexion/continuer";
export const SET_PASSWORD_PATH = "/connexion/definir-mot-de-passe";

const OTP_TYPES: readonly string[] = ["invite", "recovery", "magiclink", "signup", "email", "email_change"];

export function isOtpType(value: unknown): value is EmailOtpType {
  return typeof value === "string" && OTP_TYPES.includes(value);
}

/** Adresse de retour donnée à Supabase (RedirectTo) : son modèle d'e-mail y ajoute token_hash et type. */
export function continueRedirect(origin: string, { invitation = false } = {}): string {
  return `${origin}${CONTINUE_PATH}?next=${SET_PASSWORD_PATH}${invitation ? "&invitation=1" : ""}`;
}

/** Lien complet de l'e-mail d'invitation NOVA LIEN (envoyé par Resend). */
export function invitationLink(origin: string, tokenHash: string, type: string): string {
  return `${continueRedirect(origin, { invitation: true })}&token_hash=${encodeURIComponent(tokenHash)}&type=${encodeURIComponent(type)}`;
}

/** Message affiché sur /connexion quand un lien a expiré ou a déjà servi. */
export function linkErrorReason(type: string | null | undefined, invitation: boolean): "invitation" | "mot-de-passe" | "lien" {
  if (type === "invite" || invitation) return "invitation";
  return type === "recovery" ? "mot-de-passe" : "lien";
}
