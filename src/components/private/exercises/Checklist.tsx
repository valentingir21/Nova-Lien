"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Dumbbell, PawPrint } from "lucide-react";
import { todayPlan, type FreqType, type LogLite, type PauseLite, type TodayItem } from "@/lib/domain/exercises";
import { applyToLogs, newOpId } from "@/lib/offline/ops";
import type { ExerciseView } from "@/lib/espace/exercise-types";
import { levelName } from "@/lib/espace/exercise-types";
import { useExerciseSync } from "./SyncProvider";
import { Sheet } from "./Sheet";
import { GuidedSession } from "./Guided";
import { EquipmentList } from "./parts";
import { DoneByPicker, FeelingPicker } from "./Pickers";
import s from "./exercises.module.css";

export type ChecklistProps = {
  dogId: string;
  dogName: string;
  today: string;
  exercises: ExerciseView[];
  logs: LogLite[];
  plans: Record<string, number[]>;
  pauses: PauseLite[];
  household: string[];
  encouragement: string;
  /** Version courte pour l'accueil : coches seulement, pas de mode guidé. */
  compact?: boolean;
  /** Contenu de gauche de l'en-tête « Aujourd'hui » (rendu serveur). */
  header?: React.ReactNode;
  maxVideoMb?: number;
};

export function useTodayPlan(p: Pick<ChecklistProps, "dogId" | "today" | "exercises" | "logs" | "plans" | "pauses">) {
  const { pending } = useExerciseSync();
  return useMemo(() => {
    const mine = pending.filter((o) => o.dogId === p.dogId);
    const logs = applyToLogs(p.logs, mine);
    const exLite = p.exercises.map((e) => ({ id: e.id, frequency_type: e.type, frequency_target: e.target, status: e.status, start_date: e.start_date, end_date: e.end_date }));
    return { plan: todayPlan({ exercises: exLite, logs, today: p.today, pauses: p.pauses, plans: p.plans }), logs, mine };
  }, [pending, p.dogId, p.logs, p.exercises, p.today, p.pauses, p.plans]);
}

/** Anneau doux : « 2 moments sur 3 ». */
export function TodayRing({ done, total, paused }: { done: number; total: number; paused?: boolean }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.min(1, done / total) : 0;
  const label = paused ? "En pause aujourd'hui" : total === 0 ? "Rien de prévu aujourd'hui" : `${done} moment${done > 1 ? "s" : ""} sur ${total} aujourd'hui`;
  return (
    <div className={s.ring} role="img" aria-label={label}>
      <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r={r} fill="none" stroke="var(--nl-surface)" strokeWidth="9" />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="var(--nl-sage)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * ratio} ${c}`}
          transform="rotate(-90 48 48)"
          style={{ transition: "stroke-dasharray 0.7s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <span className={s.ringLabel} aria-hidden="true">
        {paused ? (
          <span className={s.ringSub}>En pause</span>
        ) : total === 0 ? (
          <PawPrint size={26} strokeWidth={1.5} color="var(--nl-sage-deep)" />
        ) : (
          <>
            <span className={s.ringValue}>
              {done}/{total}
            </span>
            <span className={s.ringSub}>moments</span>
          </>
        )}
      </span>
    </div>
  );
}

/** Grande case à cocher : une empreinte se pose. */
function SlotCheck({ on, label, aria, disabled, onToggle, small }: { on: boolean; label: string; aria: string; disabled?: boolean; onToggle: () => void; small?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <button type="button" className={`${s.check} ${on ? s.checkOn : ""} ${small ? s.checkSm : ""}`} aria-pressed={on} aria-label={aria} onClick={onToggle} disabled={disabled}>
      <span className={s.checkIcon}>
        <AnimatePresence initial={false} mode="popLayout">
          {on ? (
            <motion.span
              key="on"
              initial={reduce ? { opacity: 0 } : { scale: 1.7, rotate: -25, opacity: 0, y: -8 }}
              animate={{ scale: 1, rotate: -12, opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 18 }}
              style={{ display: "inline-flex" }}
            >
              <PawPrint size={24} strokeWidth={1.7} fill="currentColor" fillOpacity={0.3} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: "inline-flex" }}>
              <PawPrint size={22} strokeWidth={1.4} aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {label}
    </button>
  );
}

/** Micro-animation quand tout est fait : l'empreinte se pose, un léger halo. */
function Celebration({ text, animate }: { text: string; animate: boolean }) {
  const reduce = useReducedMotion();
  const play = animate && !reduce;
  return (
    <motion.div className={s.celebrate} role="status" initial={play ? { opacity: 0, y: 10 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <span className={s.celebratePaw} aria-hidden="true">
        {play && <motion.span className={s.halo} initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 1.4, ease: "easeOut" }} />}
        <motion.span
          initial={play ? { scale: 1.8, rotate: -30, opacity: 0, y: -14 } : false}
          animate={{ scale: 1, rotate: -12, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: play ? 0.15 : 0 }}
          style={{ display: "inline-flex" }}
        >
          <PawPrint size={40} strokeWidth={1.4} fill="#fff" fillOpacity={0.25} />
        </motion.span>
      </span>
      <p>{text}</p>
    </motion.div>
  );
}

/** Checklist du jour : cartes « à faire » d'abord, puis « fait » (repliées). */
export function TodayChecklist(props: ChecklistProps) {
  const { dogId, dogName, today, exercises, household, encouragement, compact } = props;
  const { push, readOnly } = useExerciseSync();
  const { plan, logs } = useTodayPlan(props);
  const byId = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);
  const [justDone, setJustDone] = useState(false);
  const prevAll = useRef(plan.allDone);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [lastOp, setLastOp] = useState<{ exerciseId: string; op: string; doneBy: string | null } | null>(null);
  const [guided, setGuided] = useState<string | null>(null);
  const [situation, setSituation] = useState<string | null>(null);

  useEffect(() => {
    if (plan.allDone && !prevAll.current) setJustDone(true);
    prevAll.current = plan.allDone;
  }, [plan.allDone]);

  const toggle = (item: TodayItem, slot: number, on: boolean) => {
    const ex = byId.get(item.exerciseId)!;
    const op = newOpId();
    if (on) {
      push({ kind: "unlog", op, exerciseId: ex.id, dogId, day: today, slot });
      setLastOp(null);
    } else {
      push({ kind: "log", op, exerciseId: ex.id, dogId, day: today, slot, source: item.type === "walk" ? "walk" : "check" });
      setLastOp({ exerciseId: ex.id, op, doneBy: null });
    }
  };

  const setDoneBy = (v: string | null) => {
    if (!lastOp) return;
    const ex = byId.get(lastOp.exerciseId)!;
    push({ kind: "patch", op: newOpId(), targetOp: lastOp.op, exerciseId: ex.id, dogId, day: today, slot: null, doneBy: v ?? "" });
    setLastOp({ ...lastOp, doneBy: v });
  };

  const situations = plan.situations.map((x) => ({ ...x, ex: byId.get(x.exerciseId)! })).filter((x) => x.ex);
  const guidedEx = guided ? byId.get(guided) : null;
  const sitEx = situation ? byId.get(situation) : null;

  return (
    <>
      {props.header && (
        <div className={s.today}>
          {props.header}
          <TodayRing done={plan.done} total={plan.total} paused={plan.paused} />
        </div>
      )}

      {plan.allDone && !compact && <Celebration text={encouragement} animate={justDone} />}

      <div className={s.list} style={plan.allDone && !compact ? { marginTop: 12 } : undefined}>
        {plan.items.length === 0 && (
          <div className={s.card}>
            <p style={{ fontWeight: 650 }}>Rien de prévu dans la checklist aujourd&apos;hui</p>
            <p className={s.sectionHint} style={{ marginTop: 4 }}>
              {situations.length ? "Vos exercices « en situation » restent disponibles juste en dessous." : `Profitez simplement de ${dogName}.`}
            </p>
          </div>
        )}
        {plan.items.map((item) => {
          const ex = byId.get(item.exerciseId);
          if (!ex) return null;
          const allDone = item.slots.every((x) => x.done);
          const open = !allDone || expanded.has(ex.id) || compact;
          const level = levelName(ex);
          if (!open) {
            return (
              <div key={ex.id} className={`${s.card} ${s.cardDone}`}>
                <button
                  type="button"
                  className={s.collapsedDone}
                  style={{ width: "100%", background: "none", border: 0, padding: 0, cursor: "pointer", minHeight: 44 }}
                  onClick={() => setExpanded(new Set(expanded).add(ex.id))}
                  aria-expanded={false}
                >
                  <span className={s.collapsedTitle}>
                    <span className={s.doneTick}>
                      <Check size={16} strokeWidth={2.6} />
                    </span>
                    <span>{ex.title}</span>
                  </span>
                  <ChevronDown size={18} strokeWidth={1.8} color="var(--nl-muted)" aria-label="Déplier" />
                </button>
              </div>
            );
          }
          return (
            <div key={ex.id} className={`${s.card} ${allDone ? s.cardDone : ""}`}>
              <div className={s.cardHead}>
                <div style={{ minWidth: 0 }}>
                  <Link href={`/espace-client/exercices/${ex.id}`} className={s.cardTitle}>
                    {ex.title}
                  </Link>
                  <div className={s.meta}>
                    {level && <span className={s.levelPill}>{level}</span>}
                    <span>{ex.frequency}</span>
                    {ex.duration && <span>{ex.duration}</span>}
                  </div>
                  {item.week && (
                    <p className={s.weekGoal}>
                      Objectif de la semaine : {item.week.done} sur {item.week.target}
                      {!item.week.planned && item.week.done < item.week.target ? " · à placer quand vous voulez" : ""}
                    </p>
                  )}
                </div>
              </div>
              {!compact && ex.template?.equipment?.length ? <EquipmentList items={ex.template.equipment} /> : null}
              <div className={s.slots}>
                {item.slots.map((sl) => (
                  <SlotCheck
                    key={sl.slot}
                    on={sl.done}
                    label={sl.done ? (item.slots.length > 1 ? `${sl.label} : fait` : "Fait") : sl.label}
                    aria={`${ex.title}, ${sl.label} : ${sl.done ? "fait, décocher" : "cocher"}`}
                    disabled={readOnly || plan.paused}
                    small={item.slots.length > 2}
                    onToggle={() => toggle(item, sl.slot, sl.done)}
                  />
                ))}
                {!compact && !allDone && (
                  <button type="button" className={s.train} onClick={() => setGuided(ex.id)} disabled={readOnly}>
                    <Dumbbell size={18} strokeWidth={1.7} /> Je m&apos;entraîne
                  </button>
                )}
              </div>
              {lastOp?.exerciseId === ex.id && household.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <p className={s.sectionHint} style={{ marginBottom: 6 }}>
                    Fait par (facultatif)
                  </p>
                  <DoneByPicker household={household} value={lastOp.doneBy} onChange={setDoneBy} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!compact && situations.length > 0 && (
        <section className={s.section} aria-labelledby="situations">
          <div className={s.sectionHead}>
            <h2 className={s.sectionTitle} id="situations">
              À appliquer quand la situation se présente
            </h2>
          </div>
          <div className={s.list}>
            {situations.map(({ ex, total, thisWeek }) => {
              return (
                <div key={ex.id} className={`${s.card} ${s.situation}`}>
                  <div>
                    <Link href={`/espace-client/exercices/${ex.id}`} className={s.cardTitle}>
                      {ex.title}
                    </Link>
                    {ex.instructions && <p className={s.sectionHint} style={{ marginTop: 4 }}>{ex.instructions.split("\n")[0]}</p>}
                  </div>
                  <p className={s.counter}>
                    <strong>{thisWeek}</strong> fois cette semaine · {total} au total
                  </p>
                  <div className={s.cardActions} style={{ marginTop: 0 }}>
                    <button type="button" className={s.train} onClick={() => setSituation(ex.id)} disabled={readOnly || plan.paused}>
                      <PawPrint size={18} strokeWidth={1.7} /> J&apos;ai pu l&apos;appliquer
                    </button>
                    <Link href={`/espace-client/exercices/${ex.id}`} className={s.ghostBtn}>
                      Revoir la fiche
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {guidedEx && <GuidedSession exercise={guidedEx} dogId={dogId} dogName={dogName} today={today} household={household} logs={logs} maxVideoMb={props.maxVideoMb} onClose={() => setGuided(null)} />}
      <SituationSheet ex={sitEx ?? null} dogId={dogId} today={today} household={household} onClose={() => setSituation(null)} />
    </>
  );
}

/** « J'ai pu l'appliquer » : compteur + ressenti, sans obligation quotidienne. */
function SituationSheet({ ex, dogId, today, household, onClose }: { ex: ExerciseView | null; dogId: string; today: string; household: string[]; onClose: () => void }) {
  const { push } = useExerciseSync();
  const [feeling, setFeeling] = useState<"easy" | "mixed" | "hard" | null>(null);
  const [note, setNote] = useState("");
  const [doneBy, setDoneBy] = useState<string | null>(null);
  const close = () => {
    setFeeling(null);
    setNote("");
    setDoneBy(null);
    onClose();
  };
  const save = () => {
    if (!ex) return;
    push({ kind: "log", op: newOpId(), exerciseId: ex.id, dogId, day: today, slot: null, source: "situation", feeling, note: note.trim() || null, doneBy });
    close();
  };
  return (
    <Sheet open={!!ex} onClose={close} label="J'ai pu l'appliquer">
      {ex && (
        <>
          <h2 className={s.sheetTitle}>{ex.title}</h2>
          <p className={s.sheetText}>Bravo d&apos;avoir saisi l&apos;occasion. Comment ça s&apos;est passé ?</p>
          <div style={{ marginTop: 14 }}>
            <FeelingPicker value={feeling} onChange={setFeeling} />
          </div>
          <label className={s.field}>
            Une remarque ? (facultatif)
            <textarea className={s.textarea} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="Ce qui a aidé, ce qui était plus difficile…" />
          </label>
          {household.length > 0 && (
            <div className={s.field}>
              Fait par (facultatif)
              <DoneByPicker household={household} value={doneBy} onChange={setDoneBy} />
            </div>
          )}
          <div className={s.sheetActions}>
            <button type="button" className={s.ghostBtn} onClick={close}>
              Annuler
            </button>
            <button type="button" className={s.primary} onClick={save}>
              <Check size={18} /> C&apos;est noté
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export type { FreqType };
