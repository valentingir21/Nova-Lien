/** Mise en forme des créneaux de disponibilité saisis dans le formulaire de contact. */

const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MOMENTS: Record<string, string> = { morning: "matin", afternoon: "après-midi", evening: "soir" };

export type Slot = { date: string; timeOfDay: string; timeRange?: string | null };

/**
 * « 2026-12-22 » → « Mardi 22/12/2026 ». Le jour de la semaine est calculé en UTC à partir
 * des chiffres saisis : aucun décalage de fuseau, la date affichée est celle choisie.
 * Une valeur qui n'est pas une date AAAA-MM-JJ est rendue telle quelle.
 */
export function formatDateFr(value: string): string {
  const v = value.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return v;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1) return v;
  const day = DAYS[d.getUTCDay()];
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} ${m[3]}/${m[2]}/${m[1]}`;
}

/** « 9h-11h », « 9h – 11h » ou « 9:00 à 11:00 » → « 9h à 11h » / « 9:00 à 11:00 ». Vide → "". */
export function formatTimeRange(value?: string | null): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  const m = /^(.*?\d.*?)\s*(?:-|–|—|\bà\b|\ba\b)\s*(.*\d.*)$/i.exec(v);
  return m ? `${m[1].trim()} à ${m[2].trim()}` : v;
}

/** « Mardi 22/12/2026, matin, 9h à 11h » ; sans horaire : « Mardi 22/12/2026, matin ». */
export function formatSlot(s: Slot): string {
  return [formatDateFr(s.date), MOMENTS[s.timeOfDay] ?? s.timeOfDay, formatTimeRange(s.timeRange)].filter(Boolean).join(", ");
}
