/**
 * Évolution de la charge mentale par problématique : valeur au bilan, dernière
 * réévaluation du client, et possibilité d'en faire une nouvelle (une par semaine).
 */
export type ProblemLite = { id: string; problem: string; mental_load: number | null };
export type CheckinLite = { problem_id: string; value: number; created_at: string };
export type LoadEvolution = {
  id: string;
  problem: string;
  bilan: number | null;
  latest: number | null;
  latestAt: string | null;
  delta: number | null;
  canCheckin: boolean;
  nextCheckinAt: string | null;
};

const SIX_DAYS = 6 * 24 * 3600 * 1000;

export function loadEvolution(problems: ProblemLite[], checkins: CheckinLite[], now = new Date()): LoadEvolution[] {
  return problems.map((p) => {
    const mine = checkins.filter((c) => c.problem_id === p.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const last = mine[0] ?? null;
    const lastTime = last ? new Date(last.created_at).getTime() : null;
    const canCheckin = lastTime === null || now.getTime() - lastTime > SIX_DAYS;
    return {
      id: p.id,
      problem: p.problem,
      bilan: p.mental_load,
      latest: last?.value ?? null,
      latestAt: last?.created_at ?? null,
      delta: last && p.mental_load ? last.value - p.mental_load : null,
      canCheckin,
      nextCheckinAt: canCheckin || lastTime === null ? null : new Date(lastTime + SIX_DAYS).toISOString(),
    };
  });
}

/** « Réactivité envers les chiens : 8 au bilan, 5 aujourd'hui » */
export function evolutionSentence(e: LoadEvolution): string {
  if (e.bilan && e.latest) return `${e.problem} : ${e.bilan} au bilan, ${e.latest} aujourd'hui`;
  if (e.bilan) return `${e.problem} : ${e.bilan} au bilan`;
  return e.problem;
}
