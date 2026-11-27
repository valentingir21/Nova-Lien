import { describe, expect, it } from "vitest";
import {
  autoMilestones,
  computeStreak,
  formatEuros,
  numberSessions,
  packageProgress,
  sessionLabel,
  streakMessage,
} from "@/lib/domain/progress";
import { addDays, diffDays, parisToUtc, parisYmd, startOfWeek } from "@/lib/domain/dates";

const appts = [
  { id: "a", package_id: "p", starts_at: "2026-11-14T09:00:00Z", status: "done" },
  { id: "b", package_id: "p", starts_at: "2026-11-21T09:00:00Z", status: "done" },
  { id: "x", package_id: "p", starts_at: "2026-11-24T09:00:00Z", status: "cancelled" },
  { id: "c", package_id: "p", starts_at: "2026-12-02T09:00:00Z", status: "to_confirm" },
  { id: "bilan", package_id: null, starts_at: "2026-11-07T09:00:00Z", status: "done" },
];
const pkgs = [{ id: "p", title: "Accompagnement", sessions_count: 5 }];

describe("numéros de séance", () => {
  it("numérote dans l'ordre, sans compter les annulations ni le bilan hors forfait", () => {
    const m = numberSessions(appts, "p");
    expect(m.get("a")).toBe(1);
    expect(m.get("b")).toBe(2);
    expect(m.get("c")).toBe(3);
    expect(m.has("x")).toBe(false);
    expect(m.has("bilan")).toBe(false);
  });
  it("produit le libellé x/y", () => {
    expect(sessionLabel(appts[1], appts, pkgs)).toBe("2/5");
    expect(sessionLabel(appts[4], appts, pkgs)).toBeNull();
  });
  it("ordre indépendant de l'ordre d'entrée", () => {
    const m = numberSessions([...appts].reverse(), "p");
    expect(m.get("a")).toBe(1);
  });
});

describe("progression du forfait", () => {
  it("compte réalisées, planifiées, restantes", () => {
    expect(packageProgress(pkgs[0], appts)).toEqual({ total: 5, done: 2, planned: 1, remaining: 3, ratio: 0.4 });
  });
  it("ne dépasse jamais 100 %", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ id: String(i), package_id: "p", starts_at: `2026-01-0${i + 1}`, status: "done" }));
    const p = packageProgress({ id: "p", sessions_count: 5 }, many);
    expect(p.done).toBe(5);
    expect(p.remaining).toBe(0);
    expect(p.ratio).toBe(1);
  });
});

describe("séries de jours", () => {
  const today = "2026-11-27"; // vendredi
  it("compte jusqu'à aujourd'hui", () => {
    expect(computeStreak(["2026-11-25", "2026-11-26", "2026-11-27"], today).current).toBe(3);
  });
  it("ne casse pas la série si aujourd'hui n'est pas encore coché", () => {
    expect(computeStreak(["2026-11-25", "2026-11-26"], today).current).toBe(2);
  });
  it("revient à zéro après un jour sans entraînement, sans perdre le record", () => {
    const s = computeStreak(["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-25"], today);
    expect(s.current).toBe(0);
    expect(s.best).toBe(3);
  });
  it("donne la semaine du lundi au dimanche", () => {
    const s = computeStreak(["2026-11-23", "2026-11-27"], today);
    expect(s.week[0].ymd).toBe("2026-11-23");
    expect(s.week[6].ymd).toBe("2026-11-29");
    expect(s.week[4].isToday).toBe(true);
    expect(s.week[5].isFuture).toBe(true);
    expect(s.practicedThisWeek).toBe(2);
  });
  it("message bienveillant, sans tiret cadratin", () => {
    const s = computeStreak([], today);
    const msg = streakMessage(s, "Nala");
    expect(msg).toContain("Nala");
    expect(msg).not.toMatch(/[—–]/);
    expect(streakMessage(computeStreak(["2026-11-26", "2026-11-27"], today), "Nala")).toBe("2 jours d'affilée avec Nala 🐾");
  });
});

describe("jalons automatiques", () => {
  it("détecte premier exercice, première semaine et mi-parcours", () => {
    const days = Array.from({ length: 7 }, (_, i) => addDays("2026-11-10", i));
    const ms = autoMilestones({ practicedDays: days, packages: pkgs, appts: [...appts, { id: "d", package_id: "p", starts_at: "2026-11-25", status: "done" }], today: "2026-11-27" });
    const keys = ms.map((m) => m.key);
    expect(keys).toContain("first_check");
    expect(keys).toContain("first_week");
    expect(keys).toContain("halfway:p");
  });
  it("pas de mi-parcours à 2/5", () => {
    const ms = autoMilestones({ practicedDays: [], packages: pkgs, appts, today: "2026-11-27" });
    expect(ms.map((m) => m.key)).not.toContain("halfway:p");
  });
});

describe("dates Europe/Paris", () => {
  it("convertit une heure murale d'hiver (UTC+1)", () => {
    expect(parisToUtc("2026-12-12", "10:00").toISOString()).toBe("2026-12-12T09:00:00.000Z");
  });
  it("convertit une heure murale d'été (UTC+2)", () => {
    expect(parisToUtc("2026-07-01", "10:00").toISOString()).toBe("2026-07-01T08:00:00.000Z");
  });
  it("donne la date parisienne juste après minuit", () => {
    expect(parisYmd(new Date("2026-11-26T23:30:00Z"))).toBe("2026-11-27");
  });
  it("calcule lundi et écarts", () => {
    expect(startOfWeek("2026-11-29")).toBe("2026-11-23");
    expect(diffDays("2026-11-27", "2026-12-02")).toBe(5);
  });
});

describe("montants", () => {
  it("formate en euros", () => {
    expect(formatEuros(23800).replace(/\s/g, " ")).toBe("238 €");
    expect(formatEuros(23750).replace(/\s/g, " ")).toBe("237,50 €");
  });
});
