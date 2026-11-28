import { describe, expect, it } from "vitest";
import { activityByMonth, byQuarter, clientPaymentLabel, paymentsCsv, type Charge } from "@/lib/domain/activity";

const charges: Charge[] = [
  { label: "Forfait Accompagnement, 5 séances", client: "Camille Martin", amount_cents: 23800, status: "paid", paid_at: "2026-11-07", sold_at: "2026-11-06", method: "transfer" },
  { label: "Bilan comportemental", client: "Julien Bernard", amount_cents: 5000, status: "pending", paid_at: null, sold_at: "2026-11-18", method: null },
  { label: "Séance; « spéciale »", client: "Léa", amount_cents: 5000, status: "paid", paid_at: "2026-12-02", sold_at: "2026-12-02", method: "cash" },
];

describe("statuts de paiement et activité", () => {
  it("le client ne voit que « Réglé » ou « À régler »", () => {
    expect(clientPaymentLabel("paid")).toBe("Réglé");
    expect(clientPaymentLabel("pending")).toBe("À régler");
    expect(clientPaymentLabel(null)).toBe("À régler");
  });
  it("encaissé par mois d'encaissement, restant par mois de vente", () => {
    const m = activityByMonth({ year: 2026, charges, sessionsDone: ["2026-11-14", "2026-11-21"], newClients: ["2026-11-06"], packagesSold: ["2026-11-06"] });
    const nov = m[10];
    expect(nov).toEqual({ month: "2026-11", sessions: 2, newClients: 1, packagesSold: 1, cashed: 23800, pending: 5000 });
    expect(m[11].cashed).toBe(5000);
    const q = byQuarter(m);
    expect(q[3]).toMatchObject({ quarter: 4, cashed: 28800, pending: 5000, sessions: 2 });
  });
  it("export CSV d'une période : encaissements seulement, total, champs protégés", () => {
    const csv = paymentsCsv(charges, "2026-11-01", "2026-12-31");
    const lines = csv.replace("﻿", "").trim().split("\r\n");
    expect(lines[0]).toBe("Date d'encaissement;Client;Prestation;Montant (EUR);Mode de paiement");
    expect(lines[1]).toBe("2026-11-07;Camille Martin;Forfait Accompagnement, 5 séances;238,00;Virement");
    expect(lines[2]).toBe('2026-12-02;Léa;"Séance; « spéciale »";50,00;Espèces');
    expect(lines[3]).toBe("Total;;;288,00;");
  });
});
