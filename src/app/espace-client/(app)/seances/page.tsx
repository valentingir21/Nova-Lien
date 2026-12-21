import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin, NotebookPen } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { publishedReports } from "@/lib/espace/data";
import { fmtHour, fmtLong, fmtLongYear } from "@/lib/domain/dates";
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
  const { data: next } = await supabase
    .from("appointments")
    .select("id, starts_at, status, place_label")
    .eq("dog_id", duo.id)
    .in("status", ["to_confirm", "confirmed"])
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(1)
    .maybeSingle();

  return (
    <>
      <PageHeader eyebrow="Carnet de suivi" title="Mes séances" lead={`Le carnet de ${duo.name} : chaque compte rendu, vos exercices et vos retours.`} />
      {next && (
        <Link href="/espace-client/rendez-vous" className={s.nextSession}>
          <span className={s.nextIcon} aria-hidden="true">
            <CalendarDays size={22} strokeWidth={1.5} />
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <span className={s.nextLabel}>Prochaine séance</span>
            <span className={s.nextWhen}>
              {fmtLong(next.starts_at)} à {fmtHour(next.starts_at)}
            </span>
            {next.place_label && (
              <span className={s.nextPlace}>
                <MapPin size={14} strokeWidth={1.7} /> {next.place_label}
              </span>
            )}
          </span>
          <Badge tone={next.status === "confirmed" ? "success" : "warm"} dot>
            {next.status === "confirmed" ? "Confirmée" : "À confirmer"}
          </Badge>
        </Link>
      )}
      {reports.length === 0 ? (
        <EmptyState icon={NotebookPen} title="Votre carnet est encore vierge" text="Après chaque séance, Amandine y dépose un compte rendu clair avec vos exercices. Il apparaîtra ici." />
      ) : (
        <div className={s.notebookList}>
          {reports.map((r, i) => (
            <Card key={r.id} href={`/espace-client/seances/${r.id}`} className={s.nbItem} tone={i === 0 ? "cream" : "white"}>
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
