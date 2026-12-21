"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/url";
import { getViewer } from "@/lib/auth";
import { landingFor, safeNext } from "@/lib/safe-next";
import { continueRedirect, isOtpType, linkErrorReason } from "@/lib/email-link";

export type AuthState = { error?: string; info?: string } | undefined;

const email = z.string().trim().toLowerCase().email("Adresse e-mail invalide.");


export async function signInWithPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z.object({ email, password: z.string().min(1, "Saisissez votre mot de passe.") }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      error:
        error.code === "email_not_confirmed"
          ? "Votre adresse n'est pas encore confirmée. Utilisez le lien reçu par e-mail."
          : "E-mail ou mot de passe incorrect.",
    };
  }
  const viewer = await getViewer();
  redirect(landingFor(viewer?.role, form.get("next")));
}

export async function sendMagicLink(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const origin = await requestOrigin();
  const next = safeNext(form.get("next")) || "/espace-client";
  await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  // Même message que le compte existe ou non (pas de divulgation).
  return { info: "Si un espace existe pour cette adresse, un lien de connexion vient de vous être envoyé. Pensez à vérifier vos courriers indésirables." };
}

export async function sendReset(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const origin = await requestOrigin();
  await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: continueRedirect(origin),
  });
  return { info: "Si un espace existe pour cette adresse, vous allez recevoir un e-mail pour choisir un nouveau mot de passe." };
}

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(10, "10 caractères minimum.")
      .regex(/[a-zA-Z]/, "Au moins une lettre.")
      .regex(/\d/, "Au moins un chiffre."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Les deux mots de passe ne correspondent pas.", path: ["confirm"] });

export async function setPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = passwordSchema.safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { error: "Le lien a expiré. Demandez un nouveau lien depuis la page de connexion." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "Choisissez un mot de passe différent du précédent."
          : error.code === "weak_password"
            ? "Ce mot de passe est trop simple, choisissez-en un plus long."
            : "Le mot de passe n'a pas pu être enregistré. Réessayez.",
    };
  }
  const viewer = await getViewer();
  redirect(viewer?.role === "admin" ? "/admin" : "/espace-client");
}

/**
 * Bouton « Continuer » de la page d'arrivée des liens e-mail : c'est seulement
 * ici que le jeton est vérifié (et donc consommé), puis la session ouverte.
 */
export async function confirmEmailLink(link: { tokenHash: string; type: string; next: string; invitation: boolean }): Promise<AuthState> {
  const expired = `/connexion?erreur=${linkErrorReason(link.type, link.invitation)}`;
  if (!link.tokenHash || !isOtpType(link.type)) redirect(expired);
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: link.type, token_hash: link.tokenHash });
  if (error) redirect(expired);
  redirect(safeNext(link.next, "/espace-client"));
}
