/**
 * Dates : tout est stocké en timestamptz (UTC) et affiché en Europe/Paris.
 * Fonctions pures, sans dépendance, utilisables côté serveur, client et scripts.
 */

export const TZ = "Europe/Paris";

/** Décalage (en minutes) de Paris par rapport à UTC à un instant donné. */
function parisOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** Construit l'instant correspondant à une date + heure « murale » à Paris. */
export function parisToUtc(ymd: string, hm = "00:00"): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const [hh, mm] = hm.split(":").map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm));
  const off = parisOffsetMinutes(guess);
  const first = new Date(guess.getTime() - off * 60000);
  // Second passage pour les jours de changement d'heure.
  const off2 = parisOffsetMinutes(first);
  return off2 === off ? first : new Date(guess.getTime() - off2 * 60000);
}

/** Date « YYYY-MM-DD » à Paris pour un instant donné. */
export function parisYmd(at: Date | string = new Date()): string {
  const d = typeof at === "string" ? new Date(at) : at;
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Heure « HH:MM » à Paris. */
export function parisHm(at: Date | string): string {
  const d = typeof at === "string" ? new Date(at) : at;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

/** Ajoute n jours à une date « YYYY-MM-DD » (calendrier, sans fuseau). */
export function addDays(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Nombre de jours entre deux dates « YYYY-MM-DD » (b - a). */
export function diffDays(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/** Lundi de la semaine (ISO) contenant la date. */
export function startOfWeek(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = dimanche
  return addDays(ymd, dow === 0 ? -6 : 1 - dow);
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...opts });

/** « 12 déc. » */
export function fmtShort(at: Date | string): string {
  return fmt({ day: "numeric", month: "short" }).format(new Date(at));
}
/** « mardi 12 décembre » */
export function fmtLong(at: Date | string): string {
  return fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(at));
}
/** « mardi 12 décembre 2026 » */
export function fmtLongYear(at: Date | string): string {
  return fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(at));
}
/** « 12/12/2026 » */
export function fmtNumeric(at: Date | string): string {
  return fmt({ day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(at));
}
/** « 10 h » ou « 10 h 30 » */
export function fmtHour(at: Date | string): string {
  const [h, m] = parisHm(at).split(":");
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}
/** « le 12 déc. à 10 h » */
export function fmtWhen(at: Date | string): string {
  return `${fmtShort(at)} à ${fmtHour(at)}`;
}
/** « 12 décembre 2026 à 18 h 05 » (mentions « Modifié le… ») */
export function fmtStamp(at: Date | string): string {
  const d = new Date(at);
  return `${fmt({ day: "numeric", month: "long", year: "numeric" }).format(d)} à ${fmtHour(d)}`;
}
/** Date « YYYY-MM-DD » affichée (sans fuseau) : « lun. 3 » */
export function fmtDayLabel(ymd: string): { weekday: string; day: string } {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  return {
    weekday: new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short" }).format(dt).replace(".", ""),
    day: String(d),
  };
}
