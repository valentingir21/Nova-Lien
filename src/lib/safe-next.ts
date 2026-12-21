/**
 * N'autorise que des redirections internes au site (évite les redirections ouvertes).
 * On résout l'adresse comme le ferait le navigateur : « /\exemple.com » ou « //exemple.com »
 * mènent vers un autre domaine et sont refusés.
 */
export function safeNext(next: unknown, fallback = ""): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  const base = "https://novalien.invalid";
  try {
    const url = new URL(next, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

/**
 * Page d'arrivée après connexion, selon le rôle : l'administratrice va sur /admin,
 * un client sur /espace-client. Une adresse demandée (next) n'est suivie que si elle
 * correspond au rôle : un client qui visait /admin arrive sur son espace.
 */
export function landingFor(role: string | null | undefined, next: unknown): string {
  const home = role === "admin" ? "/admin" : "/espace-client";
  const target = safeNext(next);
  if (!target) return home;
  const path = target.split(/[?#]/)[0];
  if (role !== "admin" && (path === "/admin" || path.startsWith("/admin/"))) return home;
  if (role === "admin" && (path === "/espace-client" || path.startsWith("/espace-client/"))) return home;
  return target;
}
