import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { addDays, parisToUtc, parisYmd } from "@/lib/domain/dates";
import { isPausedDay } from "@/lib/domain/exercises";

type DB = SupabaseClient<Database>;
export type InboxDog = { id: string; name: string; photo_path: string | null; client: string };
export type InboxItem = { id: string; dog: InboxDog; exercise: string; at: string; text: string | null };

/**
 * Ce qui attend Amandine entre deux séances (tableau de bord et récapitulatif) :
 * blocages, demandes de niveau, vidéos récentes, duos sans entraînement depuis 7 jours.
 */
export async function exerciseInbox(db: DB) {
  const today = parisYmd();
  const weekAgo = addDays(today, -7);
  const [{ data: threads }, { data: logVideos }, { data: active }, { data: recent }, { data: pauses }] = await Promise.all([
    db
      .from("exercise_threads")
      .select("id, kind, status, admin_read_at, created_at, duo_exercises(title), dogs(id, name, photo_path, clients(first_name, last_name)), exercise_messages(author_role, body, media_kind, created_at)")
      .or(`status.eq.open,created_at.gte.${parisToUtc(weekAgo).toISOString()}`)
      .order("created_at", { ascending: false }),
    db
      .from("exercise_logs")
      .select("id, day, created_at, duo_exercises(title), dogs(id, name, photo_path, clients(first_name, last_name))")
      .eq("media_kind", "video")
      .gte("day", weekAgo)
      .order("created_at", { ascending: false }),
    db.from("duo_exercises").select("dog_id, report_id, session_reports(status), dogs(id, name, photo_path, archived_at, clients(first_name, last_name, archived_at))").eq("status", "active"),
    db.from("exercise_logs").select("dog_id, day").gte("day", weekAgo),
    db.from("duo_pauses").select("dog_id, start_date, end_date").gte("end_date", weekAgo),
  ]);
  type DogRow = { id: string; name: string; photo_path: string | null; clients: { first_name: string; last_name: string } };
  const toDog = (d: DogRow): InboxDog => ({ id: d.id, name: d.name, photo_path: d.photo_path, client: `${d.clients.first_name} ${d.clients.last_name}`.trim() });
  type Msg = { author_role: string; body: string | null; media_kind: string | null; created_at: string };
  const th = (threads ?? []) as unknown as { id: string; kind: string; status: string; admin_read_at: string | null; created_at: string; duo_exercises: { title: string } | null; dogs: DogRow; exercise_messages: Msg[] }[];
  const item = (t: (typeof th)[number]): InboxItem => ({
    id: t.id,
    dog: toDog(t.dogs),
    exercise: t.duo_exercises?.title ?? "Exercice",
    at: t.created_at,
    text: t.exercise_messages.find((m) => m.author_role === "client")?.body ?? null,
  });
  const blocked = th.filter((t) => t.kind === "blocked" && t.status === "open").map(item);
  const levelRequests = th.filter((t) => t.kind === "level_request" && t.status === "open").map(item);
  const videos: InboxItem[] = [
    ...th.filter((t) => t.exercise_messages.some((m) => m.author_role === "client" && m.media_kind === "video") && (t.status === "open" || !t.admin_read_at)).map(item),
    ...((logVideos ?? []) as unknown as { id: string; created_at: string; duo_exercises: { title: string } | null; dogs: DogRow }[]).map((l) => ({
      id: l.id,
      dog: toDog(l.dogs),
      exercise: l.duo_exercises?.title ?? "Exercice",
      at: l.created_at,
      text: null,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  type ActiveRow = { dog_id: string; report_id: string | null; session_reports: { status: string } | null; dogs: DogRow & { archived_at: string | null; clients: { archived_at: string | null } } };
  const practiced = new Set((recent ?? []).map((r) => r.dog_id));
  const seen = new Set<string>();
  const inactive: InboxDog[] = [];
  for (const r of (active ?? []) as unknown as ActiveRow[]) {
    if (seen.has(r.dog_id) || !r.dogs || r.dogs.archived_at || r.dogs.clients?.archived_at) continue;
    if (r.report_id && r.session_reports?.status !== "published") continue;
    seen.add(r.dog_id);
    if (practiced.has(r.dog_id)) continue;
    const mine = (pauses ?? []).filter((p) => p.dog_id === r.dog_id);
    // Hors pause : si le duo a été en pause sur la période, on ne le relance pas.
    let pausedSomeDay = false;
    for (let d = weekAgo; d <= today; d = addDays(d, 1)) if (isPausedDay(d, mine)) pausedSomeDay = true;
    if (pausedSomeDay) continue;
    inactive.push(toDog(r.dogs));
  }
  return { blocked, levelRequests, videos, inactive };
}
