/**
 * Logique métier pure de « Mes exercices » : checklist du jour selon le type
 * de fréquence, pauses, bilan de la semaine, jalons automatiques, libellés.
 * Sans dépendance : utilisable côté serveur, client et tests.
 */
import { addDays, diffDays, startOfWeek } from "./dates";

export type FreqType = "daily" | "weekly" | "walk" | "situation";
export type Feeling = "easy" | "mixed" | "hard";
export type ExerciseStatus = "active" | "paused" | "done";

export const FEELINGS: { value: Feeling; label: string }[] = [
  { value: "easy", label: "Facile" },
  { value: "mixed", label: "Mitigé" },
  { value: "hard", label: "Difficile" },
];
export const feelingLabel = (f: string | null | undefined) => FEELINGS.find((x) => x.value === f)?.label ?? null;

export const FREQ_TYPES: { value: FreqType; label: string }[] = [
  { value: "daily", label: "X fois par jour" },
  { value: "weekly", label: "X fois par semaine" },
  { value: "walk", label: "À chaque balade" },
  { value: "situation", label: "En situation" },
];

export type ExLite = {
  id: string;
  frequency_type: FreqType | string;
  frequency_target: number;
  status: ExerciseStatus | string;
  start_date: string;
  end_date?: string | null;
};
export type LogLite = { exercise_id: string; day: string; slot: number; feeling?: string | null };
export type PauseLite = { start_date: string; end_date: string };

/** Libellé humain d'une fréquence (« 2 fois par jour », « À chaque balade »…). */
export function frequencyLabel(type: string, target: number): string {
  const n = Math.max(1, target);
  switch (type) {
    case "weekly":
      return `${n} fois par semaine`;
    case "walk":
      return n > 1 ? `À chaque balade (${n} par jour)` : "À chaque balade";
    case "situation":
      return "Quand la situation se présente";
    default:
      return n === 1 ? "1 fois par jour" : `${n} fois par jour`;
  }
}

export function durationLabel(minutes: number | null | undefined, fallback?: string | null): string | null {
  if (minutes) return `${minutes} min`;
  return fallback ?? null;
}

/** Jour ISO de la semaine : 1 = lundi … 7 = dimanche. */
export function isoWeekday(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

export const WEEKDAYS = [
  { value: 1, short: "L", label: "Lundi" },
  { value: 2, short: "M", label: "Mardi" },
  { value: 3, short: "M", label: "Mercredi" },
  { value: 4, short: "J", label: "Jeudi" },
  { value: 5, short: "V", label: "Vendredi" },
  { value: 6, short: "S", label: "Samedi" },
  { value: 7, short: "D", label: "Dimanche" },
];

export function isPausedDay(day: string, pauses: PauseLite[]): boolean {
  return pauses.some((p) => p.start_date <= day && day <= p.end_date);
}

/** Tous les jours en pause entre deux dates incluses. */
export function pausedDaysBetween(pauses: PauseLite[], from: string, to: string): string[] {
  const out: string[] = [];
  for (const p of pauses) {
    let d = p.start_date < from ? from : p.start_date;
    const end = p.end_date > to ? to : p.end_date;
    while (d <= end) {
      out.push(d);
      d = addDays(d, 1);
    }
  }
  return [...new Set(out)].sort();
}

/** Un exercice est « en cours » ce jour-là (actif, commencé). */
export function isCurrent(ex: ExLite, day: string): boolean {
  return ex.status === "active" && ex.start_date <= day;
}

export const logKey = (exerciseId: string, day: string, slot: number) => `${exerciseId}|${day}|${slot}`;

export type TodaySlot = { slot: number; done: boolean; label: string };
export type TodayItem = {
  exerciseId: string;
  type: FreqType;
  slots: TodaySlot[];
  /** Compte dans l'anneau du jour (faux pour un « X fois par semaine » hors jours choisis). */
  counted: boolean;
  doneToday: number;
  /** Pour « X fois par semaine » : jours pratiqués cette semaine / objectif. */
  week?: { done: number; target: number; planned: boolean };
};
export type TodayPlan = {
  items: TodayItem[];
  /** Exercices « en situation » : hors checklist. */
  situations: { exerciseId: string; total: number; thisWeek: number; today: number }[];
  total: number;
  done: number;
  allDone: boolean;
  paused: boolean;
};

/**
 * Checklist du jour.
 * - daily : N emplacements (« 1 sur 2 ») ;
 * - walk : N balades ;
 * - weekly : 1 emplacement, compté dans l'anneau seulement si le jour fait partie
 *   des jours choisis par le client (sinon proposé « à placer cette semaine ») ;
 *   une fois l'objectif de la semaine atteint, il n'est plus proposé (sauf s'il est fait aujourd'hui) ;
 * - situation : jamais dans la checklist, compteur à part.
 * Les exercices faits passent après ceux à faire.
 */
export function todayPlan(input: {
  exercises: ExLite[];
  logs: LogLite[];
  today: string;
  pauses?: PauseLite[];
  plans?: Record<string, number[]>;
}): TodayPlan {
  const { exercises, logs, today } = input;
  const pauses = input.pauses ?? [];
  const plans = input.plans ?? {};
  const done = new Set(logs.map((l) => logKey(l.exercise_id, l.day, l.slot)));
  const monday = startOfWeek(today);
  const sunday = addDays(monday, 6);
  const wd = isoWeekday(today);
  const items: TodayItem[] = [];
  const situations: TodayPlan["situations"] = [];

  for (const ex of exercises) {
    if (!isCurrent(ex, today)) continue;
    const target = Math.max(1, ex.frequency_target || 1);
    const mine = logs.filter((l) => l.exercise_id === ex.id);
    if (ex.frequency_type === "situation") {
      situations.push({
        exerciseId: ex.id,
        total: mine.length,
        thisWeek: mine.filter((l) => l.day >= monday && l.day <= sunday).length,
        today: mine.filter((l) => l.day === today).length,
      });
      continue;
    }
    if (ex.frequency_type === "weekly") {
      const daysThisWeek = new Set(mine.filter((l) => l.day >= monday && l.day <= sunday).map((l) => l.day));
      const doneToday = done.has(logKey(ex.id, today, 1));
      const planned = (plans[ex.id] ?? []).includes(wd);
      if (!doneToday && daysThisWeek.size >= target) continue;
      items.push({
        exerciseId: ex.id,
        type: "weekly",
        slots: [{ slot: 1, done: doneToday, label: "Aujourd'hui" }],
        counted: planned || doneToday,
        doneToday: doneToday ? 1 : 0,
        week: { done: daysThisWeek.size, target, planned },
      });
      continue;
    }
    const type: FreqType = ex.frequency_type === "walk" ? "walk" : "daily";
    const slots: TodaySlot[] = Array.from({ length: target }, (_, i) => ({
      slot: i + 1,
      done: done.has(logKey(ex.id, today, i + 1)),
      label: type === "walk" ? (target > 1 ? `Balade ${i + 1}` : "Fait lors de la balade") : target > 1 ? `${i + 1} sur ${target}` : "Aujourd'hui",
    }));
    items.push({ exerciseId: ex.id, type, slots, counted: true, doneToday: slots.filter((s) => s.done).length });
  }

  const isDone = (it: TodayItem) => it.slots.every((s) => s.done);
  items.sort((a, b) => Number(isDone(a)) - Number(isDone(b)));
  const counted = items.filter((i) => i.counted);
  const total = counted.reduce((n, i) => n + i.slots.length, 0);
  const doneCount = counted.reduce((n, i) => n + i.slots.filter((s) => s.done).length, 0);
  return {
    items,
    situations,
    total,
    done: doneCount,
    allDone: total > 0 && doneCount >= total,
    paused: isPausedDay(today, pauses),
  };
}

/** Reste-t-il quelque chose à faire aujourd'hui ? (pastille de l'onglet, rappels) */
export function remainingToday(plan: TodayPlan): number {
  if (plan.paused) return 0;
  return Math.max(0, plan.total - plan.done);
}

/** Jours pratiqués (tous exercices confondus). */
export function practicedDays(logs: LogLite[]): string[] {
  return [...new Set(logs.map((l) => l.day))].sort();
}

export type WeekSummary = { moments: number; exercises: number; newLevels: number; days: number };

/** Bilan d'une semaine (lundi → dimanche). */
export function weekSummary(logs: LogLite[], levelDays: string[], monday: string): WeekSummary {
  const sunday = addDays(monday, 6);
  const inWeek = logs.filter((l) => l.day >= monday && l.day <= sunday);
  return {
    moments: inWeek.length,
    exercises: new Set(inWeek.map((l) => l.exercise_id)).size,
    newLevels: levelDays.filter((d) => d >= monday && d <= sunday).length,
    days: new Set(inWeek.map((l) => l.day)).size,
  };
}

/** Le bilan s'affiche le dimanche (semaine en cours) et le lundi (semaine passée). */
export function summaryWeekStart(today: string): string | null {
  const wd = isoWeekday(today);
  if (wd === 7) return startOfWeek(today);
  if (wd === 1) return addDays(startOfWeek(today), -7);
  return null;
}

export function summarySentence(s: WeekSummary, dogName: string): string {
  const parts = [`${s.moments} moment${s.moments > 1 ? "s" : ""} d'entraînement avec ${dogName}`];
  parts.push(`${s.exercises} exercice${s.exercises > 1 ? "s" : ""} pratiqué${s.exercises > 1 ? "s" : ""}`);
  if (s.newLevels > 0) parts.push(`${s.newLevels} nouveau${s.newLevels > 1 ? "x" : ""} niveau${s.newLevels > 1 ? "x" : ""}`);
  return parts.join(", ");
}

/** « 5 jours sur 7 cette semaine » (jours écoulés, pauses déduites). */
export function weekLegend(week: { practiced: boolean; paused: boolean; isFuture: boolean }[]): string {
  const practiced = week.filter((d) => d.practiced).length;
  const elapsed = week.filter((d) => !d.isFuture && !(d.paused && !d.practiced)).length;
  if (elapsed === 0) return "Semaine en pause";
  return `${practiced} jour${practiced > 1 ? "s" : ""} sur ${elapsed} cette semaine`;
}

// ---------------------------------------------------------------------------
// Jalons automatiques
// ---------------------------------------------------------------------------
export type ExerciseMilestone = { key: string; title: string; description: string; day: string; exerciseId?: string };

/**
 * - premier exercice coché ;
 * - première semaine complète (7 jours pratiqués d'affilée, les pauses ne cassent pas l'enchaînement) ;
 * - 10 jours pratiqués sur un même exercice ;
 * - premier « Facile » après des « Difficile » sur un exercice.
 * Dédoublonnés en base par auto_key.
 */
export function exerciseMilestones(input: {
  logs: (LogLite & { created_at?: string })[];
  titles: Record<string, string>;
  pauses?: PauseLite[];
}): ExerciseMilestone[] {
  const out: ExerciseMilestone[] = [];
  const pauses = input.pauses ?? [];
  const days = practicedDays(input.logs);
  if (days.length > 0) {
    out.push({ key: "first_check", title: "Premier exercice coché", description: "Le début d'une belle routine.", day: days[0] });
  }
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    let contiguous = false;
    if (prev) {
      contiguous = diffDays(prev, d) === 1;
      if (!contiguous) {
        contiguous = true;
        for (let x = addDays(prev, 1); x < d; x = addDays(x, 1)) {
          if (!isPausedDay(x, pauses)) {
            contiguous = false;
            break;
          }
        }
      }
    }
    run = contiguous ? run + 1 : 1;
    if (run === 7) {
      out.push({ key: "first_week", title: "Première semaine complète", description: "Sept jours d'entraînement d'affilée.", day: d });
      break;
    }
    prev = d;
  }

  const byEx = new Map<string, (LogLite & { created_at?: string })[]>();
  for (const l of input.logs) byEx.set(l.exercise_id, [...(byEx.get(l.exercise_id) ?? []), l]);
  for (const [exId, list] of byEx) {
    const title = input.titles[exId] ?? "un exercice";
    const exDays = [...new Set(list.map((l) => l.day))].sort();
    if (exDays.length >= 10) {
      out.push({
        key: `ten_days:${exId}`,
        title: `10 jours d'entraînement : ${title}`,
        description: "Dix jours de pratique sur le même exercice, la régularité paie.",
        day: exDays[9],
        exerciseId: exId,
      });
    }
    const ordered = [...list].sort((a, b) => (a.day === b.day ? (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.slot - b.slot : a.day.localeCompare(b.day)));
    let sawHard = false;
    for (const l of ordered) {
      if (l.feeling === "hard") sawHard = true;
      else if (l.feeling === "easy" && sawHard) {
        out.push({
          key: `easy_after_hard:${exId}`,
          title: `Premier « Facile » : ${title}`,
          description: "Après des séances difficiles, l'exercice devient plus simple. Bravo pour la persévérance.",
          day: l.day,
          exerciseId: exId,
        });
        break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Heatmap (frise des jours pratiqués)
// ---------------------------------------------------------------------------
export type HeatDay = { ymd: string; count: number; paused: boolean; future: boolean; inRange: boolean };

/** Grille de semaines (lundi en tête) couvrant les `weeks` dernières semaines. */
export function heatmap(logs: LogLite[], today: string, weeks: number, pauses: PauseLite[] = [], from?: string): HeatDay[][] {
  const counts = new Map<string, number>();
  for (const l of logs) counts.set(l.day, (counts.get(l.day) ?? 0) + 1);
  const start = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const ymd = addDays(start, w * 7 + d);
      return {
        ymd,
        count: counts.get(ymd) ?? 0,
        paused: isPausedDay(ymd, pauses),
        future: ymd > today,
        inRange: !from || ymd >= from,
      };
    }),
  );
}

/** Répartition des ressentis par semaine (du plus ancien au plus récent). */
export function feelingsByWeek(logs: LogLite[], today: string, weeks: number) {
  const start = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) => {
    const from = addDays(start, w * 7);
    const to = addDays(from, 6);
    const list = logs.filter((l) => l.day >= from && l.day <= to);
    return {
      from,
      easy: list.filter((l) => l.feeling === "easy").length,
      mixed: list.filter((l) => l.feeling === "mixed").length,
      hard: list.filter((l) => l.feeling === "hard").length,
      days: new Set(list.map((l) => l.day)).size,
    };
  });
}

// ---------------------------------------------------------------------------
// Phrases d'encouragement (vouvoiement, jamais de tiret cadratin)
// ---------------------------------------------------------------------------
export const ENCOURAGEMENTS = [
  "Tout est fait pour aujourd'hui. {dog} a passé un beau moment avec vous.",
  "Programme du jour terminé. Ces petits moments construisent la confiance, jour après jour.",
  "Bravo à vous deux. La régularité compte bien plus que la perfection.",
  "C'est noté. {dog} apprend, et vous aussi : c'est tout l'intérêt du chemin.",
  "Belle journée d'entraînement. Prenez le temps d'un câlin ou d'un jeu libre maintenant.",
  "Tout est coché. Votre constance se voit déjà dans votre duo.",
  "Mission du jour accomplie, en douceur. Rendez-vous demain si le cœur vous en dit.",
  "Merci pour ce temps partagé avec {dog}. Chaque répétition compte.",
  "Voilà une journée bien remplie. {dog} peut se reposer, c'est aussi comme ça qu'on apprend.",
  "Exercices faits. Vous offrez à {dog} des repères clairs, c'est précieux.",
  "Tout est fait. Notez dans un coin ce qui vous a fait sourire aujourd'hui.",
  "Bravo. Petit à petit, le lien se tisse entre vous deux.",
  "Journée complète. Soyez fiers de ce que vous construisez ensemble.",
  "Programme terminé. Le progrès se cache souvent dans ces petites séances tranquilles.",
];

/** Une phrase différente d'un jour à l'autre (deux jours consécutifs ne se répètent jamais). */
export function encouragementFor(today: string, dogName: string): string {
  const n = Math.round(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) / 86400000);
  const phrase = ENCOURAGEMENTS[((n % ENCOURAGEMENTS.length) + ENCOURAGEMENTS.length) % ENCOURAGEMENTS.length];
  return phrase.replaceAll("{dog}", dogName);
}

/** Série : message bienveillant, jamais négatif. */
export function streakLine(current: number, dogName: string, practicedThisWeek: number): string {
  if (current >= 2) return `${current} jours d'affilée avec ${dogName}`;
  if (current === 1) return `Un jour de plus avec ${dogName}, bravo.`;
  if (practicedThisWeek > 0) return "On reprend quand vous voulez.";
  return `Quelques minutes suffisent pour commencer avec ${dogName}.`;
}
