/**
 * Logique métier pure : numéros de séance, progression du forfait,
 * séries de jours d'entraînement et jalons automatiques.
 */
import { addDays, diffDays, startOfWeek } from "./dates";

export type ApptLite = {
  id: string;
  package_id: string | null;
  starts_at: string;
  status: "to_confirm" | "confirmed" | "done" | "cancelled" | "postponed" | string;
  type?: string;
};

const COUNTS = new Set(["to_confirm", "confirmed", "done"]);

/**
 * Numérote les séances d'un forfait dans l'ordre chronologique.
 * Les rendez-vous annulés ou reportés ne consomment pas de numéro.
 */
export function numberSessions(appts: ApptLite[], packageId: string): Map<string, number> {
  const list = appts
    .filter((a) => a.package_id === packageId && COUNTS.has(a.status))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const map = new Map<string, number>();
  list.forEach((a, i) => map.set(a.id, i + 1));
  return map;
}

/** Libellé « 2/5 » d'un rendez-vous, ou null s'il n'est pas dans un forfait. */
export function sessionLabel(
  appt: ApptLite,
  appts: ApptLite[],
  packages: { id: string; sessions_count: number }[],
): string | null {
  if (!appt.package_id) return null;
  const pkg = packages.find((p) => p.id === appt.package_id);
  if (!pkg) return null;
  const n = numberSessions(appts, pkg.id).get(appt.id);
  return n ? `${n}/${pkg.sessions_count}` : null;
}

export type PackageProgress = {
  total: number;
  done: number;
  planned: number;
  remaining: number;
  ratio: number;
};

/** Séances réalisées / planifiées / restantes d'un forfait. */
export function packageProgress(pkg: { id: string; sessions_count: number }, appts: ApptLite[]): PackageProgress {
  const mine = appts.filter((a) => a.package_id === pkg.id);
  const done = mine.filter((a) => a.status === "done").length;
  const planned = mine.filter((a) => a.status === "to_confirm" || a.status === "confirmed").length;
  const total = pkg.sessions_count;
  return {
    total,
    done: Math.min(done, total),
    planned,
    remaining: Math.max(0, total - done),
    ratio: total > 0 ? Math.min(1, done / total) : 0,
  };
}

export type Streak = {
  /** Jours consécutifs jusqu'à aujourd'hui (ou hier si aujourd'hui n'est pas encore coché). */
  current: number;
  best: number;
  /** Lundi → dimanche de la semaine en cours. */
  week: { ymd: string; practiced: boolean; paused: boolean; isToday: boolean; isFuture: boolean }[];
  practicedThisWeek: number;
};

/**
 * Série de jours pratiqués. Un jour non encore coché aujourd'hui ne casse
 * pas la série : on la compte jusqu'à hier (pas de culpabilisation).
 * Les jours en pause sont neutres : ils ne cassent pas la série et ne la
 * rallongent pas.
 */
export function computeStreak(practicedDays: Iterable<string>, today: string, pausedDays: Iterable<string> = []): Streak {
  const days = new Set(practicedDays);
  const paused = new Set(pausedDays);
  const neutral = (d: string) => paused.has(d) && !days.has(d);
  let cursor = days.has(today) || neutral(today) ? today : addDays(today, -1);
  let current = 0;
  while (days.has(cursor) || neutral(cursor)) {
    if (days.has(cursor)) current++;
    cursor = addDays(cursor, -1);
  }

  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    let contiguous = false;
    if (prev) {
      contiguous = true;
      for (let x = addDays(prev, 1); x < d; x = addDays(x, 1)) {
        if (!paused.has(x)) {
          contiguous = false;
          break;
        }
      }
    }
    run = contiguous ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }

  const monday = startOfWeek(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const ymd = addDays(monday, i);
    return { ymd, practiced: days.has(ymd), paused: paused.has(ymd), isToday: ymd === today, isFuture: ymd > today };
  });
  return { current, best, week, practicedThisWeek: week.filter((d) => d.practiced).length };
}

/** Message bienveillant selon la série (jamais culpabilisant). */
export function streakMessage(streak: Streak, dogName: string): string {
  if (streak.current >= 2) return `${streak.current} jours d'affilée avec ${dogName} 🐾`;
  if (streak.current === 1) return `Une séance d'entraînement de plus avec ${dogName}, bravo.`;
  if (streak.practicedThisWeek > 0) return `Chaque petit moment compte. On reprend quand vous voulez avec ${dogName}.`;
  return `Quelques minutes suffisent pour commencer la semaine avec ${dogName}.`;
}

export type AutoMilestone = { key: string; title: string; description: string; day: string };

/** Jalons automatiques à créer (dédupliqués en base par auto_key). */
export function autoMilestones(input: {
  practicedDays: string[];
  packages: { id: string; title: string; sessions_count: number }[];
  appts: ApptLite[];
  today: string;
}): AutoMilestone[] {
  const out: AutoMilestone[] = [];
  const sorted = [...new Set(input.practicedDays)].sort();
  if (sorted.length > 0) {
    out.push({
      key: "first_check",
      title: "Premier exercice coché",
      description: "Le début d'une belle routine.",
      day: sorted[0],
    });
  }
  // Première semaine complète : 7 jours consécutifs pratiqués.
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && diffDays(prev, d) === 1 ? run + 1 : 1;
    if (run === 7) {
      out.push({ key: "first_week", title: "Première semaine complète", description: "Sept jours d'entraînement d'affilée.", day: d });
      break;
    }
    prev = d;
  }
  for (const p of input.packages) {
    const prog = packageProgress(p, input.appts);
    if (p.sessions_count >= 2 && prog.done >= Math.ceil(p.sessions_count / 2)) {
      out.push({
        key: `halfway:${p.id}`,
        title: "Forfait à mi-parcours",
        description: `${prog.done} séances sur ${p.sessions_count} déjà réalisées.`,
        day: input.today,
      });
    }
  }
  return out;
}

/** Montant en euros, format français : « 238 € » ou « 237,50 € ». */
export function formatEuros(cents: number): string {
  const euros = cents / 100;
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(euros) ? 0 : 2,
  }).format(euros);
}
