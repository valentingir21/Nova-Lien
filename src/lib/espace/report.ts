import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { signedUrls, videoEmbed } from "@/lib/storage";
import { durationLabel, frequencyLabel } from "@/lib/domain/exercises";
import type { ViewItem } from "@/components/private/media/Viewer";

/**
 * Charge un compte rendu « tel que le client le voit ».
 * forClient = true : exige le statut publié (défense en profondeur, en plus de la RLS)
 * et n'inclut JAMAIS les notes privées.
 */
export async function loadReportView(supabase: ServerSupabase, reportId: string, opts: { forClient: boolean }) {
  let q = supabase
    .from("session_reports")
    .select(
      "id, dog_id, status, session_number, session_total, session_date, place_label, attendees, mood_energy, stress_level, context, goal, worked_themes, worked_details, wins, vigilance, observations, equipment, troubleshooting_resource_id, next_appointment_id, published_at",
    )
    .eq("id", reportId);
  if (opts.forClient) q = q.eq("status", "published");
  const { data: report } = await q.maybeSingle();
  if (!report) return null;

  const [{ data: exRows }, { data: media }, { data: feedback }, troubleshooting, next] = await Promise.all([
    supabase
      .from("duo_exercises")
      .select(
        "id, title, instructions, frequency_type, frequency_target, frequency_label, duration_minutes, duration_label, current_level, level_label, status, template_id, position, resources(id, title), exercise_templates(status, exercise_template_levels(position, name))",
      )
      .eq("report_id", report.id)
      .order("position"),
    supabase
      .from("media")
      .select("id, kind, storage_path, external_url, caption, visible_to_client")
      .eq("report_id", report.id)
      .order("created_at"),
    supabase
      .from("client_feedback")
      .select("id, rating, between_text, exercises_done, difficulties, questions, submitted_at, read_by_admin_at, updated_at")
      .eq("report_id", report.id)
      .maybeSingle(),
    report.troubleshooting_resource_id
      ? supabase.from("resources").select("id, title").eq("id", report.troubleshooting_resource_id).maybeSingle()
      : Promise.resolve({ data: null }),
    report.next_appointment_id
      ? supabase.from("appointments").select("id, starts_at, place_label, status").eq("id", report.next_appointment_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const exIds = (exRows ?? []).map((h) => h.id);
  const { data: logs } = exIds.length ? await supabase.from("exercise_logs").select("exercise_id, day").in("exercise_id", exIds) : { data: [] };
  const exercises = (exRows ?? []).map((x) => {
    const tpl = x.exercise_templates as unknown as { status: string; exercise_template_levels: { position: number; name: string }[] } | null;
    const levels = tpl && (!opts.forClient || tpl.status === "published") ? tpl.exercise_template_levels : [];
    const lvl = x.current_level ? levels.find((l) => l.position === x.current_level) : null;
    return {
      id: x.id,
      title: x.title,
      instructions: x.instructions,
      status: x.status,
      level: lvl ? `Niveau ${lvl.position} : ${lvl.name}` : x.level_label,
      frequency: x.frequency_type === "daily" && x.frequency_label && !x.template_id ? x.frequency_label : frequencyLabel(x.frequency_type, x.frequency_target),
      duration: durationLabel(x.duration_minutes, x.duration_label),
      resource: x.resources as unknown as { id: string; title: string } | null,
      daysPracticed: new Set((logs ?? []).filter((l) => l.exercise_id === x.id).map((l) => l.day)).size,
    };
  });

  const visibleMedia = (media ?? []).filter((m) => !opts.forClient || m.visible_to_client);
  const { data: fbMedia } = feedback
    ? await supabase.from("media").select("id, kind, storage_path, external_url, caption").eq("feedback_id", feedback.id).order("created_at")
    : { data: [] };
  const urls = await signedUrls(supabase, "media", [...visibleMedia, ...(fbMedia ?? [])].map((m) => m.storage_path));
  const toView = (m: { id: string; kind: string; storage_path: string | null; external_url: string | null; caption: string | null }): ViewItem => ({
    id: m.id,
    kind: m.kind as ViewItem["kind"],
    url: m.storage_path ? urls.get(m.storage_path) ?? null : m.external_url,
    embed: m.kind === "link" ? videoEmbed(m.external_url) : null,
    caption: m.caption,
  });

  return {
    report,
    exercises,
    media: visibleMedia.map(toView),
    feedback,
    feedbackMedia: (fbMedia ?? []).map(toView),
    troubleshooting: troubleshooting.data,
    next: next.data,
  };
}

export type ReportView = NonNullable<Awaited<ReturnType<typeof loadReportView>>>;
