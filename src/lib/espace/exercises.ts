import "server-only";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";
import { addDays, parisYmd } from "@/lib/domain/dates";
import { durationLabel, frequencyLabel, todayPlan, type FreqType, type TodayPlan } from "@/lib/domain/exercises";
import { signedUrls, videoEmbed } from "@/lib/storage";
import type { ExerciseView, LogView, MediaView, MessageView, ThreadView } from "./exercise-types";

export * from "./exercise-types";

/*
 * Données de « Mes exercices ».
 * En aperçu admin, la RLS laisse tout passer : on filtre donc EXPLICITEMENT
 * (exercices des comptes rendus publiés, modèles publiés uniquement).
 */

async function visibleExerciseRows(supabase: ServerSupabase, dogId: string) {
  const [{ data: rows }, { data: published }] = await Promise.all([
    supabase
      .from("duo_exercises")
      .select("*")
      .eq("dog_id", dogId)
      .order("status")
      .order("position")
      .order("created_at"),
    supabase.from("session_reports").select("id, session_number, session_total, session_date").eq("dog_id", dogId).eq("status", "published"),
  ]);
  const reports = new Map((published ?? []).map((r) => [r.id, r]));
  return { rows: (rows ?? []).filter((x) => !x.report_id || reports.has(x.report_id)), reports };
}

/** Exercices visibles + logs + pauses + plans : la checklist du jour (rendu rapide, sans médias). */
export async function loadToday(dogId: string, supabase?: ServerSupabase) {
  const db = supabase ?? (await createClient());
  const today = parisYmd();
  const [{ rows }, { data: logs }, { data: pauses }, { data: plans }] = await Promise.all([
    visibleExerciseRows(db, dogId),
    db.from("exercise_logs").select("exercise_id, day, slot, feeling").eq("dog_id", dogId).gte("day", addDays(today, -7)),
    db.from("duo_pauses").select("start_date, end_date").eq("dog_id", dogId).gte("end_date", addDays(today, -7)),
    db.from("exercise_day_plans").select("exercise_id, weekdays").eq("dog_id", dogId),
  ]);
  const planMap = Object.fromEntries((plans ?? []).map((p) => [p.exercise_id, p.weekdays]));
  const plan: TodayPlan = todayPlan({ exercises: rows, logs: logs ?? [], today, pauses: pauses ?? [], plans: planMap });
  return { today, rows, plan, logs: logs ?? [], pauses: pauses ?? [], plans: planMap };
}

/** Tout ce qu'il faut pour la page « Mes exercices » et les fiches. */
export async function loadExercises(dogId: string, opts: { light?: boolean } = {}) {
  const light = !!opts.light;
  const supabase = await createClient();
  const today = parisYmd();
  const { rows, reports } = await visibleExerciseRows(supabase, dogId);
  const tplIds = [...new Set(rows.map((r) => r.template_id).filter(Boolean) as string[])];
  const exIds = rows.map((r) => r.id);

  const [tpls, levels, steps, tmedia, logsRes, pausesRes, plansRes, threadsRes, dogRes, settingsRes, levelMsRes] = await Promise.all([
    tplIds.length ? supabase.from("exercise_templates").select("*").in("id", tplIds).eq("status", "published") : Promise.resolve({ data: [] }),
    tplIds.length ? supabase.from("exercise_template_levels").select("*").in("template_id", tplIds).order("position") : Promise.resolve({ data: [] }),
    tplIds.length ? supabase.from("exercise_template_steps").select("*").in("template_id", tplIds).order("position") : Promise.resolve({ data: [] }),
    tplIds.length && !light
      ? supabase.from("exercise_template_media").select("template_id, position, resources(id, title, kind, storage_path, external_url, published)").in("template_id", tplIds).order("position")
      : Promise.resolve({ data: [] }),
    exIds.length
      ? supabase
          .from("exercise_logs")
          .select("id, exercise_id, day, slot, source, feeling, note, done_by, media_path, media_kind, created_at")
          .eq("dog_id", dogId)
          .gte("day", light ? addDays(today, -120) : "2000-01-01")
          .order("day", { ascending: false })
          .limit(2000)
      : Promise.resolve({ data: [] }),
    supabase.from("duo_pauses").select("id, start_date, end_date, reason, created_at").eq("dog_id", dogId).order("start_date", { ascending: false }),
    supabase.from("exercise_day_plans").select("exercise_id, weekdays").eq("dog_id", dogId),
    exIds.length && !light
      ? supabase
          .from("exercise_threads")
          .select("id, exercise_id, kind, status, decision, admin_read_at, client_read_at, created_at, exercise_messages(id, author_role, body, media_path, media_kind, created_at)")
          .eq("dog_id", dogId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase.from("dogs").select("household_members").eq("id", dogId).maybeSingle(),
    supabase.from("settings").select("response_delay_text").eq("id", 1).maybeSingle(),
    supabase.from("milestones").select("id, day, title, description, kind, exercise_id").eq("dog_id", dogId).order("day", { ascending: false }),
  ]);

  const tplMap = new Map(((tpls.data ?? []) as { id: string }[]).map((t) => [t.id, t as Record<string, unknown>]));
  type Res = { id: string; title: string; kind: string; storage_path: string | null; external_url: string | null; published: boolean };
  const mediaRows = ((tmedia.data ?? []) as unknown as { template_id: string; resources: Res | null }[]).filter((m) => m.resources?.published);
  const logs = (logsRes.data ?? []) as (Omit<LogView, "media_url"> & { media_path: string | null })[];
  type ThreadRow = Omit<ThreadView, "messages"> & { exercise_messages: (Omit<MessageView, "media_url"> & { media_path: string | null })[] };
  const threads = (threadsRes.data ?? []) as unknown as ThreadRow[];

  // URLs signées (ressources : bucket resources ; médias clients : bucket media)
  const [resUrls, mediaUrls] = light
    ? [new Map<string, string>(), new Map<string, string>()]
    : await Promise.all([
        signedUrls(supabase, "resources", mediaRows.map((m) => m.resources!.storage_path)),
        signedUrls(supabase, "media", [...logs.map((l) => l.media_path), ...threads.flatMap((t) => t.exercise_messages.map((m) => m.media_path))]),
      ]);

  // Médias par étape (photo ou courte vidéo au-dessus du texte dans le mode guidé)
  const stepRows = (steps.data ?? []) as { template_id: string; body: string; tip: string | null; media_resource_id: string | null }[];
  const stepResIds = [...new Set(stepRows.map((x) => x.media_resource_id).filter(Boolean) as string[])];
  const { data: stepRes } = stepResIds.length ? await supabase.from("resources").select("id, title, kind, storage_path, external_url").in("id", stepResIds).eq("published", true) : { data: [] };
  const stepUrls = await signedUrls(supabase, "resources", (stepRes ?? []).map((r) => r.storage_path));
  const stepMedia = new Map(
    (stepRes ?? []).map((r) => [
      r.id,
      { id: r.id, kind: r.kind as MediaView["kind"], url: r.storage_path ? stepUrls.get(r.storage_path) ?? null : r.external_url, embed: r.kind === "link" ? videoEmbed(r.external_url) : null, title: r.title },
    ]),
  );

  const resourceIds = [...new Set(rows.map((r) => r.resource_id).filter(Boolean) as string[])];
  const { data: linked } = resourceIds.length ? await supabase.from("resources").select("id, title").in("id", resourceIds).eq("published", true) : { data: [] };
  const linkedMap = new Map((linked ?? []).map((r) => [r.id, r]));

  const exercises: ExerciseView[] = rows.map((r) => {
    const t = r.template_id ? tplMap.get(r.template_id) : undefined;
    const rep = r.report_id ? reports.get(r.report_id) : undefined;
    const str = (k: string) => ((t?.[k] as string | null | undefined) ?? null) || null;
    return {
      id: r.id,
      title: r.title,
      instructions: r.instructions,
      category: r.category ?? str("category"),
      type: r.frequency_type as FreqType,
      target: r.frequency_target,
      frequency: r.frequency_type === "daily" && r.frequency_label && !r.template_id ? r.frequency_label : frequencyLabel(r.frequency_type, r.frequency_target),
      duration: durationLabel(r.duration_minutes, r.duration_label),
      durationMinutes: r.duration_minutes,
      status: r.status as ExerciseView["status"],
      start_date: r.start_date,
      end_date: r.end_date,
      closed_at: r.closed_at,
      currentLevel: r.current_level,
      levelLabel: r.level_label,
      levels: t
        ? ((levels.data ?? []) as { template_id: string; position: number; name: string; context: string | null; advance_criteria: string | null; back_criteria: string | null }[])
            .filter((l) => l.template_id === r.template_id)
            .map((l) => ({ position: l.position, name: l.name, context: l.context, advance: l.advance_criteria, back: l.back_criteria }))
        : [],
      template: t
        ? {
            objective: str("objective"),
            why: str("why"),
            setup: str("setup"),
            success: str("success_criteria"),
            mistakes: str("common_mistakes"),
            stress: str("stress_signals"),
            stopIf: str("stop_if"),
            easier: str("easier_variant"),
            harder: str("harder_variant"),
            equipment: (t.equipment as string[] | null) ?? [],
            steps: stepRows
              .filter((x) => x.template_id === r.template_id && x.body.trim())
              .map((x) => ({ body: x.body, tip: x.tip, media: x.media_resource_id ? stepMedia.get(x.media_resource_id) ?? null : null })),
          }
        : null,
      media: t
        ? mediaRows
            .filter((m) => m.template_id === r.template_id)
            .map((m) => {
              const res = m.resources!;
              return {
                id: res.id,
                kind: res.kind as MediaView["kind"],
                url: res.storage_path ? resUrls.get(res.storage_path) ?? null : res.external_url,
                embed: res.kind === "link" ? videoEmbed(res.external_url) : null,
                title: res.title,
              };
            })
        : [],
      resource: r.resource_id ? linkedMap.get(r.resource_id) ?? null : null,
      report: rep ? { id: rep.id, number: rep.session_number, total: rep.session_total, date: rep.session_date } : null,
    };
  });

  const visibleIds = new Set(exIds);
  return {
    today,
    exercises,
    logs: logs
      .filter((l) => visibleIds.has(l.exercise_id))
      .map(({ media_path, ...l }) => ({ ...l, media_url: media_path ? mediaUrls.get(media_path) ?? null : null })) as LogView[],
    pauses: pausesRes.data ?? [],
    plans: Object.fromEntries((plansRes.data ?? []).map((p) => [p.exercise_id, p.weekdays])) as Record<string, number[]>,
    threads: threads
      .filter((t) => visibleIds.has(t.exercise_id))
      .map(({ exercise_messages, ...t }) => ({
        ...t,
        messages: [...exercise_messages]
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(({ media_path, ...m }) => ({ ...m, media_url: media_path ? mediaUrls.get(media_path) ?? null : null })),
      })) as ThreadView[],
    household: (dogRes.data?.household_members ?? []) as string[],
    responseDelay: settingsRes.data?.response_delay_text ?? "Amandine vous répond généralement sous 48 h.",
    milestones: levelMsRes.data ?? [],
  };
}

export type ExercisesData = Awaited<ReturnType<typeof loadExercises>>;

/** Fiche « Pourquoi ça ne fonctionne pas ? » (dernière publiée), pour « Ça bloque ». */
export async function troubleshootingResource(supabase: ServerSupabase) {
  const { data } = await supabase.from("resources").select("id, title, description").eq("is_troubleshooting", true).eq("published", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
  return data;
}
