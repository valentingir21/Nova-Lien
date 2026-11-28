/**
 * Activité d'Amandine (micro-entreprise) : encaissements et volume, par mois
 * et par trimestre, et lignes d'export CSV. Ce n'est pas un outil de facturation.
 */
export type Charge = {
  /** Prestation : forfait ou séance hors forfait (bilan, séance à l'unité). */
  label: string;
  client: string;
  amount_cents: number;
  status: "pending" | "paid" | null;
  paid_at: string | null;
  /** Date de la vente (achat du forfait, date de la séance). */
  sold_at: string;
  method: string | null;
};
export type MonthStats = { month: string; sessions: number; newClients: number; packagesSold: number; cashed: number; pending: number };

const month = (ymd: string) => ymd.slice(0, 7);

/** Statut de paiement vu par le client : jamais de détail interne. */
export function clientPaymentLabel(status: string | null | undefined): "Réglé" | "À régler" {
  return status === "paid" ? "Réglé" : "À régler";
}

export function activityByMonth(input: { year: number; charges: Charge[]; sessionsDone: string[]; newClients: string[]; packagesSold: string[] }): MonthStats[] {
  const months = Array.from({ length: 12 }, (_, i) => `${input.year}-${String(i + 1).padStart(2, "0")}`);
  return months.map((m) => ({
    month: m,
    sessions: input.sessionsDone.filter((d) => month(d) === m).length,
    newClients: input.newClients.filter((d) => month(d) === m).length,
    packagesSold: input.packagesSold.filter((d) => month(d) === m).length,
    cashed: input.charges.filter((c) => c.status === "paid" && c.paid_at && month(c.paid_at) === m).reduce((n, c) => n + c.amount_cents, 0),
    pending: input.charges.filter((c) => c.status !== "paid" && c.amount_cents > 0 && month(c.sold_at) === m).reduce((n, c) => n + c.amount_cents, 0),
  }));
}

export function byQuarter(months: MonthStats[]) {
  return [0, 1, 2, 3].map((q) => {
    const slice = months.slice(q * 3, q * 3 + 3);
    return {
      quarter: q + 1,
      sessions: slice.reduce((n, m) => n + m.sessions, 0),
      newClients: slice.reduce((n, m) => n + m.newClients, 0),
      packagesSold: slice.reduce((n, m) => n + m.packagesSold, 0),
      cashed: slice.reduce((n, m) => n + m.cashed, 0),
      pending: slice.reduce((n, m) => n + m.pending, 0),
    };
  });
}

const METHOD: Record<string, string> = { cash: "Espèces", transfer: "Virement", card: "Carte" };
const csvCell = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Export CSV des encaissements d'une période (séparateur « ; », montants en euros avec virgule). */
export function paymentsCsv(charges: Charge[], from: string, to: string): string {
  const rows = charges
    .filter((c) => c.status === "paid" && c.paid_at && c.paid_at >= from && c.paid_at <= to)
    .sort((a, b) => a.paid_at!.localeCompare(b.paid_at!));
  const lines = [["Date d'encaissement", "Client", "Prestation", "Montant (EUR)", "Mode de paiement"].join(";")];
  for (const c of rows) {
    lines.push([c.paid_at!, csvCell(c.client), csvCell(c.label), (c.amount_cents / 100).toFixed(2).replace(".", ","), METHOD[c.method ?? ""] ?? ""].join(";"));
  }
  const total = rows.reduce((n, c) => n + c.amount_cents, 0);
  lines.push(["Total", "", "", (total / 100).toFixed(2).replace(".", ","), ""].join(";"));
  return "﻿" + lines.join("\r\n") + "\r\n";
}
