import { describe, expect, it } from "vitest";
import { MIN_FILL_MS, rateLimited, spamVerdict } from "@/lib/contact/antispam";
import { confirmationEmail, requestEmail, type ContactRequest } from "@/lib/contact/emails";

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
    availability: Array.from({ length: 5 }, (_, i) => ({ date: `Jour ${i + 1}`, timeOfDay: "morning" })),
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
    for (const s of ["zoe@example.com", "Beagle", "Rééducation comportementale", "Jour 5 · Matin", "Deuxième ligne."]) expect(m.text).toContain(s);
  });
});
