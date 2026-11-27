import { ChevronRight, NotebookPen } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { publishedReports } from "@/lib/espace/data";
import { fmtLongYear } from "@/lib/domain/dates";
import { Badge, Card, EmptyState, PageHeader } from "@/components/private/ui";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Mes séances" };

export default async function SeancesPage() {
  const { duo } = await getEspaceContext();
  const supabase = await createClient();
  const reports = await publishedReports(supabase, duo.id);
  const ids = reports.map((r) => r.id);
  const { data: fbs } = ids.length ? await supabase.from("client_feedback").select("report_id, submitted_at").in("report_id", ids) : { data: [] };
  const sent = new Set((fbs ?? []).filter((f) => f.submitted_at).map((f) => f.report_id));

  return (
    <>
      <PageHeader eyebrow="Carnet de suivi" title="Mes séances" lead={`Le carnet de ${duo.name} : chaque compte rendu, vos exercices et vos retours.`} />
      {reports.length === 0 ? (
        <EmptyState icon={NotebookPen} title="Votre carnet est encore vierge" text="Après chaque séance, Amandine y dépose un compte rendu clair avec vos exercices. Il apparaîtra ici." />
      ) : (
        <div className={s.notebookList}>
          {reports.map((r, i) => (
            <Card key={r.id} href={`/espace/seances/${r.id}`} className={s.nbItem} tone={i === 0 ? "cream" : "white"}>
              <div className={s.nbNum} style={i === 0 ? { background: "#fff" } : undefined}>
                <strong>{r.session_number ?? "•"}</strong>
                {r.session_total && <span>sur {r.session_total}</span>}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <p className={s.nbTitle}>{r.session_number ? `Séance ${r.session_number}` : "Séance"}</p>
                  {i === 0 && <Badge tone="sage">Dernière</Badge>}
                  {sent.has(r.id) ? <Badge tone="success">Retour envoyé</Badge> : <Badge tone="warm">Retour à remplir</Badge>}
                </div>
                <p className={s.nbMeta}>
                  {fmtLongYear(r.session_date)}
                  {r.place_label ? ` · ${r.place_label}` : ""}
                </p>
                {r.goal && <p className={s.nbGoal}>{r.goal}</p>}
              </div>
              <ChevronRight size={20} strokeWidth={1.5} className={s.nbArrow} style={{ color: "var(--nl-muted)" }} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
