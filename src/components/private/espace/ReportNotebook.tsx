import Link from "next/link";
import {
  Backpack,
  CalendarDays,
  Clock,
  Eye,
  FileText,
  Flag,
  Footprints,
  ListChecks,
  HelpCircle,
  Images,
  MapPin,
  PartyPopper,
  Repeat,
  Sun,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { ReportView } from "@/lib/espace/report";
import { fmtHour, fmtLong, fmtLongYear } from "@/lib/domain/dates";
import { labelOf, STRESS_LEVELS, WORKED_THEMES } from "@/lib/schemas/options";
import { Badge } from "@/components/private/ui";
import { Gallery } from "@/components/private/media/Viewer";
import s from "./pages.module.css";

function Section({ icon: Icon, title, children, id }: { icon: typeof Sun; title: string; children: React.ReactNode; id?: string }) {
  return (
    <section className={s.rsec} id={id}>
      <div className={s.rsecHead}>
        <span className={s.rsecIcon}>
          <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

/** Compte rendu présenté comme un carnet de suivi (papier crème, sections distinctes). */
export function ReportNotebook({
  view,
  dogName,
  resourceHref = (id: string) => `/espace-client/ressources?fiche=${id}`,
  exerciseHref = (id: string) => `/espace-client/exercices/${id}`,
}: {
  view: ReportView;
  dogName: string;
  /** Conservé pour compatibilité : le compte rendu est désormais toujours en lecture seule. */
  readOnly?: boolean;
  resourceHref?: (id: string) => string;
  /** null : pas de lien vers « Mes exercices » (aperçu admin hors espace). */
  exerciseHref?: ((id: string) => string) | null;
}) {
  const r = view.report;
  const stress = r.stress_level ? labelOf(STRESS_LEVELS, r.stress_level) : null;

  return (
    <article className={s.paper}>
      <header className={s.paperHead}>
        {r.session_number && r.session_total && <Badge tone="sage">Séance {r.session_number}/{r.session_total}</Badge>}
        <span>
          <CalendarDays size={16} strokeWidth={1.5} /> {fmtLongYear(r.session_date)}
        </span>
        <span>
          <Clock size={16} strokeWidth={1.5} /> {fmtHour(r.session_date)}
        </span>
        {r.place_label && (
          <span>
            <MapPin size={16} strokeWidth={1.5} /> {r.place_label}
          </span>
        )}
        {r.attendees && (
          <span>
            <Users size={16} strokeWidth={1.5} /> {r.attendees}
          </span>
        )}
      </header>

      {(r.mood_energy || stress || r.context) && (
        <Section icon={Sun} title={`L'état de ${dogName} ce jour-là`} id="etat">
          <div className={s.stateGrid}>
            {r.mood_energy && (
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--nl-muted)" }}>Humeur et énergie à l&apos;arrivée</p>
                <div className={s.moodBar} role="img" aria-label={`${r.mood_energy} sur 10`}>
                  <span className={s.loadMark} style={{ left: `${((r.mood_energy - 1) / 9) * 100}%` }} />
                </div>
                <div className={s.moodScale}>
                  <span>Tendu</span>
                  <span>Disponible</span>
                </div>
              </div>
            )}
            {stress && (
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--nl-muted)", marginBottom: 8 }}>Niveau de stress observé</p>
                <Badge tone={r.stress_level === "low" ? "success" : r.stress_level === "medium" ? "warm" : "danger"}>{stress}</Badge>
              </div>
            )}
          </div>
          {r.context && (
            <p className="nl-prose" style={{ marginTop: 12 }}>
              {r.context}
            </p>
          )}
        </Section>
      )}

      {r.goal && (
        <Section icon={Flag} title="L'objectif de la séance" id="objectif">
          <p className="nl-prose" style={{ fontFamily: "var(--nl-font-display)", fontSize: 18, color: "var(--nl-ink)", fontWeight: 500 }}>
            {r.goal}
          </p>
        </Section>
      )}

      {(r.worked_themes.length > 0 || r.worked_details) && (
        <Section icon={Footprints} title="Ce qu'on a travaillé" id="travaille">
          {r.worked_themes.length > 0 && (
            <div className={s.tags}>
              {r.worked_themes.map((t) => (
                <Badge key={t} tone="cream">
                  {labelOf(WORKED_THEMES, t)}
                </Badge>
              ))}
            </div>
          )}
          {r.worked_details && <p className="nl-prose">{r.worked_details}</p>}
        </Section>
      )}

      {r.wins && (
        <Section icon={PartyPopper} title="Ce qui a bien marché" id="reussites">
          <p className="nl-prose">{r.wins}</p>
        </Section>
      )}

      {r.vigilance && (
        <Section icon={TriangleAlert} title="Points de vigilance" id="vigilance">
          <p className="nl-prose">{r.vigilance}</p>
        </Section>
      )}

      {r.observations && (
        <Section icon={Eye} title="Observations d'Amandine" id="observations">
          <p className="nl-prose">{r.observations}</p>
        </Section>
      )}

      <Section icon={Repeat} title="La prochaine étape" id="devoirs">
        {view.exercises.length === 0 ? (
          <p className="nl-prose">Pas d&apos;exercice particulier cette fois-ci : profitez de votre duo !</p>
        ) : (
          <>
            {view.exercises.map((h) => (
              <div key={h.id} className={s.hwBlock}>
                <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 17 }}>{h.title}</p>
                {h.instructions && (
                  <p className="nl-prose" style={{ fontSize: 15, marginTop: 4 }}>
                    {h.instructions}
                  </p>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                  {h.level && <Badge tone="cream">{h.level}</Badge>}
                  <Badge tone="neutral">{h.frequency}</Badge>
                  {h.duration && <Badge tone="neutral">{h.duration}</Badge>}
                  {h.status === "done" && <Badge tone="neutral">Terminé</Badge>}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", marginTop: 12 }}>
                  {exerciseHref && (
                    <Link href={exerciseHref(h.id)} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--nl-sage-deep)", fontWeight: 600, fontSize: 14, textDecoration: "none" }}>
                      <ListChecks size={15} strokeWidth={1.7} /> Voir la fiche de l&apos;exercice
                    </Link>
                  )}
                  {h.resource && (
                    <Link href={resourceHref(h.resource.id)} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--nl-sage-deep)", fontWeight: 600, fontSize: 14, textDecoration: "none" }}>
                      <FileText size={15} strokeWidth={1.7} /> Fiche : {h.resource.title}
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {exerciseHref && (
              <Link href="/espace-client/exercices" className="nl-btn-inline" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 14, minHeight: 48, padding: "0 18px", borderRadius: 999, background: "var(--nl-sage-dark)", color: "#fbfaf4", fontWeight: 700, textDecoration: "none" }}>
                <Footprints size={18} strokeWidth={1.7} /> Les faire dans Mes exercices
              </Link>
            )}
          </>
        )}
        {r.equipment && (
          <p className="nl-prose" style={{ marginTop: 14, display: "flex", gap: 8 }}>
            <Backpack size={18} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)", flexShrink: 0, marginTop: 4 }} />
            <span>
              <strong>Matériel :</strong> {r.equipment}
            </span>
          </p>
        )}
        {view.troubleshooting && (
          <Link
            href={resourceHref(view.troubleshooting.id)}
            style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 14, padding: "12px 14px", borderRadius: 14, background: "#fff", border: "1px solid var(--nl-border)", textDecoration: "none", color: "var(--nl-ink)" }}
          >
            <HelpCircle size={20} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
            <span style={{ fontSize: 14.5 }}>
              Et si ça bloque ? <strong>{view.troubleshooting.title}</strong>
            </span>
          </Link>
        )}
        {view.next && view.next.status !== "cancelled" && (
          <p className="nl-prose" style={{ marginTop: 14, display: "flex", gap: 8 }}>
            <CalendarDays size={18} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)", flexShrink: 0, marginTop: 4 }} />
            <span>
              <strong>Prochain rendez-vous :</strong> {fmtLong(view.next.starts_at)} à {fmtHour(view.next.starts_at)}
              {view.next.place_label ? `, ${view.next.place_label}` : ""}
            </span>
          </p>
        )}
      </Section>

      {view.media.length > 0 && (
        <Section icon={Images} title="Photos et vidéos de la séance" id="medias">
          <Gallery items={view.media} />
        </Section>
      )}
    </article>
  );
}
