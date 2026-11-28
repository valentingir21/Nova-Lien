import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { addDays, fmtShort, parisYmd } from "@/lib/domain/dates";
import { feelingLabel } from "@/lib/domain/exercises";

export type SinceSummary = {
  from: string;
  to: string;
  exercises: {
    id: string;
    title: string;
    days: number;
    moments: number;
    easy: number;
    mixed: number;
    hard: number;
    notes: { day: string; text: string; by: string | null; feeling: string | null }[];
    people: string[];
  }[];
  blocks: { exercise: string; day: string; body: string | null; answered: boolean }[];
  videos: { exercise: string; day: string }[];
  levelRequests: { exercise: string; day: string; status: string }[];
  pauses: { start: string; end: string; reason: string | null }[];
};

/**
 * « Depuis la dernière séance » : ce que le duo a fait entre la séance
 * précédente et celle du compte rendu en cours. Aide de travail, jamais
 * montrée au client.
 */
export async function loadSinceLastSession(supabase: ServerSupabase, report: { id: string; dog_id: string; session_date: string }): Promise<SinceSummary> {
  const to = parisYmd(report.session_date);
  const { data: prev } = await supabase
    .from("session_reports")
    .select("session_date")
    .eq("dog_id", report.dog_id)
    .neq("id", report.id)
    .lt("session_date", report.session_date)
    .order("session_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  const from = prev ? parisYmd(prev.session_date) : addDays(to, -14);

  const [{ data: exs }, { data: logs }, { data: threads }, { data: pauses }] = await Promise.all([
    supabase.from("duo_exercises").select("id, title").eq("dog_id", report.dog_id),
    supabase.from("exercise_logs").select("exercise_id, day, feeling, note, done_by, media_kind").eq("dog_id", report.dog_id).gte("day", from).lte("day", to),
    supabase
      .from("exercise_threads")
      .select("exercise_id, kind, status, created_at, exercise_messages(author_role, body, media_kind)")
      .eq("dog_id", report.dog_id)
      .gte("created_at", `${from}T00:00:00Z`),
    supabase.from("duo_pauses").select("start_date, end_date, reason").eq("dog_id", report.dog_id).lte("start_date", to).gte("end_date", from),
  ]);
  const title = new Map((exs ?? []).map((e) => [e.id, e.title]));
  const ids = [...new Set((logs ?? []).map((l) => l.exercise_id))];
  type Msg = { author_role: string; body: string | null; media_kind: string | null };
  const th = (threads ?? []) as unknown as { exercise_id: string; kind: string; status: string; created_at: string; exercise_messages: Msg[] }[];
  return {
    from,
    to,
    exercises: ids.map((id) => {
      const mine = (logs ?? []).filter((l) => l.exercise_id === id);
      return {
        id,
        title: title.get(id) ?? "Exercice",
        days: new Set(mine.map((l) => l.day)).size,
        moments: mine.length,
        easy: mine.filter((l) => l.feeling === "easy").length,
        mixed: mine.filter((l) => l.feeling === "mixed").length,
        hard: mine.filter((l) => l.feeling === "hard").length,
        notes: mine.filter((l) => l.note).map((l) => ({ day: l.day, text: l.note!, by: l.done_by, feeling: l.feeling })),
        people: [...new Set(mine.map((l) => l.done_by).filter(Boolean) as string[])],
      };
    }),
    blocks: th
      .filter((t) => t.kind === "blocked")
      .map((t) => ({ exercise: title.get(t.exercise_id) ?? "Exercice", day: t.created_at.slice(0, 10), body: t.exercise_messages.find((m) => m.author_role === "client")?.body ?? null, answered: t.exercise_messages.some((m) => m.author_role === "admin") })),
    videos: [
      ...th.filter((t) => t.exercise_messages.some((m) => m.author_role === "client" && m.media_kind === "video")).map((t) => ({ exercise: title.get(t.exercise_id) ?? "Exercice", day: t.created_at.slice(0, 10) })),
      ...(logs ?? []).filter((l) => l.media_kind === "video").map((l) => ({ exercise: title.get(l.exercise_id) ?? "Exercice", day: l.day })),
    ],
    levelRequests: th.filter((t) => t.kind === "level_request").map((t) => ({ exercise: title.get(t.exercise_id) ?? "Exercice", day: t.created_at.slice(0, 10), status: t.status })),
    pauses: (pauses ?? []).map((p) => ({ start: p.start_date, end: p.end_date, reason: p.reason })),
  };
}

const d = (ymd: string) => fmtShort(ymd + "T12:00:00Z");

/** Texte inséré dans le compte rendu (modifiable ensuite, sans tiret cadratin). */
export function sinceLastSessionText(s: SinceSummary): string {
  const lines: string[] = [`Depuis la dernière séance (du ${d(s.from)} au ${d(s.to)}) :`];
  if (s.exercises.length === 0) lines.push("Pas d'entraînement noté dans l'espace.");
  for (const e of s.exercises) {
    const feel = [e.easy && `${e.easy} facile`, e.mixed && `${e.mixed} mitigé`, e.hard && `${e.hard} difficile`].filter(Boolean).join(", ");
    lines.push(`• ${e.title} : ${e.days} jour${e.days > 1 ? "s" : ""} pratiqué${e.days > 1 ? "s" : ""}${feel ? ` (ressentis : ${feel})` : ""}${e.people.length ? `, avec ${e.people.join(", ")}` : ""}.`);
    for (const n of e.notes.slice(0, 3)) lines.push(`  « ${n.text} »${n.feeling ? ` (${feelingLabel(n.feeling)?.toLowerCase()})` : ""}`);
  }
  if (s.blocks.length) lines.push(`Blocages signalés : ${s.blocks.map((b) => b.exercise).join(", ")}.`);
  if (s.levelRequests.length) lines.push(`Demandes de niveau : ${s.levelRequests.map((b) => b.exercise).join(", ")}.`);
  if (s.pauses.length) lines.push(`Pauses : ${s.pauses.map((p) => `du ${d(p.start)} au ${d(p.end)}${p.reason ? ` (${p.reason})` : ""}`).join(", ")}.`);
  return lines.join("\n");
}
