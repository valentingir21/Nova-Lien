/**
 * Protection anti-spam du formulaire de contact, sans service tiers ni case à cocher :
 * 1. champ piège invisible (« website ») que seuls les robots remplissent ;
 * 2. délai minimal de remplissage (un humain met plus de 3 secondes) ;
 * 3. limite de fréquence par adresse IP (au mieux : mémoire de l'instance serveur).
 * Un robot détecté reçoit une réponse « OK » sans que rien ne soit enregistré ni envoyé.
 */

export const HONEYPOT_FIELD = "website";
export const MIN_FILL_MS = 3_000;

export type SpamVerdict = "ok" | "honeypot" | "too_fast" | "no_timer";

export function spamVerdict(input: { honeypot: unknown; startedAt: unknown; now: number }): SpamVerdict {
  if (typeof input.honeypot === "string" && input.honeypot.trim() !== "") return "honeypot";
  if (typeof input.startedAt !== "number" || !Number.isFinite(input.startedAt)) return "no_timer";
  if (input.now - input.startedAt < MIN_FILL_MS) return "too_fast";
  return "ok";
}

const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const MAX_TRACKED = 5_000;
const hits = new Map<string, number[]>();

/** true si cette IP a déjà envoyé MAX_PER_WINDOW demandes dans les 10 dernières minutes. */
export function rateLimited(ip: string, now: number, store: Map<string, number[]> = hits): boolean {
  const recent = (store.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    store.set(ip, recent);
    return true;
  }
  recent.push(now);
  if (!store.has(ip) && store.size >= MAX_TRACKED) store.delete(store.keys().next().value as string);
  store.set(ip, recent);
  return false;
}
