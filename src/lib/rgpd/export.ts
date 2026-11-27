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
  const [prefs, problems, objectives, packages, appointments, reports, homework, checks, feedback, media, milestones, testimonials] = await Promise.all([
    db.from("client_preferences").select("*").eq("client_id", clientId).maybeSingle(),
    inDogs(db.from("duo_problems").select("*").in("dog_id", dogIds)),
    inDogs(db.from("duo_objectives").select("*").in("dog_id", dogIds)),
    inDogs(db.from("packages").select("*").in("dog_id", dogIds)),
    inDogs(db.from("appointments").select("*").in("dog_id", dogIds)),
    inDogs(
      opts.full
        ? db.from("session_reports").select("*").in("dog_id", dogIds)
        : db.from("session_reports").select("*").in("dog_id", dogIds).eq("status", "published"),
    ),
    inDogs(db.from("homework").select("*").in("dog_id", dogIds)),
    inDogs(db.from("homework_checks").select("homework_id, day, created_at").in("dog_id", dogIds)),
    inDogs(db.from("client_feedback").select("*").in("dog_id", dogIds)),
    inDogs(db.from("media").select("id, dog_id, report_id, feedback_id, kind, storage_path, external_url, caption, created_at").in("dog_id", dogIds)),
    inDogs(db.from("milestones").select("*").in("dog_id", dogIds)),
    db.from("testimonials").select("*").eq("client_id", clientId),
  ]);
  const publishedIds = new Set((reports.data ?? []).map((r) => r.id));
  const out: Record<string, unknown> = {
    format: "NOVA LIEN, export de données personnelles",
    generated_at: new Date().toISOString(),
    consent_text_version: RGPD_VERSION,
    client,
    preferences: prefs.data,
    dogs,
    problems: problems.data,
    objectives: objectives.data,
    packages: packages.data,
    appointments: appointments.data,
    session_reports: reports.data,
    homework: opts.full ? homework.data : (homework.data ?? []).filter((h) => publishedIds.has(h.report_id)),
    homework_checks: checks.data,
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
