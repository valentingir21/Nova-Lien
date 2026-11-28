import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { parisYmd } from "@/lib/domain/dates";
import { autoMilestones } from "@/lib/domain/progress";
import { exerciseMilestones } from "@/lib/domain/exercises";

/**
 * Jalons automatiques d'un duo (premier exercice, première semaine, 10 jours,
 * premier « Facile » après des « Difficile », forfait à mi-parcours).
 * À appeler APRÈS avoir vérifié que l'utilisateur a accès au duo.
 * Écrit avec la clé secrète (les clients n'ont aucun droit d'écriture sur les jalons).
 */
export async function refreshAutoMilestones(dogId: string) {
  const db = createAdminClient();
  const [{ data: logs }, { data: exercises }, { data: pauses }, { data: packages }, { data: appts }] = await Promise.all([
    db.from("exercise_logs").select("exercise_id, day, slot, feeling, created_at").eq("dog_id", dogId),
    db.from("duo_exercises").select("id, title").eq("dog_id", dogId),
    db.from("duo_pauses").select("start_date, end_date").eq("dog_id", dogId),
    db.from("packages").select("id, title, sessions_count").eq("dog_id", dogId),
    db.from("appointments").select("id, package_id, starts_at, status").eq("dog_id", dogId),
  ]);
  const titles = Object.fromEntries((exercises ?? []).map((e) => [e.id, e.title]));
  const fromLogs = exerciseMilestones({ logs: logs ?? [], titles, pauses: pauses ?? [] });
  const fromPackages = autoMilestones({ practicedDays: [], packages: packages ?? [], appts: appts ?? [], today: parisYmd() });
  const list = [
    ...fromLogs.map((m) => ({ dog_id: dogId, day: m.day, title: m.title, description: m.description, kind: "auto", auto_key: m.key, exercise_id: m.exerciseId ?? null })),
    ...fromPackages.map((m) => ({ dog_id: dogId, day: m.day, title: m.title, description: m.description, kind: "auto", auto_key: m.key, exercise_id: null })),
  ];
  if (list.length === 0) return;
  await db.from("milestones").upsert(list, { onConflict: "dog_id,auto_key", ignoreDuplicates: true });
}
