import "server-only";
import { CONTACT_EMAIL } from "@/lib/site";

/** Lecture centralisée des variables d'environnement côté serveur. */
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name}`);
  return v;
}

export const env = {
  get supabaseUrl() {
    return required("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabasePublishableKey() {
    return required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  },
  get supabaseSecretKey() {
    return required("SUPABASE_SECRET_KEY");
  },
  get resendKey(): string | null {
    const k = process.env.RESEND_API_KEY ?? "";
    // Les clés factices (re_xxx…) sont traitées comme absentes.
    if (!k || /^re_x+$/i.test(k) || k.length < 20) return null;
    return k;
  },
  get adminEmails(): string[] {
    return (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
  },
  get cronSecret() {
    return process.env.CRON_SECRET ?? "";
  },
  /** Clés VAPID des notifications push web (null si non configurées). */
  get vapid(): { publicKey: string; privateKey: string; subject: string } | null {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
    const privateKey = process.env.VAPID_PRIVATE_KEY ?? "";
    if (!publicKey || !privateKey) return null;
    return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT || `mailto:${CONTACT_EMAIL}` };
  },
  get videoMaxMb() {
    return Number(process.env.VIDEO_MAX_MB ?? 50) || 50;
  },
};
