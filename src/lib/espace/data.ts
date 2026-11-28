import "server-only";
import { cache } from "react";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";
import { addDays, parisYmd } from "@/lib/domain/dates";
import { computeStreak, packageProgress, type ApptLite } from "@/lib/domain/progress";
import { pausedDaysBetween } from "@/lib/domain/exercises";
import { signedUrl, signedUrls } from "@/lib/storage";

/*
 * Chargement des données de l'espace client.
 * IMPORTANT : en aperçu admin, la RLS laisse tout passer. Toutes les requêtes
 * filtrent donc EXPLICITEMENT ce que le client a le droit de voir
 * (comptes rendus publiés uniquement, jamais de notes privées).
 */

export const dogPhotoUrl = cache(async (path: string | null) => {
  const supabase = await createClient();
  return signedUrl(supabase, "dog-photos", path);
});

export async function publishedReports(supabase: ServerSupabase, dogId: string) {
  const { data } = await supabase
    .from("session_reports")
    .select("id, session_number, session_total, session_date, place_label, goal, wins, published_at, appointment_id")
    .eq("dog_id", dogId)
    .eq("status", "published")
    .order("session_date", { ascending: false });
  return data ?? [];
}

export async function loadHome(dogId: string) {
  const supabase = await createClient();
  const today = parisYmd();
  const nowIso = new Date().toISOString();

  const [apptsRes, pkgsRes, milestonesRes, reports, allLogsRes, pausesRes] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, package_id, starts_at, status, type, place_label, place_address, gps_url")
      .eq("dog_id", dogId)
      .order("starts_at"),
    supabase.from("packages").select("id, title, sessions_count, purchase_date").eq("dog_id", dogId).order("purchase_date", { ascending: false }),
    supabase.from("milestones").select("id, day, title, description, kind").eq("dog_id", dogId).order("day", { ascending: false }).limit(3),
    publishedReports(supabase, dogId),
    supabase.from("exercise_logs").select("day").eq("dog_id", dogId).gte("day", addDays(today, -120)),
    supabase.from("duo_pauses").select("start_date, end_date").eq("dog_id", dogId),
  ]);

  const appts = (apptsRes.data ?? []) as (ApptLite & { type: string; place_label: string | null; place_address: string | null; gps_url: string | null })[];
  const next = appts.find((a) => a.starts_at >= nowIso && (a.status === "to_confirm" || a.status === "confirmed")) ?? null;
  const packages = pkgsRes.data ?? [];
  const current = packages[0] ?? null;
  const progress = current ? packageProgress(current, appts) : null;
  const lastReport = reports[0] ?? null;

  let feedbackPending = false;
  if (lastReport) {
    const { data: fb } = await supabase.from("client_feedback").select("submitted_at").eq("report_id", lastReport.id).maybeSingle();
    feedbackPending = !fb?.submitted_at;
  }

  const practiced = [...new Set((allLogsRes.data ?? []).map((c) => c.day))];
  const pausedDays = pausedDaysBetween(pausesRes.data ?? [], addDays(today, -120), addDays(today, 7));
  const streak = computeStreak(practiced, today, pausedDays);

  return {
    today,
    next,
    nextLabel: next && current ? sessionNumberLabel(next, appts, packages) : null,
    lastReport,
    current,
    progress,
    streak,
    practiced,
    pausedDays,
    milestones: milestonesRes.data ?? [],
    feedbackPending,
  };
}

function sessionNumberLabel(appt: ApptLite, appts: ApptLite[], packages: { id: string; sessions_count: number }[]) {
  if (!appt.package_id) return null;
  const pkg = packages.find((p) => p.id === appt.package_id);
  if (!pkg) return null;
  const list = appts
    .filter((a) => a.package_id === pkg.id && ["to_confirm", "confirmed", "done"].includes(a.status))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const n = list.findIndex((a) => a.id === appt.id) + 1;
  return n > 0 ? `${n}/${pkg.sessions_count}` : null;
}

/** Ressources visibles par le client (reproduit la RLS, utile en aperçu admin). */
export async function visibleResources(supabase: ServerSupabase, dogId: string) {
  const [{ data: all }, { data: assigned }, { data: exercises }, { data: published }, { data: troubleshoot }] = await Promise.all([
    supabase.from("resources").select("id, title, description, category, kind, storage_path, external_url, visibility, is_troubleshooting, created_at, content").eq("published", true).order("created_at", { ascending: false }),
    supabase.from("resource_assignments").select("resource_id").eq("dog_id", dogId),
    supabase.from("duo_exercises").select("resource_id, template_id, report_id").eq("dog_id", dogId),
    supabase.from("session_reports").select("id").eq("dog_id", dogId).eq("status", "published"),
    supabase.from("session_reports").select("troubleshooting_resource_id").eq("dog_id", dogId).eq("status", "published"),
  ]);
  const pub = new Set((published ?? []).map((r) => r.id));
  const visibleEx = (exercises ?? []).filter((e) => !e.report_id || pub.has(e.report_id));
  const tplIds = [...new Set(visibleEx.map((e) => e.template_id).filter(Boolean) as string[])];
  const [{ data: tpls }, { data: tmedia }] = tplIds.length
    ? await Promise.all([
        supabase.from("exercise_templates").select("id, resource_id").in("id", tplIds).eq("status", "published"),
        supabase.from("exercise_template_media").select("template_id, resource_id").in("template_id", tplIds),
      ])
    : [{ data: [] as { id: string; resource_id: string | null }[] }, { data: [] as { template_id: string; resource_id: string }[] }];
  const pubTpl = new Set((tpls ?? []).map((t) => t.id));
  const assignedIds = new Set((assigned ?? []).map((a) => a.resource_id));
  const linkedIds = new Set(visibleEx.map((h) => h.resource_id).filter(Boolean) as string[]);
  for (const t of tpls ?? []) if (t.resource_id) linkedIds.add(t.resource_id);
  for (const m of tmedia ?? []) if (pubTpl.has(m.template_id)) linkedIds.add(m.resource_id);
  for (const t of troubleshoot ?? []) if (t.troubleshooting_resource_id) linkedIds.add(t.troubleshooting_resource_id);
  const list = (all ?? []).filter((r) => r.visibility === "all" || assignedIds.has(r.id) || linkedIds.has(r.id));
  return { list, linkedIds, assignedIds };
}

export async function resourceUrls(supabase: ServerSupabase, paths: (string | null)[]) {
  return signedUrls(supabase, "resources", paths);
}
