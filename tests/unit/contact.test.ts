import { describe, expect, it } from "vitest";
import { MIN_FILL_MS, rateLimited, spamVerdict } from "@/lib/contact/antispam";
import { CONFIRMATION_SUBJECT, confirmationEmail, requestEmail, type ContactRequest } from "@/lib/contact/emails";
import { formatDateFr, formatSlot, formatTimeRange } from "@/lib/contact/format";

describe("anti-spam du formulaire de contact", () => {
  const now = 1_800_000_000_000;
  it("laisse passer un humain", () => {
    expect(spamVerdict({ honeypot: "", startedAt: now - 60_000, now })).toBe("ok");
  });
  it("écarte le champ piège rempli, l'envoi trop rapide et l'absence de minuteur", () => {
    expect(spamVerdict({ honeypot: "https://spam.example", startedAt: now - 60_000, now })).toBe("honeypot");
    expect(spamVerdict({ honeypot: "", startedAt: now - (MIN_FILL_MS - 1), now })).toBe("too_fast");
    expect(spamVerdict({ honeypot: "", startedAt: undefined, now })).toBe("no_timer");
    expect(spamVerdict({ honeypot: "", startedAt: "123", now })).toBe("no_timer");
  });
  it("limite à 5 demandes par IP sur 10 minutes", () => {
    const store = new Map<string, number[]>();
    for (let i = 0; i < 5; i++) expect(rateLimited("1.2.3.4", now + i, store)).toBe(false);
    expect(rateLimited("1.2.3.4", now + 10, store)).toBe(true);
    expect(rateLimited("5.6.7.8", now + 10, store)).toBe(false);
    expect(rateLimited("1.2.3.4", now + 11 * 60_000, store)).toBe(false);
  });
});

describe("e-mails du formulaire de contact", () => {
  const r: ContactRequest = {
    fullName: "Zoé <script>alert(1)</script>",
    phone: "06 00 00 00 00",
    email: "zoe@example.com",
    address: "Dijon",
    dogName: "Biscotte & Cie",
    dogBreed: "Beagle",
    dogAge: "2 ans",
    dogSex: "female",
    dogNeutered: true,
    servicesInterest: ["reeducation"],
    description: "Biscotte aboie beaucoup quand elle reste seule.\nDeuxième ligne.",
    availability: [
      { date: "2026-12-22", timeOfDay: "morning", timeRange: "9h-11h" },
      { date: "2026-12-23", timeOfDay: "afternoon" },
      { date: "2027-01-02", timeOfDay: "evening", timeRange: "" },
      { date: "Jour 4", timeOfDay: "morning" },
      { date: "2027-02-28", timeOfDay: "afternoon", timeRange: "14h – 16h" },
    ],
  };
  it("échappe toutes les saisies du visiteur", () => {
    for (const m of [requestEmail(r), confirmationEmail(r)]) {
      expect(m.html).not.toContain("<script>");
      expect(m.html).toContain("&lt;script&gt;");
    }
    expect(requestEmail(r).html).toContain("Biscotte &amp; Cie");
  });
  it("n'affiche aucune adresse @novalien.fr", () => {
    for (const m of [requestEmail(r), confirmationEmail(r)]) {
      expect(m.html).not.toMatch(/[\w.+-]+@novalien\.fr/);
      expect(m.text).not.toMatch(/[\w.+-]+@novalien\.fr/);
    }
  });
  it("contient la demande complète pour Amandine", () => {
    const m = requestEmail(r);
    for (const s of ["zoe@example.com", "Beagle", "Rééducation comportementale", "Mardi 22/12/2026, matin, 9h à 11h", "Mercredi 23/12/2026, après-midi", "Deuxième ligne."]) expect(m.text).toContain(s);
  });
});

describe("créneaux de disponibilité", () => {
  it("date au format jour/mois/année, jour de la semaine exact, sans décalage de fuseau", () => {
    expect(formatDateFr("2026-12-22")).toBe("Mardi 22/12/2026");
    expect(formatDateFr("2027-01-01")).toBe("Vendredi 01/01/2027");
    expect(formatDateFr("2028-02-29")).toBe("Mardi 29/02/2028");
    expect(formatDateFr("Jour 4")).toBe("Jour 4");
  });
  it("horaire mis en forme, vide ignoré", () => {
    expect(formatTimeRange("9h-11h")).toBe("9h à 11h");
    expect(formatTimeRange("14h – 16h")).toBe("14h à 16h");
    expect(formatTimeRange("9:00 à 11:00")).toBe("9:00 à 11:00");
    expect(formatTimeRange("")).toBe("");
    expect(formatTimeRange(undefined)).toBe("");
  });
  it("une ligne par créneau, sans « undefined » ni virgule en trop", () => {
    expect(formatSlot({ date: "2026-12-22", timeOfDay: "morning", timeRange: "9h-11h" })).toBe("Mardi 22/12/2026, matin, 9h à 11h");
    expect(formatSlot({ date: "2026-12-23", timeOfDay: "afternoon" })).toBe("Mercredi 23/12/2026, après-midi");
    expect(formatSlot({ date: "2026-12-23", timeOfDay: "evening", timeRange: "  " })).toBe("Mercredi 23/12/2026, soir");
  });
});

describe("confirmation au visiteur", () => {
  const m = confirmationEmail({
    fullName: "Zoé", phone: "06 12 34 56 78", email: "z@example.com", address: "Dijon", dogName: "Biscotte", dogBreed: "Beagle", dogAge: "2 ans",
    dogSex: "female", dogNeutered: false, servicesInterest: ["chiot"], description: "x".repeat(40),
    availability: [{ date: "2026-12-22", timeOfDay: "morning" }],
  });
  it("objet et titre exacts", () => {
    expect(m.subject).toBe("Votre demande a bien été reçue");
    expect(CONFIRMATION_SUBJECT).toBe(m.subject);
  });
  it("aucun numéro de téléphone ni invitation à appeler ou à répondre", () => {
    for (const t of [m.html, m.text]) {
      expect(t).not.toMatch(/0\d[ .]?\d{2}[ .]?\d{2}/);
      expect(t).not.toMatch(/tel:|répondre|appeler|contacter directement/i);
    }
    expect(m.text).toContain("Mardi 22/12/2026, matin");
  });
});
