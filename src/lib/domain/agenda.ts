/**
 * Agenda d'Amandine : conflits (rendez-vous qui se chevauchent) et enchaînements
 * trop serrés (moins de 30 minutes entre deux lieux différents).
 */
export type AgendaAppt = { id: string; starts_at: string; duration_min: number; status: string; place: string | null };
export type AgendaWarning = { kind: "overlap" | "tight"; a: string; b: string; minutes: number };

const ACTIVE = new Set(["to_confirm", "confirmed", "done"]);
const end = (x: AgendaAppt) => new Date(x.starts_at).getTime() + x.duration_min * 60000;
const norm = (p: string | null) => (p ?? "").trim().toLowerCase();

export function agendaWarnings(appts: AgendaAppt[], minGap = 30): AgendaWarning[] {
  const list = appts.filter((x) => ACTIVE.has(x.status)).sort((x, y) => x.starts_at.localeCompare(y.starts_at));
  const out: AgendaWarning[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const startB = new Date(b.starts_at).getTime();
      const gap = Math.round((startB - end(a)) / 60000);
      if (gap >= 24 * 60) break;
      if (startB < end(a)) out.push({ kind: "overlap", a: a.id, b: b.id, minutes: -gap });
      else if (gap < minGap && norm(a.place) !== norm(b.place)) out.push({ kind: "tight", a: a.id, b: b.id, minutes: gap });
    }
  }
  return out;
}

/** Position dans la grille horaire 7 h à 21 h (pourcentages). */
export function gridPosition(startHm: string, durationMin: number, from = 7, to = 21) {
  const [h, m] = startHm.split(":").map(Number);
  const span = (to - from) * 60;
  const top = Math.max(0, ((h - from) * 60 + m) / span) * 100;
  const height = Math.max(3, (durationMin / span) * 100);
  return { top: Math.min(top, 97), height: Math.min(height, 100 - Math.min(top, 97)) };
}

/** Heure correspondant à une position verticale dans la grille, arrondie au quart d'heure. */
export function timeFromRatio(ratio: number, from = 7, to = 21): string {
  const minutes = Math.round((Math.max(0, Math.min(1, ratio)) * (to - from) * 60) / 15) * 15 + from * 60;
  const h = Math.min(to - 1, Math.floor(minutes / 60));
  const m = h === to - 1 && minutes >= to * 60 ? 45 : minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
