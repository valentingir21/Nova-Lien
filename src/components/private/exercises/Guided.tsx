"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Lightbulb, OctagonPause, Pause, PawPrint, Play, RotateCcw, Target, X } from "lucide-react";
import type { LogLite } from "@/lib/domain/exercises";
import type { ExerciseView } from "@/lib/espace/exercise-types";
import { levelName } from "@/lib/espace/exercise-types";
import { newOpId } from "@/lib/offline/ops";
import { attachLogMedia } from "@/app/espace-client/exercise-actions";
import { Uploader } from "@/components/private/media/Uploader";
import { useToast } from "@/components/private/ui/Toast";
import { useExerciseSync } from "./SyncProvider";
import { DoneByPicker, FeelingPicker } from "./Pickers";
import { MediaPlayer } from "./MediaPlayer";
import { EquipmentList } from "./parts";
import s from "./exercises.module.css";

type Screen = { kind: "before" } | { kind: "media" } | { kind: "step"; index: number } | { kind: "reminders" } | { kind: "after" } | { kind: "thanks" };

/** Garde l'écran allumé pendant l'entraînement (si le navigateur le permet). */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        /* refusé ou non pris en charge : dégradation silencieuse */
      }
    };
    void request();
    const onVis = () => {
      if (document.visibilityState === "visible" && !cancelled) void request();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

function Timer({ minutes }: { minutes: number }) {
  const total = Math.max(1, minutes) * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setRunning(false);
          try {
            navigator.vibrate?.([180, 80, 180]);
          } catch {
            /* vibration indisponible */
          }
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className={s.timer}>
      <div>
        <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.8 }}>{left === 0 ? "Temps écoulé" : "Minuteur"}</p>
        <p className={s.timerValue} aria-live="off">
          {mm}:{ss}
        </p>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className={s.timerBtn} onClick={() => (left === 0 ? (setLeft(total), setRunning(true)) : setRunning(!running))}>
          {running ? <Pause size={18} /> : <Play size={18} />} {running ? "Pause" : left < total && left > 0 ? "Reprendre" : "Démarrer"}
        </button>
        <button type="button" className={`${s.timerBtn} ${s.timerGhost}`} onClick={() => (setRunning(false), setLeft(total))} aria-label="Remettre le minuteur à zéro">
          <RotateCcw size={18} />
        </button>
      </div>
    </div>
  );
}

/**
 * Mode « Je m'entraîne » : plein écran, une étape par écran, gros boutons,
 * minuteur, écran maintenu allumé. Coche automatique à la fin, puis ressenti.
 */
export function GuidedSession({
  exercise: ex,
  dogId,
  dogName,
  today,
  household,
  logs,
  maxVideoMb = 50,
  onClose,
}: {
  exercise: ExerciseView;
  dogId: string;
  dogName: string;
  today: string;
  household: string[];
  logs: LogLite[];
  maxVideoMb?: number;
  onClose: () => void;
}) {
  const { push, flushNow, online } = useExerciseSync();
  const toast = useToast();
  const t = ex.template;
  const steps = useMemo(() => {
    const list: { body: string; tip: string | null; media?: import("@/lib/espace/exercise-types").MediaView | null }[] = t?.steps?.length ? t.steps : ex.instructions ? [{ body: ex.instructions, tip: null }] : [];
    return list;
  }, [t, ex.instructions]);
  const screens = useMemo<Screen[]>(() => {
    const out: Screen[] = [{ kind: "before" }];
    if (ex.media.some((m) => m.kind === "video" || m.kind === "link" || m.kind === "image")) out.push({ kind: "media" });
    steps.forEach((_, i) => out.push({ kind: "step", index: i }));
    if (t?.success || t?.stopIf || t?.stress) out.push({ kind: "reminders" });
    out.push({ kind: "after" }, { kind: "thanks" });
    return out;
  }, [ex.media, steps, t]);
  const [i, setI] = useState(0);
  const [prepared, setPrepared] = useState<Set<string>>(new Set());
  const [feeling, setFeeling] = useState<"easy" | "mixed" | "hard" | null>(null);
  const [note, setNote] = useState("");
  const [doneBy, setDoneBy] = useState<string | null>(null);
  const [attached, setAttached] = useState(false);
  const opRef = useRef<string | null>(null);
  const screen = screens[i];
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  useWakeLock(true);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  /** Coche automatique en arrivant sur « Après » (une seule fois). */
  const autoCheck = useCallback(() => {
    if (opRef.current) return;
    const op = newOpId();
    opRef.current = op;
    let slot: number | null = null;
    if (ex.type === "daily" || ex.type === "walk" || ex.type === "weekly") {
      const target = ex.type === "weekly" ? 1 : Math.max(1, ex.target);
      for (let n = 1; n <= target; n++) {
        if (!logs.some((l) => l.exercise_id === ex.id && l.day === today && l.slot === n)) {
          slot = n;
          break;
        }
      }
    }
    push({ kind: "log", op, exerciseId: ex.id, dogId, day: today, slot, source: ex.type === "situation" ? "situation" : "guided" });
  }, [dogId, ex.id, ex.target, ex.type, logs, push, today]);

  const go = (n: number) => {
    const next = Math.max(0, Math.min(screens.length - 1, n));
    if (screens[next].kind === "after") autoCheck();
    if (screen.kind === "after" && next > i && opRef.current) {
      push({ kind: "patch", op: newOpId(), targetOp: opRef.current, exerciseId: ex.id, dogId, day: today, slot: null, feeling, note: note.trim() || null, doneBy });
    }
    setI(next);
    document.getElementById("guided-body")?.scrollTo({ top: 0 });
  };

  const stepCount = steps.length;
  const level = levelName(ex);
  const content = (
    <div className={s.guided} role="dialog" aria-modal="true" aria-label={`Je m'entraîne : ${ex.title}`}>
      <div className={s.guidedTop}>
        <button type="button" className={s.guidedClose} onClick={onClose} aria-label="Quitter le mode entraînement">
          <X size={22} />
        </button>
        <div className={s.guidedName}>
          <p>{screen.kind === "step" ? `Étape ${screen.index + 1} sur ${stepCount}` : screen.kind === "before" ? "Avant de commencer" : screen.kind === "after" || screen.kind === "thanks" ? "Après" : "Pendant"}</p>
          <p>{ex.title}</p>
        </div>
      </div>
      <div className={s.progress} aria-hidden="true">
        {screens.map((_, n) => (
          <span key={n} className={n <= i ? s.progressOn : undefined} />
        ))}
      </div>

      <div className={s.guidedBody} id="guided-body">
        {/* Le minuteur reste monté pendant toutes les étapes : il ne repart pas à zéro en changeant d'écran. */}
        {ex.durationMinutes ? (
          <div hidden={screen.kind !== "step"}>
            <Timer minutes={ex.durationMinutes} />
          </div>
        ) : null}
        {screen.kind === "before" && (
          <div style={{ display: "grid", gap: 14 }}>
            {level && <span className={s.levelPill} style={{ justifySelf: "start" }}>{level}</span>}
            <div className={s.box}>
              <h3>
                <Target size={17} strokeWidth={1.7} /> L&apos;objectif
              </h3>
              <p>{t?.objective || ex.instructions || `Un moment d'entraînement tranquille avec ${dogName}.`}</p>
            </div>
            {t?.equipment?.length ? (
              <div>
                <h3 style={{ fontSize: 16 }}>À préparer</h3>
                <div className={s.checklist}>
                  {t.equipment.map((e) => {
                    const on = prepared.has(e);
                    return (
                      <button
                        key={e}
                        type="button"
                        className={`${s.checkRow} ${on ? s.checkRowOn : ""}`}
                        aria-pressed={on}
                        onClick={() => {
                          const n = new Set(prepared);
                          if (on) n.delete(e);
                          else n.add(e);
                          setPrepared(n);
                        }}
                      >
                        <span className={s.checkBox}>{on && <Check size={15} strokeWidth={3} />}</span>
                        <EquipmentList items={[e]} />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {t?.setup && (
              <div className={s.tip}>
                <Lightbulb size={18} strokeWidth={1.6} />
                <span style={{ whiteSpace: "pre-line" }}>{t.setup}</span>
              </div>
            )}
            {ex.instructions && t && (
              <div className={s.box}>
                <h3>La consigne d&apos;Amandine pour vous</h3>
                <p>{ex.instructions}</p>
              </div>
            )}
          </div>
        )}

        {screen.kind === "media" && (
          <div>
            <h2 style={{ fontSize: 20, marginBottom: 12 }}>La démonstration</h2>
            <MediaPlayer items={ex.media} />
            <p className={s.sectionHint}>Regardez une fois, puis passez aux étapes.</p>
          </div>
        )}

        {screen.kind === "step" && (
          <div>
            {steps[screen.index].media && (
              <div style={{ marginBottom: 14 }}>
                <MediaPlayer items={[steps[screen.index].media!]} />
              </div>
            )}
            <span className={s.stepNum}>{screen.index + 1}</span>
            <p className={s.stepText}>{steps[screen.index].body}</p>
            {steps[screen.index].tip && (
              <div className={s.tip}>
                <Lightbulb size={18} strokeWidth={1.6} />
                <span>{steps[screen.index].tip}</span>
              </div>
            )}
          </div>
        )}

        {screen.kind === "reminders" && (
          <div style={{ display: "grid", gap: 12 }}>
            {t?.success && (
              <div className={`${s.box} ${s.boxSuccess}`}>
                <h3>
                  <CircleCheck size={18} strokeWidth={1.7} color="var(--nl-sage-deep)" /> C&apos;est réussi quand…
                </h3>
                <p>{t.success}</p>
              </div>
            )}
            {(t?.stopIf || t?.stress) && (
              <div className={`${s.box} ${s.boxStop}`}>
                <h3>
                  <OctagonPause size={18} strokeWidth={1.7} /> Arrêtez et reprenez plus tard si…
                </h3>
                <p>{[t?.stopIf, t?.stress].filter(Boolean).join("\n\n")}</p>
              </div>
            )}
          </div>
        )}

        {screen.kind === "after" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div className={s.celebrate} style={{ padding: 14 }}>
              <PawPrint size={28} strokeWidth={1.5} />
              <p>
                <strong>C&apos;est coché.</strong> Merci pour ce moment avec {dogName}.
              </p>
            </div>
            <div>
              <h2 style={{ fontSize: 20, marginBottom: 10 }}>Comment ça s&apos;est passé ?</h2>
              <FeelingPicker value={feeling} onChange={setFeeling} />
            </div>
            <label className={s.field} style={{ marginTop: 0 }}>
              Une note pour Amandine (facultatif)
              <textarea className={s.textarea} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="Ce qui a aidé, ce qui a coincé…" />
            </label>
            {household.length > 0 && (
              <div className={s.field} style={{ marginTop: 0 }}>
                Fait par (facultatif)
                <DoneByPicker household={household} value={doneBy} onChange={setDoneBy} />
              </div>
            )}
            <div className={s.field} style={{ marginTop: 0 }}>
              Une photo ou une courte vidéo (facultatif)
              {attached ? (
                <p className={s.sectionHint}>
                  <Check size={14} /> Fichier ajouté.
                </p>
              ) : online ? (
                <Uploader
                  bucket="media"
                  prefix={`${dogId}/exercises`}
                  accept="image/*,video/*"
                  maxVideoMb={maxVideoMb}
                  multiple={false}
                  capture
                  compact
                  label="Ajouter une photo ou une vidéo"
                  onUploaded={async (u) => {
                    const ok = await flushNow();
                    if (!ok || !opRef.current) {
                      toast("La coche n'est pas encore synchronisée, réessayez dans un instant.", "error");
                      return;
                    }
                    const res = await attachLogMedia({ op: opRef.current, dogId, path: u.path, kind: u.kind === "video" ? "video" : "image" });
                    if (!res.ok) toast(res.error, "error");
                    else setAttached(true);
                  }}
                />
              ) : (
                <p className={s.sectionHint}>Vous pourrez ajouter une photo ou une vidéo quand vous aurez du réseau.</p>
              )}
            </div>
          </div>
        )}

        {screen.kind === "thanks" && (
          <div style={{ display: "grid", gap: 14, textAlign: "center", paddingTop: 30 }}>
            <span style={{ margin: "0 auto", color: "var(--nl-sage-deep)" }}>
              <PawPrint size={56} strokeWidth={1.3} />
            </span>
            <h2 style={{ fontSize: 24 }}>Bravo à vous deux</h2>
            <p className={s.sheetText}>Votre ressenti est enregistré. Amandine le retrouvera avant votre prochaine séance.</p>
          </div>
        )}
      </div>

      <div className={s.guidedBottom}>
        {screen.kind === "thanks" ? (
          <>
            <span />
            <button type="button" className={`${s.navBtn} ${s.navNext}`} onClick={onClose}>
              Terminer
            </button>
          </>
        ) : (
          <>
            <button type="button" className={s.navBtn} onClick={() => go(i - 1)} disabled={i === 0 || screen.kind === "after"}>
              <ChevronLeft size={20} /> Précédent
            </button>
            <button type="button" className={`${s.navBtn} ${s.navNext}`} onClick={() => go(i + 1)}>
              {screens[i + 1]?.kind === "after" ? "J'ai terminé" : screen.kind === "after" ? "Enregistrer" : "Suivant"} <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>
    </div>
  );
  return mounted ? createPortal(content, document.querySelector(".nl-private") ?? document.body) : null;
}
