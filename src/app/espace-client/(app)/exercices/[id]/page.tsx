import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Sparkles, Users } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { levelName, loadExercises, troubleshootingResource, type ThreadView } from "@/lib/espace/exercises";
import { addDays, fmtDayLabel, fmtLongYear, fmtShort, fmtStamp } from "@/lib/domain/dates";
import { feelingLabel, feelingsByWeek, heatmap } from "@/lib/domain/exercises";
import { Badge } from "@/components/private/ui";
import { ExerciseMeta } from "@/components/private/exercises/parts";
import { SheetContent } from "@/components/private/exercises/SheetContent";
import { FicheTabs } from "@/components/private/exercises/FicheTabs";
import { TrainButton } from "@/components/private/exercises/TrainButton";
import { DayPlanPicker, HelpActions, MarkRepliesRead } from "@/components/private/exercises/ClientActions";
import s from "@/components/private/exercises/exercises.module.css";

export const metadata = { title: "Fiche exercice" };

function threadStatus(t: ThreadView): { label: string; tone: "sage" | "neutral" | "success" | "warm" } {
  const replied = t.messages.some((m) => m.author_role === "admin");
  if (t.kind === "level_request") {
    if (t.decision === "approved") return { label: "Niveau validé par Amandine", tone: "success" };
    if (t.decision === "declined") return { label: "On consolide encore un peu", tone: "warm" };
  }
  if (replied) return { label: "Réponse d'Amandine", tone: "success" };
  if (t.admin_read_at) return { label: "Lu par Amandine", tone: "sage" };
  return { label: t.kind === "level_request" ? "Demande envoyée" : "Envoyé", tone: "neutral" };
}
const KIND_LABEL = { blocked: "Ça bloque", show: "Vidéo pour Amandine", level_request: "Demande de niveau suivant" } as const;

export default async function ExerciseSheet({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { duo, readOnly }] = await Promise.all([params, getEspaceContext()]);
  const data = await loadExercises(duo.id);
  const ex = data.exercises.find((e) => e.id === id);
  if (!ex) notFound();
  const supabase = await createClient();
  const why = await troubleshootingResource(supabase);
  const today = data.today;
  const logs = data.logs.filter((l) => l.exercise_id === ex.id);
  const threads = data.threads.filter((th) => th.exercise_id === ex.id);
  const milestones = data.milestones.filter((m) => m.exercise_id === ex.id);
  const heat = heatmap(logs, today, 6, data.pauses, ex.start_date);
  const weekRow = heat[heat.length - 1];
  const feel = feelingsByWeek(logs, today, 6);
  const maxFeel = Math.max(1, ...feel.map((w) => w.easy + w.mixed + w.hard));
  const daysPracticed = new Set(logs.map((l) => l.day)).size;
  const people = [...new Set(logs.map((l) => l.done_by).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr"));
  const notes = logs.filter((l) => l.note || l.feeling || l.media_url).slice(0, 15);
  const hasLevels = ex.levels.length > 0;
  const nextLevel = hasLevels && ex.currentLevel ? ex.levels.find((l) => l.position === ex.currentLevel! + 1) : null;
  const levelPending = threads.some((th) => th.kind === "level_request" && th.status === "open");
  const unreadReplies = threads.some((th) => th.status !== "open" && !th.client_read_at);
  const level = levelName(ex);
  const logsLite = data.logs.filter((l) => l.day >= addDays(today, -7)).map((l) => ({ exercise_id: l.exercise_id, day: l.day, slot: l.slot, feeling: l.feeling }));

  return (
    <>
      <MarkRepliesRead exerciseId={ex.id} enabled={!readOnly && unreadReplies} />
      <div style={{ marginBottom: 12 }}>
        <Link href="/espace-client/exercices" className={s.ghostBtn} style={{ minHeight: 40 }}>
          <ArrowLeft size={16} /> Mes exercices
        </Link>
      </div>

      <header className={s.ficheHead}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {ex.category && <Badge tone="cream">{ex.category}</Badge>}
          {ex.status === "paused" && <Badge tone="warm">En pause</Badge>}
          {ex.status === "done" && <Badge tone="neutral">Terminé</Badge>}
        </div>
        <h1 className={s.ficheTitle}>{ex.title}</h1>
        <ExerciseMeta level={level} frequency={ex.frequency} duration={ex.duration} />
        {ex.report && (
          <p className={s.origin}>
            Donné lors de la{" "}
            <Link href={`/espace-client/seances/${ex.report.id}#devoirs`}>
              séance {ex.report.number && ex.report.total ? `${ex.report.number}/${ex.report.total} ` : ""}du {fmtLongYear(ex.report.date).replace(/^\S+ /, "")}
            </Link>
          </p>
        )}
      </header>

      <FicheTabs
        trainBar={
          ex.status === "active" ? (
            <>
              <TrainButton exercise={ex} dogId={duo.id} dogName={duo.name} today={today} household={data.household} logs={logsLite} maxVideoMb={env.videoMaxMb} />
              <Link href="/espace-client/exercices" className={s.ghostBtn}>
                Ma checklist
              </Link>
            </>
          ) : null
        }
        unreadReplies={unreadReplies}
        how={
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
        <SheetContent ex={ex} resourceHref={(id) => `/espace-client/ressources?fiche=${id}`} />

        {ex.type === "weekly" && ex.status === "active" && (
          <section className={s.section} style={{ marginTop: 14 }}>
            <h2 className={s.sectionTitle} style={{ marginBottom: 8 }}>
              Mes jours
            </h2>
            <DayPlanPicker exerciseId={ex.id} dogId={duo.id} initial={data.plans[ex.id] ?? []} target={ex.target} readOnly={readOnly} />
          </section>
        )}

      </div>
        }
        history={
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
        {/* Historique */}
        <section className={s.section} style={{ marginTop: 14 }} aria-labelledby="historique">
          <div className={s.sectionHead}>
            <h2 className={s.sectionTitle} id="historique">
              Notre historique
            </h2>
            <span className={s.sectionHint}>
              {daysPracticed} jour{daysPracticed > 1 ? "s" : ""} pratiqué{daysPracticed > 1 ? "s" : ""}
            </span>
          </div>
          <div className={s.card}>
            <p style={{ fontWeight: 650, fontSize: 14.5, marginBottom: 8 }}>Cette semaine</p>
            <div className={s.heatRow}>
              {weekRow.map((d) => (
                <div key={d.ymd} style={{ textAlign: "center" }}>
                  <span className={s.sectionHint} style={{ fontSize: 11 }}>
                    {fmtDayLabel(d.ymd).weekday}
                  </span>
                  <div
                    className={`${s.heatCell} ${d.count >= 3 ? s.heat3 : d.count === 2 ? s.heat2 : d.count === 1 ? s.heat1 : ""} ${d.paused && !d.count ? s.heatPaused : ""} ${d.future ? s.heatFuture : ""}`}
                    role="img"
                    aria-label={`${d.ymd} : ${d.count} fois`}
                    style={{ marginTop: 4 }}
                  />
                </div>
              ))}
            </div>
            <p style={{ fontWeight: 650, fontSize: 14.5, margin: "16px 0 8px" }}>Les six dernières semaines</p>
            <div className={s.heatHead} aria-hidden="true">
              {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className={s.heat} style={{ marginTop: 4 }}>
              {heat.map((w, i) => (
                <div key={i} className={s.heatRow}>
                  {w.map((d) => (
                    <div
                      key={d.ymd}
                      className={`${s.heatCell} ${d.count >= 3 ? s.heat3 : d.count === 2 ? s.heat2 : d.count === 1 ? s.heat1 : ""} ${d.paused && !d.count ? s.heatPaused : ""} ${d.future ? s.heatFuture : ""} ${!d.inRange ? s.heatOut : ""}`}
                      role="img"
                      aria-label={`${d.ymd} : ${d.count ? `${d.count} fois` : d.paused ? "pause" : "pas d'entraînement"}`}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className={s.heatLegend}>
              <i style={{ background: "var(--nl-cream-soft)" }} /> rien
              <i className={s.heat1} /> 1 fois
              <i className={s.heat2} /> 2 fois
              <i className={s.heat3} /> 3 et plus
              <i className={s.heatPaused} /> pause
            </div>
            {feel.some((w) => w.easy + w.mixed + w.hard > 0) && (
              <>
                <p style={{ fontWeight: 650, fontSize: 14.5, margin: "16px 0 8px" }}>Vos ressentis, semaine après semaine</p>
                <div className={s.feelBars} role="img" aria-label="Répartition des ressentis Facile, Mitigé, Difficile sur six semaines">
                  {feel.map((w) => (
                    <div key={w.from} className={s.feelBar} style={{ height: `${((w.easy + w.mixed + w.hard) / maxFeel) * 100}%` }}>
                      <span className={s.feelEasy} style={{ flex: w.easy }} />
                      <span className={s.feelMixed} style={{ flex: w.mixed }} />
                      <span className={s.feelHard} style={{ flex: w.hard }} />
                    </div>
                  ))}
                </div>
                <div className={s.heatLegend}>
                  <i className={s.feelEasy} /> Facile <i className={s.feelMixed} /> Mitigé <i className={s.feelHard} /> Difficile
                </div>
              </>
            )}
            {people.length > 0 && (
              <p className={s.sectionHint} style={{ marginTop: 14, display: "flex", gap: 6, alignItems: "center" }}>
                <Users size={15} /> {duo.name} s&apos;entraîne avec {people.join(", ")}.
              </p>
            )}
          </div>

          {notes.length > 0 && (
            <ul className={s.history} style={{ marginTop: 12 }}>
              {notes.map((l) => (
                <li key={l.id}>
                  <span className={s.historyDay}>{fmtShort(l.day + "T12:00:00Z")}</span>
                  <span>
                    {l.feeling && <Badge tone={l.feeling === "easy" ? "success" : l.feeling === "mixed" ? "warm" : "neutral"}>{feelingLabel(l.feeling)}</Badge>}
                    {l.done_by && <span style={{ marginLeft: 6, fontSize: 13, color: "var(--nl-muted)" }}>par {l.done_by}</span>}
                    {l.note && <span style={{ display: "block", marginTop: 4 }}>{l.note}</span>}
                    {l.media_url && l.media_kind === "video" && <video src={l.media_url} controls playsInline preload="none" style={{ maxWidth: "100%", borderRadius: 10, marginTop: 6 }} />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.media_url && l.media_kind === "image" && <img src={l.media_url} alt="" style={{ maxWidth: "100%", borderRadius: 10, marginTop: 6 }} />}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {milestones.length > 0 && (
          <section className={s.section} style={{ marginTop: 14 }}>
            <h2 className={s.sectionTitle} style={{ marginBottom: 10 }}>
              Les étapes franchies
            </h2>
            <div className={s.doneList}>
              {milestones.map((m) => (
                <div key={m.id} className={s.doneItem} style={m.kind === "level" ? { background: "var(--nl-sage)", color: "#fff", borderColor: "var(--nl-sage)" } : undefined}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <Sparkles size={18} strokeWidth={1.6} />
                    <div>
                      <p style={{ fontWeight: 700 }}>{m.title}</p>
                      <p style={m.kind === "level" ? { color: "rgba(255,255,255,0.85)" } : undefined}>{fmtShort(m.day + "T12:00:00Z")}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      </div>
        }
        talk={
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 }}>
        {/* Lien avec Amandine */}
        {ex.status !== "done" && (
          <section className={s.section} style={{ marginTop: 14 }} aria-labelledby="amandine" id="echanges">
            <h2 className={s.sectionTitle} id="amandine" style={{ marginBottom: 10 }}>
              Besoin d&apos;Amandine entre deux séances ?
            </h2>
            <HelpActions
              exerciseId={ex.id}
              dogId={duo.id}
              readOnly={readOnly}
              responseDelay={data.responseDelay}
              troubleshooting={why}
              canRequestLevel={!!nextLevel && ex.status === "active"}
              levelPending={levelPending}
              maxVideoMb={env.videoMaxMb}
            />
          </section>
        )}
        {threads.length > 0 && (
          <div className={s.list} style={{ marginTop: 12 }}>
            {threads.map((th) => {
              const st = threadStatus(th);
              return (
                <div key={th.id} className={s.thread}>
                  <div className={s.threadHead}>
                    <p style={{ fontWeight: 700 }}>{KIND_LABEL[th.kind]}</p>
                    <Badge tone={st.tone} dot>
                      {st.label}
                    </Badge>
                  </div>
                  <p className={s.sectionHint}>Le {fmtStamp(th.created_at)}</p>
                  {th.messages.map((m) => (
                    <div key={m.id} className={`${s.msg} ${m.author_role === "admin" ? s.msgAdmin : ""}`}>
                      <p className={s.msgMeta}>{m.author_role === "admin" ? "Amandine" : "Vous"}</p>
                      {m.body}
                      {m.media_url && m.media_kind === "video" && <video src={m.media_url} controls playsInline preload="none" />}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {m.media_url && m.media_kind === "image" && <img src={m.media_url} alt="" />}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
        {readOnly && (
          <p className={s.sectionHint} style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 12 }}>
            <Eye size={15} /> Aperçu : les boutons sont inactifs.
          </p>
        )}
      </div>
        }
      />
    </>
  );
}
