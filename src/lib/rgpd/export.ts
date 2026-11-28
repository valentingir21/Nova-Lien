import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { RGPD_VERSION } from "@/lib/schemas/options";

/**
 * Export des données d'un client (droit d'accès / portabilité).
 * full = false : version « client » sans notes privées ni journal interne.
 * full = true  : version complète pour l'administratrice (réponse à une demande d'accès).
 * À n'appeler qu'APRÈS vérification des droits (client propriétaire ou admin).
 */
export async function buildClientExport(clientId: string, opts: { full: boolean }) {
  const db = createAdminClient();
  const { data: client } = await db.from("clients").select("*").eq("id", clientId).single();
  const { data: dogs } = await db.from("dogs").select("*").eq("client_id", clientId);
  const dogIds = (dogs ?? []).map((d) => d.id);
  const inDogs = <T,>(p: PromiseLike<{ data: T | null }>) => p;
  const [prefs, problems, objectives, packages, appointments, reports, exercises, logs, feedback, media, milestones, testimonials, threads, messages, pauses, plans, reminders] = await Promise.all([
    db.from("client_preferences").select("*").eq("client_id", clientId).maybeSingle(),
    inDogs(db.from("duo_problems").select("*, duo_problem_private(human_attitude, visible_to_client)").in("dog_id", dogIds)),
    inDogs(db.from("duo_objectives").select("*").in("dog_id", dogIds)),
    inDogs(db.from("packages").select("*").in("dog_id", dogIds)),
    inDogs(db.from("appointments").select("*").in("dog_id", dogIds)),
    inDogs(
      opts.full
        ? db.from("session_reports").select("*").in("dog_id", dogIds)
        : db.from("session_reports").select("*").in("dog_id", dogIds).eq("status", "published"),
    ),
    inDogs(db.from("duo_exercises").select("*").in("dog_id", dogIds)),
    inDogs(db.from("exercise_logs").select("exercise_id, day, slot, source, feeling, note, done_by, media_path, media_kind, created_at").in("dog_id", dogIds)),
    inDogs(db.from("client_feedback").select("*").in("dog_id", dogIds)),
    inDogs(db.from("media").select("id, dog_id, report_id, feedback_id, kind, storage_path, external_url, caption, created_at").in("dog_id", dogIds)),
    inDogs(db.from("milestones").select("*").in("dog_id", dogIds)),
    db.from("testimonials").select("*").eq("client_id", clientId),
    inDogs(db.from("exercise_threads").select("id, exercise_id, kind, status, decision, admin_read_at, created_at").in("dog_id", dogIds)),
    inDogs(db.from("exercise_messages").select("thread_id, author_role, body, media_path, media_kind, created_at").in("dog_id", dogIds)),
    inDogs(db.from("duo_pauses").select("dog_id, start_date, end_date, reason, created_at").in("dog_id", dogIds)),
    inDogs(db.from("exercise_day_plans").select("exercise_id, weekdays").in("dog_id", dogIds)),
    db.from("reminder_preferences").select("*").eq("client_id", clientId).maybeSingle(),
  ]);
  const publishedIds = new Set((reports.data ?? []).map((r) => r.id));
  const out: Record<string, unknown> = {
    format: "NOVA LIEN, export de données personnelles",
    generated_at: new Date().toISOString(),
    consent_text_version: RGPD_VERSION,
    client,
    preferences: prefs.data,
    dogs,
    // Export client : « Attitude de l'humain » seulement si visible ; export admin : tout (droit d'accès).
    problems: (problems.data ?? []).map(({ duo_problem_private: pv, ...p }) => {
      const priv = (Array.isArray(pv) ? pv[0] : pv) as { human_attitude: string | null; visible_to_client: boolean } | null;
      return { ...p, human_attitude: priv && (opts.full || priv.visible_to_client) ? priv.human_attitude : null };
    }),
    objectives: objectives.data,
    packages: packages.data,
    appointments: appointments.data,
    session_reports: reports.data,
    exercises: opts.full ? exercises.data : (exercises.data ?? []).filter((h) => !h.report_id || publishedIds.has(h.report_id)),
    exercise_logs: logs.data,
    exercise_threads: threads.data,
    exercise_messages: messages.data,
    pauses: pauses.data,
    exercise_day_plans: plans.data,
    reminder_preferences: reminders.data,
    feedback: feedback.data,
    media: opts.full ? media.data : (media.data ?? []).filter((m) => !m.report_id || publishedIds.has(m.report_id)),
    milestones: milestones.data,
    testimonials: testimonials.data,
  };
  if (opts.full) {
    const [notes, reportNotes] = await Promise.all([
      db.from("private_notes").select("*").in("dog_id", dogIds),
      db.from("report_private_notes").select("*").in("report_id", (reports.data ?? []).map((r) => r.id)),
    ]);
    out.private_notes = notes.data;
    out.report_private_notes = reportNotes.data;
  }
  return out;
}
