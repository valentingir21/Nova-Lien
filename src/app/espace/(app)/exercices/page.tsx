import Image from "next/image";
import Link from "next/link";
import { CalendarRange, ChevronRight, Dog, Sparkles } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { env } from "@/lib/env";
import { dogPhotoUrl } from "@/lib/espace/data";
import { levelName, loadExercises } from "@/lib/espace/exercises";
import { addDays, fmtLong, fmtShort } from "@/lib/domain/dates";
import { encouragementFor, isPausedDay, pausedDaysBetween, summarySentence, summaryWeekStart, weekSummary } from "@/lib/domain/exercises";
import { Collapsible, EmptyState } from "@/components/private/ui";
import { TodayChecklist } from "@/components/private/exercises/Checklist";
import { WeekCard } from "@/components/private/exercises/WeekCard";
import { DayPlanPicker, PauseControl } from "@/components/private/exercises/ClientActions";
import s from "@/components/private/exercises/exercises.module.css";

export const metadata = { title: "Mes exercices" };

export default async function ExercisesPage() {
  const { duo, readOnly } = await getEspaceContext();
  const [photo, data] = await Promise.all([dogPhotoUrl(duo.photo_path), loadExercises(duo.id)]);
  const { today, exercises } = data;
  const current = exercises.filter((e) => e.status === "active");
  const pausedByAmandine = exercises.filter((e) => e.status === "paused");
  const done = exercises.filter((e) => e.status === "done");
  const activePause = data.pauses.find((p) => p.end_date >= today && p.start_date <= addDays(today, 60)) ?? null;
  const pauseNow = activePause && isPausedDay(today, [activePause]) ? activePause : null;
  const practiced = [...new Set(data.logs.map((l) => l.day))];
  const pausedDays = pausedDaysBetween(data.pauses, addDays(today, -400), addDays(today, 7));
  const weekStart = summaryWeekStart(today);
  const levelDays = data.milestones.filter((m) => m.kind === "level").map((m) => m.day);
  const summary = weekStart ? weekSummary(data.logs, levelDays, weekStart) : null;
  const weekly = current.filter((e) => e.type === "weekly");
  const logsLite = data.logs.filter((l) => l.day >= addDays(today, -7)).map((l) => ({ exercise_id: l.exercise_id, day: l.day, slot: l.slot, feeling: l.feeling }));

  return (
    <>
      {current.length === 0 && done.length === 0 ? (
        <EmptyState
          icon={Dog}
          title="Pas encore d'exercice"
          text={`Après votre prochaine séance, Amandine ajoutera ici les exercices à faire avec ${duo.name}, avec une fiche claire pour chacun.`}
        />
      ) : (
        <>
          {pauseNow && <PauseControl dogId={duo.id} dogName={duo.name} today={today} active={pauseNow} readOnly={readOnly} />}
          <TodayChecklist
            dogId={duo.id}
            dogName={duo.name}
            today={today}
            exercises={current}
            logs={logsLite}
            plans={data.plans}
            pauses={data.pauses}
            household={data.household}
            encouragement={encouragementFor(today, duo.name)}
            maxVideoMb={env.videoMaxMb}
            header={
              <div className={s.todayWho}>
                <span className={s.avatar}>{photo ? <Image src={photo} alt="" fill sizes="56px" /> : <Dog size={26} strokeWidth={1.4} />}</span>
                <div style={{ minWidth: 0 }}>
                  <p className={s.todayDate}>Aujourd&apos;hui, {fmtLong(today + "T12:00:00Z")}</p>
                  <h1 className={s.todayTitle}>Votre programme avec {duo.name}</h1>
                  <p className={s.todayLead}>Quelques minutes suffisent. Ce qui compte, c&apos;est la régularité.</p>
                </div>
              </div>
            }
          />

          {summary && summary.moments > 0 && (
            <section className={s.section} aria-labelledby="bilan">
              <div className={s.card} style={{ background: "var(--nl-sage-mist)", borderColor: "var(--nl-sage-soft)" }}>
                <p id="bilan" style={{ fontFamily: "var(--nl-font-display)", fontWeight: 650, fontSize: 17, display: "flex", gap: 8, alignItems: "center" }}>
                  <Sparkles size={18} strokeWidth={1.6} color="var(--nl-sage-deep)" /> {weekStart === addDays(today, -6) ? "Le bilan de votre semaine" : "Le bilan de la semaine passée"}
                </p>
                <div className={s.summary}>
                  <div>
                    <strong>{summary.moments}</strong>
                    <span>moments</span>
                  </div>
                  <div>
                    <strong>{summary.exercises}</strong>
                    <span>exercices</span>
                  </div>
                  <div>
                    <strong>{summary.newLevels}</strong>
                    <span>nouveau{summary.newLevels > 1 ? "x" : ""} niveau{summary.newLevels > 1 ? "x" : ""}</span>
                  </div>
                </div>
                <p className={s.sectionHint} style={{ color: "var(--nl-body)" }}>
                  {weekStart === addDays(today, -6) ? "Cette semaine" : "La semaine dernière"} : {summarySentence(summary, duo.name)}. Chaque moment compte, merci pour votre engagement.
                </p>
              </div>
            </section>
          )}

          <section className={s.section} aria-label="Ma semaine">
            <WeekCard dogId={duo.id} dogName={duo.name} today={today} practicedDays={practiced} pausedDays={pausedDays}>
              {!pauseNow && (
                <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <PauseControl dogId={duo.id} dogName={duo.name} today={today} active={null} readOnly={readOnly} />
                  {activePause && activePause.start_date > today && (
                    <span className={s.sectionHint}>
                      Pause prévue du {fmtShort(activePause.start_date + "T12:00:00Z")} au {fmtShort(activePause.end_date + "T12:00:00Z")}.
                    </span>
                  )}
                </div>
              )}
            </WeekCard>
          </section>

          {weekly.length > 0 && (
            <section className={s.section} aria-labelledby="organiser">
              <div className={s.sectionHead}>
                <h2 className={s.sectionTitle} id="organiser" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <CalendarRange size={19} strokeWidth={1.6} /> Organiser ma semaine
                </h2>
              </div>
              <div className={s.list}>
                {weekly.map((e) => (
                  <div key={e.id} className={s.card}>
                    <p className={s.cardTitle} style={{ marginBottom: 8 }}>
                      {e.title}
                    </p>
                    <DayPlanPicker exerciseId={e.id} dogId={duo.id} initial={data.plans[e.id] ?? []} target={e.target} readOnly={readOnly} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {pausedByAmandine.length > 0 && (
            <section className={s.section} aria-labelledby="enpause">
              <div className={s.sectionHead}>
                <h2 className={s.sectionTitle} id="enpause">
                  Mis en pause par Amandine
                </h2>
              </div>
              <div className={s.doneList}>
                {pausedByAmandine.map((e) => (
                  <Link key={e.id} href={`/espace/exercices/${e.id}`} className={s.doneItem}>
                    <div>
                      <p style={{ fontWeight: 650 }}>{e.title}</p>
                      <p>On le reprendra ensemble au bon moment.</p>
                    </div>
                    <ChevronRight size={18} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {done.length > 0 && (
            <section className={s.section}>
              <Collapsible title={`Exercices terminés (${done.length})`} hint="Leur historique complet, pour les refaire quand vous voulez">
                <div className={s.doneList}>
                  {done.map((e) => {
                    const days = new Set(data.logs.filter((l) => l.exercise_id === e.id).map((l) => l.day)).size;
                    const lvl = levelName(e);
                    return (
                      <Link key={e.id} href={`/espace/exercices/${e.id}`} className={s.doneItem}>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontWeight: 650 }}>{e.title}</p>
                          <p>
                            {days} jour{days > 1 ? "s" : ""} pratiqué{days > 1 ? "s" : ""}
                            {lvl ? ` · ${lvl}` : ""}
                            {e.closed_at ? ` · terminé le ${fmtShort(e.closed_at)}` : ""}
                          </p>
                        </div>
                        <ChevronRight size={18} />
                      </Link>
                    );
                  })}
                </div>
              </Collapsible>
            </section>
          )}
        </>
      )}
    </>
  );
}
