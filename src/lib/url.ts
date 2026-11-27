import "server-only";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site";

/**
 * URL de base de l'application pour les liens envoyés par e-mail.
 * Priorité : NEXT_PUBLIC_APP_URL, puis domaine de production, puis URL de preview Vercel.
 */
export function appUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production") return SITE_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/** Origine de la requête en cours (utile pour les redirections Auth en preview). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : appUrl();
}
