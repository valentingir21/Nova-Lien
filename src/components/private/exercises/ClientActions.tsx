"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CirclePause, Clock3, FileText, HelpCircle, Send, TrendingUp, Video } from "lucide-react";
import { addPause, createThread, endPause, markRepliesRead, setDayPlan } from "@/app/espace-client/exercise-actions";
import { WEEKDAYS } from "@/lib/domain/exercises";
import { Uploader } from "@/components/private/media/Uploader";
import { useToast } from "@/components/private/ui/Toast";
import { Sheet } from "./Sheet";
import s from "./exercises.module.css";

type Kind = "blocked" | "show" | "level_request";

/**
 * « Ça bloque », « Montrer à Amandine », « On est prêts pour le niveau suivant ».
 * Pas un chat en temps réel : le délai de réponse est affiché.
 */
export function HelpActions({
  exerciseId,
  dogId,
  readOnly,
  responseDelay,
  troubleshooting,
  canRequestLevel,
  levelPending,
  maxVideoMb,
}: {
  exerciseId: string;
  dogId: string;
  readOnly: boolean;
  responseDelay: string;
  troubleshooting: { id: string; title: string; description: string | null } | null;
  canRequestLevel: boolean;
  levelPending: boolean;
  maxVideoMb: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState<Kind | null>(null);
  const [readFirst, setReadFirst] = useState(false);
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<{ path: string; kind: "image" | "video" } | null>(null);
  const [pending, start] = useTransition();

  const close = () => {
    setOpen(null);
    setReadFirst(false);
    setBody("");
    setMedia(null);
  };
  const send = (kind: Kind) =>
    start(async () => {
      const res = await createThread({ exerciseId, dogId, kind, body, mediaPath: media?.path ?? null, mediaKind: media?.kind ?? null });
      if (!res.ok) return toast(res.error, "error");
      toast(kind === "level_request" ? "Demande envoyée à Amandine" : "Message envoyé à Amandine");
      close();
      router.refresh();
    });

  const disabled = readOnly;
  return (
    <>
      <div className={s.helpGrid}>
        <button type="button" className={s.helpBtn} onClick={() => setOpen("blocked")} disabled={disabled}>
          <HelpCircle size={24} strokeWidth={1.5} />
          <span>
            Ça bloque
            <small>Comprendre pourquoi, puis décrire ce qui se passe</small>
          </span>
        </button>
        <button type="button" className={s.helpBtn} onClick={() => setOpen("show")} disabled={disabled}>
          <Video size={24} strokeWidth={1.5} />
          <span>
            Montrer à Amandine
            <small>Envoyer une courte vidéo d&apos;une tentative</small>
          </span>
        </button>
        {canRequestLevel && (
          <button type="button" className={s.helpBtn} onClick={() => setOpen("level_request")} disabled={disabled || levelPending}>
            <TrendingUp size={24} strokeWidth={1.5} />
            <span>
              {levelPending ? "Demande de niveau en cours" : "Je pense qu'on est prêts pour le niveau suivant"}
              <small>{levelPending ? "Amandine regarde votre demande" : "C'est Amandine qui valide le passage"}</small>
            </span>
          </button>
        )}
      </div>
      <p className={s.delay}>
        <Clock3 size={15} strokeWidth={1.7} /> {responseDelay}
      </p>

      <Sheet open={open === "blocked"} onClose={close} label="Ça bloque">
        <h2 className={s.sheetTitle}>Ça bloque ? C&apos;est normal, et c&apos;est utile</h2>
        {!readFirst && troubleshooting ? (
          <>
            <p className={s.sheetText}>Avant d&apos;écrire à Amandine, jetez un œil à la fiche qui répond aux blocages les plus fréquents. Souvent, un petit ajustement suffit.</p>
            <Link href={`/espace-client/ressources?fiche=${troubleshooting.id}`} className={s.helpBtn} style={{ marginTop: 14, textDecoration: "none" }} target="_blank">
              <FileText size={24} strokeWidth={1.5} />
              <span>
                {troubleshooting.title}
                {troubleshooting.description && <small>{troubleshooting.description}</small>}
              </span>
            </Link>
            <div className={s.sheetActions}>
              <button type="button" className={s.primary} onClick={() => setReadFirst(true)}>
                J&apos;ai lu, je décris ce qui se passe
              </button>
            </div>
          </>
        ) : (
          <Form body={body} setBody={setBody} media={media} setMedia={setMedia} dogId={dogId} maxVideoMb={maxVideoMb} placeholder="Décrivez ce qui se passe : où, quand, comment réagit votre chien…" label="Décrivez ce qui se passe">
            <div className={s.sheetActions}>
              <button type="button" className={s.ghostBtn} onClick={close}>
                Annuler
              </button>
              <button type="button" className={s.primary} onClick={() => send("blocked")} disabled={pending || (!body.trim() && !media)}>
                <Send size={17} /> Envoyer à Amandine
              </button>
            </div>
            <p className={s.delay}>
              <Clock3 size={15} strokeWidth={1.7} /> {responseDelay}
            </p>
          </Form>
        )}
      </Sheet>

      <Sheet open={open === "show"} onClose={close} label="Montrer à Amandine">
        <h2 className={s.sheetTitle}>Montrer à Amandine</h2>
        <p className={s.sheetText}>Une courte vidéo (30 secondes suffisent) aide Amandine à voir ce que vous voyez.</p>
        <Form body={body} setBody={setBody} media={media} setMedia={setMedia} dogId={dogId} maxVideoMb={maxVideoMb} placeholder="Ce que vous aimeriez qu'elle regarde (facultatif)" label="Un mot pour accompagner la vidéo">
          <div className={s.sheetActions}>
            <button type="button" className={s.ghostBtn} onClick={close}>
              Annuler
            </button>
            <button type="button" className={s.primary} onClick={() => send("show")} disabled={pending || !media}>
              <Send size={17} /> Envoyer
            </button>
          </div>
        </Form>
      </Sheet>

      <Sheet open={open === "level_request"} onClose={close} label="Niveau suivant">
        <h2 className={s.sheetTitle}>Prêts pour le niveau suivant ?</h2>
        <p className={s.sheetText}>Amandine regardera vos derniers entraînements et vos ressentis. C&apos;est elle qui valide le passage : vous serez prévenu ici.</p>
        <label className={s.field}>
          Ce qui vous fait dire que c&apos;est le moment (facultatif)
          <textarea className={s.textarea} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder="Par exemple : il réussit 8 fois sur 10, même avec le voisin dans le jardin." />
        </label>
        <div className={s.sheetActions}>
          <button type="button" className={s.ghostBtn} onClick={close}>
            Annuler
          </button>
          <button type="button" className={s.primary} onClick={() => send("level_request")} disabled={pending}>
            <Send size={17} /> Envoyer la demande
          </button>
        </div>
      </Sheet>
    </>
  );
}

function Form({
  body,
  setBody,
  media,
  setMedia,
  dogId,
  maxVideoMb,
  placeholder,
  label,
  children,
}: {
  body: string;
  setBody: (v: string) => void;
  media: { path: string; kind: "image" | "video" } | null;
  setMedia: (v: { path: string; kind: "image" | "video" } | null) => void;
  dogId: string;
  maxVideoMb: number;
  placeholder: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <label className={s.field}>
        {label}
        <textarea className={s.textarea} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder={placeholder} />
      </label>
      <div className={s.field}>
        Photo ou courte vidéo
        {media ? (
          <p className={s.sectionHint} style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <Check size={15} /> {media.kind === "video" ? "Vidéo" : "Photo"} prête à l&apos;envoi.{" "}
            <button type="button" className={s.ghostBtn} style={{ minHeight: 36 }} onClick={() => setMedia(null)}>
              Retirer
            </button>
          </p>
        ) : (
          <Uploader
            bucket="media"
            prefix={`${dogId}/exercises`}
            accept="image/*,video/*"
            maxVideoMb={maxVideoMb}
            multiple={false}
            capture
            compact
            label="Ajouter une photo ou une vidéo"
            hint={`${maxVideoMb} Mo maximum pour une vidéo`}
            onUploaded={(u) => setMedia({ path: u.path, kind: u.kind === "video" ? "video" : "image" })}
          />
        )}
      </div>
      {children}
    </>
  );
}

/** Marque les réponses d'Amandine comme lues à l'ouverture de la fiche. */
export function MarkRepliesRead({ exerciseId, enabled }: { exerciseId: string; enabled: boolean }) {
  useEffect(() => {
    if (enabled) void markRepliesRead(exerciseId);
  }, [enabled, exerciseId]);
  return null;
}

/** Choix des jours pour un exercice « X fois par semaine ». */
export function DayPlanPicker({ exerciseId, dogId, initial, target, readOnly }: { exerciseId: string; dogId: string; initial: number[]; target: number; readOnly: boolean }) {
  const [days, setDays] = useState<number[]>(initial);
  const [, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const toggle = (d: number) => {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort();
    setDays(next);
    start(async () => {
      const res = await setDayPlan({ exerciseId, dogId, weekdays: next });
      if (!res.ok) toast(res.error, "error");
      else router.refresh();
    });
  };
  return (
    <div>
      <p className={s.sectionHint} style={{ marginBottom: 8 }}>
        Objectif : {target} fois par semaine. Choisissez vos jours, ils apparaîtront dans votre checklist.
      </p>
      <div className={s.chips} role="group" aria-label="Mes jours d'entraînement">
        {WEEKDAYS.map((d) => (
          <button key={d.value} type="button" className={`${s.chip} ${days.includes(d.value) ? s.chipOn : ""}`} aria-pressed={days.includes(d.value)} aria-label={d.label} onClick={() => toggle(d.value)} disabled={readOnly} style={{ minWidth: 48 }}>
            {d.label.slice(0, 3)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** « Mettre en pause » : dates et motif facultatif. Les jours en pause n'interrompent pas la série. */
export function PauseControl({
  dogId,
  dogName,
  today,
  active,
  readOnly,
}: {
  dogId: string;
  dogName: string;
  today: string;
  active: { id: string; start_date: string; end_date: string; reason: string | null } | null;
  readOnly: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [reason, setReason] = useState("");
  const [pending, run] = useTransition();
  const fmt = (d: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));

  if (active) {
    return (
      <div className={s.pauseBanner} role="status">
        <span>
          <strong>En pause</strong> jusqu&apos;au {fmt(active.end_date)}
          {active.reason ? ` (${active.reason})` : ""}. Votre série est préservée.
        </span>
        <button
          type="button"
          className={s.ghostBtn}
          disabled={readOnly || pending}
          onClick={() =>
            run(async () => {
              const res = await endPause(active.id);
              if (!res.ok) toast(res.error, "error");
              else {
                toast(`On reprend avec ${dogName} !`);
                router.refresh();
              }
            })
          }
        >
          Reprendre maintenant
        </button>
      </div>
    );
  }
  return (
    <>
      <button type="button" className={s.ghostBtn} onClick={() => setOpen(true)} disabled={readOnly}>
        <CirclePause size={17} strokeWidth={1.7} /> Mettre en pause
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Mettre en pause">
        <h2 className={s.sheetTitle}>Faire une pause</h2>
        <p className={s.sheetText}>Chien malade, vacances, chaleurs… La vie a ses imprévus. Les jours de pause n&apos;interrompent pas votre série, et Amandine le saura.</p>
        <div className={s.grid2} style={{ marginTop: 6 }}>
          <label className={s.field}>
            Du
            <input type="date" className={s.input} value={start} min={today} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className={s.field}>
            Au
            <input type="date" className={s.input} value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <div className={s.field}>
          Motif (facultatif)
          <div className={s.chips}>
            {["Chien malade", "Vacances", "Chaleurs", "Fatigue"].map((r) => (
              <button key={r} type="button" className={`${s.chip} ${reason === r ? s.chipOn : ""}`} onClick={() => setReason(reason === r ? "" : r)} aria-pressed={reason === r}>
                {r}
              </button>
            ))}
          </div>
          <input className={s.input} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Ou en quelques mots" aria-label="Motif" />
        </div>
        <div className={s.sheetActions}>
          <button type="button" className={s.ghostBtn} onClick={() => setOpen(false)}>
            Annuler
          </button>
          <button
            type="button"
            className={s.primary}
            disabled={pending}
            onClick={() =>
              run(async () => {
                const res = await addPause({ dogId, start, end, reason });
                if (!res.ok) return toast(res.error, "error");
                toast("Pause enregistrée. Prenez soin de vous deux.");
                setOpen(false);
                router.refresh();
              })
            }
          >
            Mettre en pause
          </button>
        </div>
      </Sheet>
    </>
  );
}
