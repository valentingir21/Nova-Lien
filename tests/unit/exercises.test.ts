import { describe, expect, it } from "vitest";
import {
  encouragementFor,
  ENCOURAGEMENTS,
  exerciseMilestones,
  frequencyLabel,
  heatmap,
  isoWeekday,
  pausedDaysBetween,
  remainingToday,
  streakLine,
  summaryWeekStart,
  todayPlan,
  weekLegend,
  weekSummary,
  type ExLite,
} from "@/lib/domain/exercises";
import { computeStreak } from "@/lib/domain/progress";
import { acknowledge, applyToLogs, enqueue, enqueueAfterInflight, overlay, type Op } from "@/lib/offline/ops";

const TODAY = "2026-11-25"; // mercredi
const ex = (id: string, type: string, target: number, extra: Partial<ExLite> = {}): ExLite => ({ id, frequency_type: type, frequency_target: target, status: "active", start_date: "2026-11-01", ...extra });

describe("checklist du jour selon le type de fréquence", () => {
  it("X fois par jour : un emplacement par répétition (« 1 sur 2 »)", () => {
    const plan = todayPlan({ exercises: [ex("a", "daily", 2)], logs: [{ exercise_id: "a", day: TODAY, slot: 1 }], today: TODAY });
    expect(plan.items[0].slots.map((s) => s.label)).toEqual(["1 sur 2", "2 sur 2"]);
    expect(plan.items[0].slots.map((s) => s.done)).toEqual([true, false]);
    expect(plan.total).toBe(2);
    expect(plan.done).toBe(1);
    expect(plan.allDone).toBe(false);
  });

  it("à chaque balade : libellé « Fait lors de la balade »", () => {
    const plan = todayPlan({ exercises: [ex("w", "walk", 1)], logs: [], today: TODAY });
    expect(plan.items[0].slots[0].label).toBe("Fait lors de la balade");
    expect(plan.items[0].type).toBe("walk");
  });

  it("X fois par semaine : compté seulement les jours choisis, objectif de la semaine", () => {
    const logs = [{ exercise_id: "s", day: "2026-11-23", slot: 1 }]; // lundi
    const planned = todayPlan({ exercises: [ex("s", "weekly", 3)], logs, today: TODAY, plans: { s: [1, 3, 5] } });
    expect(planned.items[0].counted).toBe(true);
    expect(planned.items[0].week).toEqual({ done: 1, target: 3, planned: true });
    const notPlanned = todayPlan({ exercises: [ex("s", "weekly", 3)], logs, today: TODAY, plans: { s: [1, 5] } });
    expect(notPlanned.items[0].counted).toBe(false);
    expect(notPlanned.total).toBe(0);
  });

  it("X fois par semaine : plus proposé une fois l'objectif atteint (sauf s'il est fait aujourd'hui)", () => {
    const logs = ["2026-11-23", "2026-11-24"].map((day) => ({ exercise_id: "s", day, slot: 1 }));
    expect(todayPlan({ exercises: [ex("s", "weekly", 2)], logs, today: TODAY }).items).toHaveLength(0);
    const withToday = [...logs, { exercise_id: "s", day: TODAY, slot: 1 }];
    expect(todayPlan({ exercises: [ex("s", "weekly", 2)], logs: withToday, today: TODAY }).items).toHaveLength(1);
  });

  it("en situation : jamais dans la checklist, compteur à part", () => {
    const logs = [
      { exercise_id: "x", day: TODAY, slot: 1 },
      { exercise_id: "x", day: TODAY, slot: 2 },
      { exercise_id: "x", day: "2026-11-10", slot: 1 },
    ];
    const plan = todayPlan({ exercises: [ex("x", "situation", 1)], logs, today: TODAY });
    expect(plan.items).toHaveLength(0);
    expect(plan.situations[0]).toEqual({ exerciseId: "x", total: 3, thisWeek: 2, today: 2 });
    expect(plan.total).toBe(0);
  });

  it("à faire d'abord, puis fait ; exercices en pause, terminés ou futurs exclus", () => {
    const plan = todayPlan({
      exercises: [ex("done", "daily", 1), ex("todo", "daily", 1), ex("p", "daily", 1, { status: "paused" }), ex("f", "daily", 1, { start_date: "2026-12-01" }), ex("d", "daily", 1, { status: "done" })],
      logs: [{ exercise_id: "done", day: TODAY, slot: 1 }],
      today: TODAY,
    });
    expect(plan.items.map((i) => i.exerciseId)).toEqual(["todo", "done"]);
  });

  it("tout est fait : allDone ; jour en pause : rien à rappeler", () => {
    const plan = todayPlan({ exercises: [ex("a", "daily", 1)], logs: [{ exercise_id: "a", day: TODAY, slot: 1 }], today: TODAY });
    expect(plan.allDone).toBe(true);
    expect(remainingToday(plan)).toBe(0);
    const paused = todayPlan({ exercises: [ex("a", "daily", 1)], logs: [], today: TODAY, pauses: [{ start_date: TODAY, end_date: TODAY }] });
    expect(paused.paused).toBe(true);
    expect(remainingToday(paused)).toBe(0);
  });

  it("libellés de fréquence", () => {
    expect(frequencyLabel("daily", 2)).toBe("2 fois par jour");
    expect(frequencyLabel("weekly", 3)).toBe("3 fois par semaine");
    expect(frequencyLabel("walk", 1)).toBe("À chaque balade");
    expect(frequencyLabel("situation", 1)).toBe("Quand la situation se présente");
    expect(isoWeekday("2026-11-29")).toBe(7);
  });
});

describe("séries avec pauses", () => {
  it("une pause n'interrompt pas la série et ne la rallonge pas", () => {
    const days = ["2026-11-20", "2026-11-21", "2026-11-24", "2026-11-25"];
    const paused = ["2026-11-22", "2026-11-23"];
    expect(computeStreak(days, TODAY).current).toBe(2);
    const s = computeStreak(days, TODAY, paused);
    expect(s.current).toBe(4);
    expect(s.best).toBe(4);
  });

  it("aujourd'hui pas encore fait : la série court jusqu'à hier", () => {
    expect(computeStreak(["2026-11-23", "2026-11-24"], TODAY).current).toBe(2);
  });

  it("série arrêtée : message bienveillant, jamais négatif", () => {
    expect(streakLine(0, "Nala", 2)).toBe("On reprend quand vous voulez.");
    expect(streakLine(5, "Nala", 5)).toBe("5 jours d'affilée avec Nala");
  });

  it("légende de la semaine : jours pratiqués sur jours écoulés, pauses déduites", () => {
    const s = computeStreak(["2026-11-23", "2026-11-25"], TODAY, ["2026-11-24"]);
    expect(weekLegend(s.week)).toBe("2 jours sur 2 cette semaine");
  });

  it("jours de pause entre deux dates", () => {
    expect(pausedDaysBetween([{ start_date: "2026-11-20", end_date: "2026-11-22" }], "2026-11-21", "2026-11-30")).toEqual(["2026-11-21", "2026-11-22"]);
  });
});

describe("jalons automatiques", () => {
  const titles = { r: "Rappel", s: "Sonnette" };
  it("premier exercice coché et première semaine complète (pause neutre)", () => {
    const logs = ["01", "02", "03", "06", "07", "08", "09"].map((d) => ({ exercise_id: "r", day: `2026-11-${d}`, slot: 1 }));
    const noPause = exerciseMilestones({ logs, titles });
    expect(noPause.find((m) => m.key === "first_check")?.day).toBe("2026-11-01");
    expect(noPause.find((m) => m.key === "first_week")).toBeUndefined();
    const withPause = exerciseMilestones({ logs, titles, pauses: [{ start_date: "2026-11-04", end_date: "2026-11-05" }] });
    expect(withPause.find((m) => m.key === "first_week")?.day).toBe("2026-11-09");
  });

  it("10 jours pratiqués sur un même exercice", () => {
    const logs = Array.from({ length: 10 }, (_, i) => ({ exercise_id: "r", day: `2026-11-${String(i + 10).padStart(2, "0")}`, slot: 1 }));
    const m = exerciseMilestones({ logs, titles });
    expect(m.find((x) => x.key === "ten_days:r")).toMatchObject({ day: "2026-11-19", exerciseId: "r", title: "10 jours d'entraînement : Rappel" });
    expect(exerciseMilestones({ logs: logs.slice(0, 9), titles }).find((x) => x.key === "ten_days:r")).toBeUndefined();
  });

  it("premier « Facile » après des « Difficile », et pas avant", () => {
    const logs = [
      { exercise_id: "s", day: "2026-11-01", slot: 1, feeling: "easy" },
      { exercise_id: "s", day: "2026-11-02", slot: 1, feeling: "hard" },
      { exercise_id: "s", day: "2026-11-03", slot: 1, feeling: "mixed" },
      { exercise_id: "s", day: "2026-11-04", slot: 1, feeling: "easy" },
    ];
    expect(exerciseMilestones({ logs, titles }).find((m) => m.key === "easy_after_hard:s")?.day).toBe("2026-11-04");
  });
});

describe("bilan, frise et encouragements", () => {
  it("bilan de la semaine : moments, exercices, nouveaux niveaux", () => {
    const logs = [
      { exercise_id: "a", day: "2026-11-23", slot: 1 },
      { exercise_id: "a", day: "2026-11-23", slot: 2 },
      { exercise_id: "b", day: "2026-11-24", slot: 1 },
      { exercise_id: "b", day: "2026-11-15", slot: 1 },
    ];
    expect(weekSummary(logs, ["2026-11-25", "2026-11-10"], "2026-11-23")).toEqual({ moments: 3, exercises: 2, newLevels: 1, days: 2 });
  });
  it("le bilan s'affiche le dimanche (semaine en cours) et le lundi (semaine passée)", () => {
    expect(summaryWeekStart("2026-11-29")).toBe("2026-11-23");
    expect(summaryWeekStart("2026-11-30")).toBe("2026-11-23");
    expect(summaryWeekStart(TODAY)).toBeNull();
  });
  it("heatmap : semaines complètes, lundi en tête, pauses marquées", () => {
    const h = heatmap([{ exercise_id: "a", day: TODAY, slot: 1 }], TODAY, 6, [{ start_date: "2026-11-24", end_date: "2026-11-24" }]);
    expect(h).toHaveLength(6);
    expect(h[5][0].ymd).toBe("2026-11-23");
    expect(h[5][2]).toMatchObject({ ymd: TODAY, count: 1 });
    expect(h[5][1].paused).toBe(true);
    expect(h[5][3].future).toBe(true);
  });
  it("phrase d'encouragement différente d'un jour à l'autre, sans tiret cadratin", () => {
    expect(encouragementFor("2026-11-25", "Nala")).not.toBe(encouragementFor("2026-11-26", "Nala"));
    for (const p of ENCOURAGEMENTS) expect(p).not.toMatch(/[—–]/);
  });
});

describe("file d'attente hors ligne : idempotence", () => {
  const base = { exerciseId: "e", dogId: "d", day: TODAY, at: 0 };
  const log = (op: string, slot: number | null, extra = {}): Op => ({ kind: "log", op, slot, source: "check", ...base, ...extra });
  const unlog = (op: string, slot: number | null, extra = {}): Op => ({ kind: "unlog", op, slot, ...base, ...extra });

  it("une même action rejouée n'est ajoutée qu'une fois", () => {
    const q = enqueue(enqueue([], log("1", 1)), log("1", 1));
    expect(q).toHaveLength(1);
  });
  it("cocher puis décocher hors ligne : les deux s'annulent", () => {
    expect(enqueue(enqueue([], log("1", 1)), unlog("2", 1))).toEqual([]);
  });
  it("deux coches du même créneau : fusionnées, le ressenti est conservé", () => {
    const q = enqueue(enqueue([], log("1", 1)), log("2", 1, { feeling: "easy", source: "guided" }));
    expect(q).toHaveLength(1);
    expect(q[0]).toMatchObject({ op: "1", feeling: "easy", source: "guided" });
  });
  it("le ressenti ajouté après coup complète la coche encore en attente", () => {
    const q = enqueue(enqueue([], log("1", null, { source: "situation" })), { kind: "patch", op: "2", targetOp: "1", slot: null, feeling: "hard", ...base });
    expect(q).toHaveLength(1);
    expect(q[0]).toMatchObject({ op: "1", feeling: "hard" });
  });
  it("une coche en cours d'envoi n'est jamais modifiée : le ressenti part ensuite", () => {
    const q = enqueueAfterInflight([log("1", null)], 1, { kind: "patch", op: "2", targetOp: "1", slot: null, feeling: "easy", ...base });
    expect(q).toHaveLength(2);
    expect(q[0]).not.toHaveProperty("feeling", "easy");
    expect(q[1]).toMatchObject({ kind: "patch", feeling: "easy" });
  });
  it("décoche d'un créneau déjà synchronisé : conservée pour le serveur", () => {
    expect(enqueue([], unlog("2", 1))).toHaveLength(1);
  });
  it("affichage optimiste et confirmation", () => {
    const q = [log("1", 2), unlog("2", 1)];
    expect([...overlay([`e|${TODAY}|1`], q)]).toEqual([`e|${TODAY}|2`]);
    expect(acknowledge(q, ["1"])).toEqual([q[1]]);
    const eff = applyToLogs([{ exercise_id: "e", day: TODAY, slot: 1 }], [log("3", null), log("4", 1)]);
    expect(eff).toHaveLength(2);
  });
});
