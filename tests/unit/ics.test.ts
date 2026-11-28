import { describe, expect, it } from "vitest";
import { buildIcs, googleCalendarUrl } from "@/lib/domain/ics";

const ev = { uid: "abc", start: new Date("2026-12-02T09:00:00Z"), durationMin: 60, title: "Séance avec Nala", location: "Parc, Dijon", description: "Prévoir friandises; longe" };

describe("agenda", () => {
  it("produit un .ics valide", () => {
    const ics = buildIcs(ev);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("DTSTART:20261202T090000Z");
    expect(ics).toContain("DTEND:20261202T100000Z");
    expect(ics).toContain("LOCATION:Parc\\, Dijon");
    expect(ics).toContain("Prévoir friandises\\; longe");
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  });
  it("produit un lien Google Agenda", () => {
    const u = new URL(googleCalendarUrl(ev));
    expect(u.searchParams.get("dates")).toBe("20261202T090000Z/20261202T100000Z");
    expect(u.searchParams.get("text")).toBe("Séance avec Nala");
  });
});
