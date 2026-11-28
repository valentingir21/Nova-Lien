import { describe, expect, it } from "vitest";
import { evolutionSentence, loadEvolution } from "@/lib/domain/mentalLoad";

const now = new Date("2026-11-28T12:00:00Z");
const problems = [
  { id: "p1", problem: "Réactivité envers les chiens", mental_load: 8 },
  { id: "p2", problem: "Tire en laisse", mental_load: 6 },
];

describe("évolution de la charge mentale", () => {
  it("dernière réévaluation et écart depuis le bilan", () => {
    const e = loadEvolution(problems, [
      { problem_id: "p1", value: 7, created_at: "2026-11-10T10:00:00Z" },
      { problem_id: "p1", value: 5, created_at: "2026-11-20T10:00:00Z" },
    ], now);
    expect(e[0]).toMatchObject({ bilan: 8, latest: 5, delta: -3, canCheckin: true });
    expect(evolutionSentence(e[0])).toBe("Réactivité envers les chiens : 8 au bilan, 5 aujourd'hui");
    expect(e[1]).toMatchObject({ latest: null, delta: null, canCheckin: true });
    expect(evolutionSentence(e[1])).toBe("Tire en laisse : 6 au bilan");
  });
  it("au plus une réévaluation par semaine", () => {
    const e = loadEvolution(problems, [{ problem_id: "p2", value: 4, created_at: "2026-11-26T09:00:00Z" }], now);
    expect(e[1].canCheckin).toBe(false);
    expect(e[1].nextCheckinAt).toBe("2026-12-02T09:00:00.000Z");
  });
});
