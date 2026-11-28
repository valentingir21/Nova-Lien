import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { labelsOf, WORKED_THEMES } from "@/lib/schemas/options";
import { parisYmd } from "@/lib/domain/dates";

export type TimelineItem = { key: string; day: string; kind: "session" | "win" | "auto" | "start" | "level"; title: string; text?: string | null; href?: string };

/** Frise de progression : séances publiées, objectifs travaillés et petites victoires. */
export async function loadTimeline(supabase: ServerSupabase, dogId: string, opts: { reportHref?: (id: string) => string } = {}) {
  const [{ data: reports }, { data: milestones }, { data: pkg }] = await Promise.all([
    supabase
      .from("session_reports")
      .select("id, session_number, session_date, goal, worked_themes")
      .eq("dog_id", dogId)
      .eq("status", "published")
      .order("session_date"),
    supabase.from("milestones").select("id, day, title, description, kind").eq("dog_id", dogId).order("day"),
    supabase.from("packages").select("purchase_date, title").eq("dog_id", dogId).order("purchase_date").limit(1).maybeSingle(),
  ]);
  const items: TimelineItem[] = [];
  if (pkg) items.push({ key: "start", day: pkg.purchase_date, kind: "start", title: "Le début de l'aventure", text: pkg.title });
  for (const r of reports ?? []) {
    const themes = labelsOf(WORKED_THEMES, r.worked_themes);
    items.push({
      key: r.id,
      day: parisYmd(r.session_date),
      kind: "session",
      title: r.session_number ? `Séance ${r.session_number}` : "Séance",
      text: [r.goal, themes.length ? `Travaillé : ${themes.join(", ").toLowerCase()}` : null].filter(Boolean).join("\n"),
      href: opts.reportHref?.(r.id),
    });
  }
  for (const m of milestones ?? []) items.push({ key: m.id, day: m.day, kind: m.kind === "auto" ? "auto" : m.kind === "level" ? "level" : "win", title: m.title, text: m.description });
  return items.sort((a, b) => a.day.localeCompare(b.day) || (a.kind === "session" ? -1 : 1));
}
