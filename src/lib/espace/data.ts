import "server-only";
import { cache } from "react";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";
import { addDays, parisYmd } from "@/lib/domain/dates";
import { computeStreak, packageProgress, type ApptLite } from "@/lib/domain/progress";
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

/** Devoirs visibles (comptes rendus publiés) avec leurs coches. */
export async function homeworkWithChecks(supabase: ServerSupabase, dogId: string, opts: { onlyCurrent?: boolean } = {}) {
  const reports = await publishedReports(supabase, dogId);
  const ids = reports.map((r) => r.id);
  if (ids.length === 0) return { items: [], checks: [] as { homework_id: string; day: string }[], reports };
  const today = parisYmd();
  let q = supabase
    .from("homework")
    .select("id, report_id, title, description, level, frequency, duration, start_date, end_date, resource_id, position, resources(id, title, kind)")
    .in("report_id", ids)
    .order("start_date", { ascending: false })
    .order("position");
  if (opts.onlyCurrent) q = q.or(`end_date.is.null,end_date.gte.${today}`).lte("start_date", today);
  const { data: items } = await q;
  const hwIds = (items ?? []).map((h) => h.id);
  const { data: checks } = hwIds.length
    ? await supabase.from("homework_checks").select("homework_id, day").in("homework_id", hwIds)
    : { data: [] };
  return { items: items ?? [], checks: checks ?? [], reports };
}

export async function loadHome(dogId: string) {
  const supabase = await createClient();
  const today = parisYmd();
  const nowIso = new Date().toISOString();

  const [apptsRes, pkgsRes, milestonesRes, allChecksRes, hw] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, package_id, starts_at, status, type, place_label, place_address, gps_url")
      .eq("dog_id", dogId)
      .order("starts_at"),
    supabase.from("packages").select("id, title, sessions_count, purchase_date").eq("dog_id", dogId).order("purchase_date", { ascending: false }),
    supabase.from("milestones").select("id, day, title, description, kind").eq("dog_id", dogId).order("day", { ascending: false }).limit(3),
    supabase.from("homework_checks").select("day").eq("dog_id", dogId).gte("day", addDays(today, -120)),
    homeworkWithChecks(supabase, dogId, { onlyCurrent: true }),
  ]);

  const appts = (apptsRes.data ?? []) as (ApptLite & { type: string; place_label: string | null; place_address: string | null; gps_url: string | null })[];
  const next = appts.find((a) => a.starts_at >= nowIso && (a.status === "to_confirm" || a.status === "confirmed")) ?? null;
  const packages = pkgsRes.data ?? [];
  const current = packages[0] ?? null;
  const progress = current ? packageProgress(current, appts) : null;
  const lastReport = hw.reports[0] ?? null;

  let feedbackPending = false;
  if (lastReport) {
    const { data: fb } = await supabase.from("client_feedback").select("submitted_at").eq("report_id", lastReport.id).maybeSingle();
    feedbackPending = !fb?.submitted_at;
  }

  const practiced = new Set((allChecksRes.data ?? []).map((c) => c.day));
  const streak = computeStreak(practiced, today);

  return {
    today,
    next,
    nextLabel: next && current ? sessionNumberLabel(next, appts, packages) : null,
    lastReport,
    current,
    progress,
    homework: hw.items,
    checks: hw.checks,
    streak,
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
  const [{ data: all }, { data: assigned }, hw, { data: troubleshoot }] = await Promise.all([
    supabase.from("resources").select("id, title, description, category, kind, storage_path, external_url, visibility, is_troubleshooting, created_at").eq("published", true).order("created_at", { ascending: false }),
    supabase.from("resource_assignments").select("resource_id").eq("dog_id", dogId),
    homeworkWithChecks(supabase, dogId),
    supabase.from("session_reports").select("troubleshooting_resource_id").eq("dog_id", dogId).eq("status", "published"),
  ]);
  const assignedIds = new Set((assigned ?? []).map((a) => a.resource_id));
  const linkedIds = new Set(hw.items.map((h) => h.resource_id).filter(Boolean) as string[]);
  for (const t of troubleshoot ?? []) if (t.troubleshooting_resource_id) linkedIds.add(t.troubleshooting_resource_id);
  const list = (all ?? []).filter((r) => r.visibility === "all" || assignedIds.has(r.id) || linkedIds.has(r.id));
  return { list, linkedIds, assignedIds };
}

export async function resourceUrls(supabase: ServerSupabase, paths: (string | null)[]) {
  return signedUrls(supabase, "resources", paths);
}
