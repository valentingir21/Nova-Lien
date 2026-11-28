"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ClipboardCheck, MoveRight, Navigation } from "lucide-react";
import { updateAppointmentWhen } from "@/app/admin/actions";
import { gridPosition, timeFromRatio, type AgendaWarning } from "@/lib/domain/agenda";
import { Sheet } from "@/components/private/exercises/Sheet";
import { useToast } from "@/components/private/ui/Toast";
import x from "@/components/private/exercises/exercises.module.css";
import a from "./admin.module.css";

export type AgendaItem = {
  id: string;
  dogId: string;
  day: string;
  hm: string;
  duration: number;
  status: string;
  type: string;
  title: string;
  sub: string;
  place: string | null;
  mapsUrl: string | null;
};

const HOURS = Array.from({ length: 14 }, (_, i) => 7 + i);
const statusCls = (s: string) => (s === "to_confirm" ? a.eventWarm : ["cancelled", "postponed"].includes(s) ? a.eventMuted : "");

function useReschedule() {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const move = (id: string, day: string, hm: string) =>
    start(async () => {
      const r = await updateAppointmentWhen(id, day, hm);
      if (!r.ok) return toast(r.error, "error");
      toast("Rendez-vous déplacé : le client est prévenu et doit le reconfirmer");
      router.refresh();
    });
  return { pending, move };
}

function EventCard({ e, warn, compact, onReport }: { e: AgendaItem; warn?: AgendaWarning[]; compact?: boolean; onReport?: () => void }) {
  return (
    <div className={`${a.event} ${statusCls(e.status)}`} style={{ display: "grid", gap: 2 }}>
      <Link href={`/admin/dossiers/${e.dogId}?onglet=rendez-vous`} style={{ color: "inherit", textDecoration: "none" }}>
        <strong>{e.hm.replace(":", " h ")}</strong> {e.title}
        {!compact && (
          <>
            <br />
            <span style={{ color: "var(--nl-muted)" }}>{e.sub}</span>
            {e.place && (
              <>
                <br />
                <span style={{ color: "var(--nl-muted)" }}>{e.place}</span>
              </>
            )}
          </>
        )}
      </Link>
      {warn && warn.length > 0 && (
        <span className={a.eventWarn}>
          <AlertTriangle size={12} /> {warn[0].kind === "overlap" ? "Chevauchement" : `${warn[0].minutes} min pour changer de lieu`}
        </span>
      )}
      {!compact && (
        <span className={a.eventActions}>
          {e.mapsUrl && (
            <a href={e.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Itinéraire vers ${e.place ?? "le lieu"}`}>
              <Navigation size={13} /> Itinéraire
            </a>
          )}
          <Link href={`/admin/rendez-vous/${e.id}/preparer`}>
            <ClipboardCheck size={13} /> Préparer
          </Link>
          {onReport && (
            <button type="button" onClick={onReport}>
              <MoveRight size={13} /> Reporter
            </button>
          )}
        </span>
      )}
    </div>
  );
}

/** Reporter un rendez-vous (téléphone, ou alternative au glisser-déposer). */
function ReportSheet({ item, onClose }: { item: AgendaItem | null; onClose: () => void }) {
  const { pending, move } = useReschedule();
  const [day, setDay] = useState("");
  const [hm, setHm] = useState("");
  return (
    <Sheet open={!!item} onClose={onClose} label="Reporter le rendez-vous">
      {item && (
        <>
          <h2 className={x.sheetTitle}>Reporter : {item.title}</h2>
          <p className={x.sheetText}>Le rendez-vous passe « à confirmer » : le client est prévenu et doit le reconfirmer.</p>
          <div className={x.grid2} style={{ marginTop: 6 }}>
            <label className={x.field}>
              Nouveau jour
              <input type="date" className={x.input} value={day || item.day} onChange={(e) => setDay(e.target.value)} />
            </label>
            <label className={x.field}>
              Heure
              <input type="time" step={900} className={x.input} value={hm || item.hm} onChange={(e) => setHm(e.target.value)} />
            </label>
          </div>
          <div className={x.sheetActions}>
            <button type="button" className={x.ghostBtn} onClick={onClose}>
              Annuler
            </button>
            <button
              type="button"
              className={x.primary}
              disabled={pending}
              onClick={() => {
                move(item.id, day || item.day, hm || item.hm);
                onClose();
              }}
            >
              Reporter
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/**
 * Agenda d'Amandine.
 * - ordinateur : vues Jour / Semaine (grille horaire 7 h à 21 h, glisser-déposer) et Mois ;
 * - téléphone : liste chronologique (« Aujourd'hui », « Demain », puis par jour), bouton « Reporter ».
 */
export function AdminAgenda({ view, days, today, items, warnings }: { view: "jour" | "semaine" | "mois"; days: string[]; today: string; items: AgendaItem[]; warnings: AgendaWarning[] }) {
  const { move } = useReschedule();
  const [reporting, setReporting] = useState<AgendaItem | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const warnOf = (id: string) => warnings.filter((w) => w.a === id || w.b === id);
  const byDay = (d: string) => items.filter((i) => i.day === d).sort((p, q) => p.hm.localeCompare(q.hm));
  const dayLabel = (d: string) =>
    d === today ? "Aujourd'hui" : new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  const tomorrow = new Date(Date.parse(today + "T12:00:00Z") + 86400000).toISOString().slice(0, 10);

  const drop = (e: React.DragEvent<HTMLDivElement>, day: string) => {
    e.preventDefault();
    const id = dragId ?? e.dataTransfer.getData("text/plain");
    const it = items.find((i) => i.id === id);
    if (!it) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const hm = timeFromRatio((e.clientY - rect.top) / rect.height);
    if (it.day === day && it.hm === hm) return;
    if (confirm(`Déplacer « ${it.title} » au ${dayLabel(day)} à ${hm.replace(":", " h ")} ? Le client sera prévenu et devra reconfirmer.`)) move(it.id, day, hm);
    setDragId(null);
  };

  return (
    <>
      {/* Téléphone : liste chronologique, jamais de colonnes qui défilent */}
      <div className="nl-mobile-only">
        {days.every((d) => byDay(d).length === 0) && <p style={{ color: "var(--nl-muted)", fontSize: 14.5 }}>Aucun rendez-vous sur cette période.</p>}
        {days.map((d) => {
          const list = byDay(d);
          if (!list.length) return null;
          return (
            <section key={d} style={{ marginBottom: 14 }}>
              <h2 className={a.agendaDay}>{d === tomorrow ? "Demain" : dayLabel(d)}</h2>
              <div style={{ display: "grid", gap: 8 }}>
                {list.map((e) => (
                  <EventCard key={e.id} e={e} warn={warnOf(e.id)} onReport={() => setReporting(e)} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Ordinateur */}
      <div className="nl-desktop-only">
        {view === "mois" ? (
          <div className={a.monthGrid}>
            {["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((w) => (
              <p key={w} className={a.monthHead}>
                {w}
              </p>
            ))}
            {days.map((d) => (
              <div key={d} className={`${a.monthCell} ${d === today ? a.weekColToday : ""}`}>
                <span className={a.monthNum}>{Number(d.slice(8))}</span>
                {byDay(d).map((e) => (
                  <EventCard key={e.id} e={e} warn={warnOf(e.id)} compact />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className={a.hourGrid} style={{ gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }}>
            <div />
            {days.map((d) => (
              <p key={d} className={`${a.weekHead} ${d === today ? a.weekHeadToday : ""}`}>
                {dayLabel(d)}
              </p>
            ))}
            <div className={a.hourAxis}>
              {HOURS.map((h) => (
                <span key={h} style={{ top: `${((h - 7) / 14) * 100}%` }}>
                  {h} h
                </span>
              ))}
            </div>
            {days.map((d) => (
              <div key={d} className={a.hourCol} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, d)} aria-label={`Journée du ${dayLabel(d)}`}>
                {HOURS.map((h) => (
                  <span key={h} className={a.hourLine} style={{ top: `${((h - 7) / 14) * 100}%` }} />
                ))}
                {byDay(d).map((e) => {
                  const pos = gridPosition(e.hm, e.duration);
                  return (
                    <div
                      key={e.id}
                      className={a.hourEvent}
                      style={{ top: `${pos.top}%`, height: `${pos.height}%` }}
                      draggable
                      onDragStart={(ev) => {
                        setDragId(e.id);
                        ev.dataTransfer.setData("text/plain", e.id);
                      }}
                      title="Glissez pour déplacer"
                    >
                      <EventCard e={e} warn={warnOf(e.id)} compact={view === "semaine"} onReport={() => setReporting(e)} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
      <ReportSheet item={reporting} onClose={() => setReporting(null)} />
    </>
  );
}
