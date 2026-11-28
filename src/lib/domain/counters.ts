/** Compteurs partagés (logique pure, testée). */

type PastAppt = { session_reports: unknown };

/** Une séance passée est « à rédiger » si aucun compte rendu ne lui est rattaché. */
export function hasNoReport(a: PastAppt): boolean {
  const rep = a.session_reports as { id: string }[] | { id: string } | null | undefined;
  return Array.isArray(rep) ? rep.length === 0 : !rep;
}

export function countToWrite<A extends PastAppt, D>(past: A[], drafts: D[]) {
  const toWrite = past.filter(hasNoReport);
  return { toWrite, count: toWrite.length + drafts.length };
}
