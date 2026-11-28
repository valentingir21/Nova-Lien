import { describe, expect, it } from "vitest";
import { agendaWarnings, gridPosition, timeFromRatio } from "@/lib/domain/agenda";

const at = (hm: string) => `2026-12-01T${hm}:00Z`;
describe("agenda : conflits et enchaînements", () => {
  it("deux rendez-vous qui se chevauchent", () => {
    const w = agendaWarnings([
      { id: "a", starts_at: at("09:00"), duration_min: 60, status: "confirmed", place: "Parc" },
      { id: "b", starts_at: at("09:30"), duration_min: 60, status: "to_confirm", place: "Parc" },
    ]);
    expect(w).toEqual([{ kind: "overlap", a: "a", b: "b", minutes: 30 }]);
  });
  it("moins de 30 minutes entre deux lieux différents", () => {
    const w = agendaWarnings([
      { id: "a", starts_at: at("09:00"), duration_min: 60, status: "confirmed", place: "Parc de la Colombière" },
      { id: "b", starts_at: at("10:15"), duration_min: 60, status: "confirmed", place: "Terrain clos chez Valérie" },
    ]);
    expect(w).toEqual([{ kind: "tight", a: "a", b: "b", minutes: 15 }]);
  });
  it("même lieu, ou rendez-vous annulé : pas d'alerte", () => {
    expect(
      agendaWarnings([
        { id: "a", starts_at: at("09:00"), duration_min: 60, status: "confirmed", place: "Parc" },
        { id: "b", starts_at: at("10:10"), duration_min: 60, status: "confirmed", place: "parc " },
        { id: "c", starts_at: at("10:30"), duration_min: 60, status: "cancelled", place: "Ailleurs" },
      ]),
    ).toEqual([]);
  });
  it("grille horaire 7 h à 21 h et glisser-déposer au quart d'heure", () => {
    expect(gridPosition("07:00", 60).top).toBe(0);
    expect(gridPosition("14:00", 60).top).toBe(50);
    expect(timeFromRatio(0.5)).toBe("14:00");
    expect(timeFromRatio(0.51)).toBe("14:15");
    expect(timeFromRatio(1)).toBe("20:45");
  });
});
