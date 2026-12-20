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
