import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Info } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadCharges } from "@/lib/admin/activity";
import { activityByMonth, byQuarter } from "@/lib/domain/activity";
import { formatEuros } from "@/lib/domain/progress";
import { parisYmd } from "@/lib/domain/dates";
import { ButtonLink, Card, Notice, PageHeader } from "@/components/private/ui";
import a from "@/components/private/admin/admin.module.css";

export const metadata = { title: "Activité" };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Activité : séances, nouveaux clients, forfaits vendus, encaissé et restant à encaisser. */
export default async function ActivitePage({ searchParams }: { searchParams: Promise<{ annee?: string }> }) {
  await requireAdmin();
  const { annee } = await searchParams;
  const year = /^\d{4}$/.test(annee ?? "") ? Number(annee) : Number(parisYmd().slice(0, 4));
  const supabase = await createClient();
  const [charges, { data: done }, { data: clients }, { data: pkgs }] = await Promise.all([
    loadCharges(supabase),
    // Dossiers de démonstration exclus des statistiques.
    supabase.from("appointments").select("starts_at, dogs!inner(clients!inner(is_demo))").eq("dogs.clients.is_demo", false).eq("status", "done").gte("starts_at", `${year}-01-01`).lt("starts_at", `${year + 1}-01-01`),
    supabase.from("clients").select("created_at").eq("is_demo", false).gte("created_at", `${year}-01-01`).lt("created_at", `${year + 1}-01-01`),
    supabase.from("packages").select("purchase_date, dogs!inner(clients!inner(is_demo))").eq("dogs.clients.is_demo", false).gte("purchase_date", `${year}-01-01`).lte("purchase_date", `${year}-12-31`),
  ]);
  const months = activityByMonth({
    year,
    charges,
    sessionsDone: (done ?? []).map((d) => parisYmd(d.starts_at)),
    newClients: (clients ?? []).map((c) => parisYmd(c.created_at)),
    packagesSold: (pkgs ?? []).map((p) => p.purchase_date),
  });
  const quarters = byQuarter(months);
  const max = Math.max(1, ...months.map((m) => m.cashed + m.pending));
  const total = months.reduce((n, m) => n + m.cashed, 0);
  const pendingAll = charges.filter((c) => c.status !== "paid").reduce((n, c) => n + c.amount_cents, 0);
  return (
    <>
      <PageHeader
        eyebrow="Gestion"
        title="Activité"
        lead={`Année ${year} : ${formatEuros(total)} encaissés.`}
        actions={
          <>
            <ButtonLink href={`?annee=${year - 1}`} variant="secondary" size="sm" aria-label="Année précédente">
              <ChevronLeft size={16} />
            </ButtonLink>
            <ButtonLink href={`?annee=${year + 1}`} variant="secondary" size="sm" aria-label="Année suivante">
              <ChevronRight size={16} />
            </ButtonLink>
          </>
        }
      />
      <div className={a.kpis}>
        {[
          { v: formatEuros(total), l: "Encaissé cette année" },
          { v: formatEuros(pendingAll), l: "Restant à encaisser (toutes années)" },
          { v: months.reduce((n, m) => n + m.sessions, 0), l: "Séances réalisées" },
          { v: months.reduce((n, m) => n + m.newClients, 0), l: "Nouveaux clients" },
        ].map((k) => (
          <Card key={k.l} className={a.kpi}>
            <span className={a.kpiValue} style={{ fontSize: 24 }}>
              {k.v}
            </span>
            <span className={a.kpiLabel}>{k.l}</span>
          </Card>
        ))}
      </div>

      <Card style={{ marginTop: 12 }}>
        <p className={a.vueTitle}>Encaissé et restant à encaisser, par mois</p>
        <div className={a.chart} role="img" aria-label={`Encaissements ${year} par mois`}>
          {months.map((m, i) => (
            <div key={m.month} className={a.chartCol} title={`${MONTHS[i]} : ${formatEuros(m.cashed)} encaissés, ${formatEuros(m.pending)} à encaisser`}>
              <div className={a.chartStack}>
                <span className={a.chartPending} style={{ height: `${(m.pending / max) * 100}%` }} />
                <span className={a.chartCashed} style={{ height: `${(m.cashed / max) * 100}%` }} />
              </div>
              <span className={a.chartLabel}>{MONTHS[i]}</span>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12.5, color: "var(--nl-muted)", marginTop: 8 }}>
          <span className={a.legendCashed} /> Encaissé (mois d&apos;encaissement) <span className={a.legendPending} /> À encaisser (mois de la vente)
        </p>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <p className={a.vueTitle}>Par trimestre</p>
        <div className={a.scrollX}>
          <table className={a.table}>
            <thead>
              <tr>
                <th>Trimestre</th>
                <th>Séances</th>
                <th>Nouveaux clients</th>
                <th>Forfaits vendus</th>
                <th>Encaissé</th>
                <th>À encaisser</th>
              </tr>
            </thead>
            <tbody>
              {quarters.map((q) => (
                <tr key={q.quarter}>
                  <td>T{q.quarter}</td>
                  <td>{q.sessions}</td>
                  <td>{q.newClients}</td>
                  <td>{q.packagesSold}</td>
                  <td>{formatEuros(q.cashed)}</td>
                  <td>{formatEuros(q.pending)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card tone="cream" style={{ marginTop: 12 }}>
        <p className={a.vueTitle}>Export des encaissements (CSV)</p>
        <form action="/api/admin/encaissements" method="get" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Du
            <input type="date" name="du" className={a.input} defaultValue={`${year}-01-01`} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 600 }}>
            Au
            <input type="date" name="au" className={a.input} defaultValue={`${year}-12-31`} />
          </label>
          <button type="submit" className={a.primaryAction}>
            <Download size={16} /> Télécharger
          </button>
        </form>
        <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 10 }}>
          Date, client, prestation, montant et mode de paiement. Pour votre déclaration de chiffre d&apos;affaires et votre comptabilité.
        </p>
      </Card>
      <div style={{ marginTop: 12 }}>
        <Notice icon={Info}>
          Suivi des encaissements seulement : ce n&apos;est pas un logiciel de facturation (pas de numérotation de factures). Renseignez le paiement dans l&apos;onglet Forfaits du
          dossier, ou sur le rendez-vous pour un bilan ou une séance hors forfait. <Link href="/admin/reglages#catalogue">Catalogue des prestations</Link>
        </Notice>
      </div>
    </>
  );
}
