"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Check, CloudOff, Loader2 } from "lucide-react";
import { Dictation } from "./Dictation";
import { saveField } from "@/app/actions/autosave";
import type { FieldTarget } from "@/lib/schemas/fields";
import type { Option } from "@/lib/schemas/options";
import { fmtStamp } from "@/lib/domain/dates";
import s from "./fields.module.css";

/* -------------------------------------------------------------------------- */
/* Portée d'autosave : affiche « Modifié par X, le … » pour un groupe de champs */
type Stamp = { at: string | null; by: string | null };
const ScopeCtx = createContext<{ stamp: Stamp; setStamp: (s: Stamp) => void; readOnly: boolean } | null>(null);

export function AutosaveScope({
  initialAt,
  initialBy,
  readOnly = false,
  children,
  showStamp = true,
}: {
  initialAt?: string | null;
  initialBy?: string | null;
  readOnly?: boolean;
  children: React.ReactNode;
  showStamp?: boolean;
}) {
  const [stamp, setStamp] = useState<Stamp>({ at: initialAt ?? null, by: initialBy ?? null });
  return (
    <ScopeCtx.Provider value={{ stamp, setStamp, readOnly }}>
      {children}
      {showStamp && stamp.at && (
        <p className={s.edited} style={{ marginTop: 14 }}>
          Modifié{stamp.by ? ` par ${stamp.by}` : ""}, le {fmtStamp(stamp.at)}
        </p>
      )}
    </ScopeCtx.Provider>
  );
}

export function EditedStamp() {
  const ctx = useContext(ScopeCtx);
  if (!ctx?.stamp.at) return null;
  return (
    <span className={s.edited}>
      Modifié{ctx.stamp.by ? ` par ${ctx.stamp.by}` : ""}, le {fmtStamp(ctx.stamp.at)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
type Status = "idle" | "saving" | "saved" | "error" | "offline";

/** Hook de sauvegarde : debounce, sauvegarde immédiate au blur, reprise hors-ligne. */
export function useAutosave<T>(target: FieldTarget, initial: T, delay = 800) {
  const scope = useContext(ScopeCtx);
  const [value, setValue] = useState<T>(initial);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<{ v: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSaved = useRef<T>(initial);
  const inFlight = useRef(false);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const p = pending.current;
    if (!p) return;
    if (inFlight.current) {
      // Une sauvegarde est déjà en cours : on reprogramme.
      timer.current = setTimeout(() => void flushRef.current(), 250);
      return;
    }
    if (JSON.stringify(p.v) === JSON.stringify(lastSaved.current)) {
      pending.current = null;
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      return;
    }
    pending.current = null;
    inFlight.current = true;
    setStatus("saving");
    try {
      const res = await saveField(target, p.v);
      if (res.ok) {
        lastSaved.current = p.v;
        setStatus("saved");
        setError(null);
        scope?.setStamp({ at: res.at, by: res.by });
      } else {
        pending.current = pending.current ?? p;
        setStatus("error");
        setError(res.error);
      }
    } catch {
      pending.current = pending.current ?? p;
      setStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error");
      setError("Connexion interrompue.");
    } finally {
      inFlight.current = false;
    }
  }, [target, scope]);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const change = useCallback(
    (v: T, immediate = false) => {
      setValue(v);
      pending.current = { v };
      setStatus("idle");
      if (timer.current) clearTimeout(timer.current);
      if (immediate) void flush();
      else timer.current = setTimeout(() => void flush(), delay);
    },
    [delay, flush],
  );

  // Reprise automatique quand la connexion revient.
  useEffect(() => {
    const onOnline = () => {
      if (pending.current) void flush();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [flush]);

  // Sauvegarde si l'utilisateur quitte la page avec un champ en attente.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && pending.current) void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  // Efface « Enregistré » après quelques secondes.
  useEffect(() => {
    if (status !== "saved") return;
    const t = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(t);
  }, [status]);

  return { value, change, flush, status, error, readOnly: scope?.readOnly ?? false };
}

export function SaveStatus({ status, error, onRetry }: { status: Status; error?: string | null; onRetry: () => void }) {
  return (
    <span className={`${s.status} ${status === "saved" ? s.statusSaved : ""} ${status === "error" ? s.statusError : ""}`} aria-live="polite">
      {status === "saving" && (
        <>
          <Loader2 size={12} strokeWidth={2} className="nl-spin" aria-hidden="true" /> Enregistrement…
        </>
      )}
      {status === "saved" && (
        <>
          <Check size={12} strokeWidth={2.2} aria-hidden="true" /> Enregistré
        </>
      )}
      {status === "offline" && (
        <>
          <CloudOff size={12} strokeWidth={2} aria-hidden="true" /> Hors connexion, enregistrement à la reprise
        </>
      )}
      {status === "error" && (
        <>
          {error ?? "Erreur"}{" "}
          <button type="button" className={s.retry} onClick={onRetry}>
            Réessayer
          </button>
        </>
      )}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
type Common = {
  target: FieldTarget;
  label: string;
  hint?: string;
  full?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  /** Libellé lu par les lecteurs d'écran mais masqué (cellules de tableau). */
  hideLabel?: boolean;
};

function Shell({
  id,
  label,
  hint,
  full,
  status,
  error,
  onRetry,
  children,
  as = "label",
  hideLabel,
}: {
  id: string;
  label: string;
  hint?: string;
  full?: boolean;
  status: Status;
  error: string | null;
  onRetry: () => void;
  children: React.ReactNode;
  as?: "label" | "legend";
  hideLabel?: boolean;
}) {
  const head = (
    <div className={s.head}>
      {as === "label" ? (
        <label htmlFor={id} className={hideLabel ? "nl-visually-hidden" : s.label}>
          {label}
        </label>
      ) : (
        <span className={s.label} id={id}>
          {label}
        </span>
      )}
      <SaveStatus status={status} error={error} onRetry={onRetry} />
    </div>
  );
  return (
    <div className={`${s.field} ${full ? s.full : ""}`} role={as === "legend" ? "group" : undefined} aria-labelledby={as === "legend" ? id : undefined}>
      {head}
      {hint && <span className={s.hint}>{hint}</span>}
      {children}
    </div>
  );
}

function ReadOnlyValue({ value }: { value: string | null | undefined }) {
  return value ? <p className={s.readValue}>{value}</p> : <p className={`${s.readValue} ${s.readEmpty}`}>Non renseigné</p>;
}

/* Texte, zone de texte, date, nombre ------------------------------------------------ */
export function TextField({
  initial,
  multiline,
  type = "text",
  rows = 4,
  dictation,
  ...p
}: Common & { initial: string | null; multiline?: boolean; type?: "text" | "date" | "email" | "tel" | "url"; rows?: number; /** Bouton micro (dictée vocale) sur les champs longs. */ dictation?: boolean }) {
  const id = useId();
  const a = useAutosave<string>(p.target, initial ?? "");
  const ro = p.readOnly || a.readOnly;
  return (
    <Shell id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full ?? multiline} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      {ro ? (
        <ReadOnlyValue value={type === "date" && a.value ? new Date(a.value + "T12:00:00Z").toLocaleDateString("fr-FR") : a.value} />
      ) : multiline ? (
        <div className={dictation ? s.withMic : undefined}>
          <textarea
            id={id}
            className={s.input}
            value={a.value}
            rows={rows}
            placeholder={p.placeholder}
            onChange={(e) => a.change(e.target.value)}
            onBlur={() => void a.flush()}
          />
          {dictation && (
            <Dictation
              label={p.label}
              onText={(t) => {
                const next = a.value ? `${a.value.replace(/\s+$/, "")} ${t}` : t;
                a.change(next);
                void a.flush();
              }}
            />
          )}
        </div>
      ) : (
        <input
          id={id}
          className={s.input}
          type={type}
          value={a.value}
          placeholder={p.placeholder}
          onChange={(e) => a.change(e.target.value, type === "date")}
          onBlur={() => void a.flush()}
        />
      )}
    </Shell>
  );
}

export function NumberField({
  initial,
  min,
  max,
  euros,
  ...p
}: Common & { initial: number | null; min?: number; max?: number; euros?: boolean }) {
  const id = useId();
  const a = useAutosave<number | null>(p.target, initial);
  const [text, setText] = useState(initial == null ? "" : euros ? String(initial / 100).replace(".", ",") : String(initial));
  const ro = p.readOnly || a.readOnly;
  return (
    <Shell id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      {ro ? (
        <ReadOnlyValue value={text ? (euros ? `${text} €` : text) : null} />
      ) : (
        <input
          id={id}
          className={s.input}
          inputMode={euros ? "decimal" : "numeric"}
          value={text}
          placeholder={p.placeholder}
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d,.]/g, "");
            setText(t);
            const n = t === "" ? null : Number(t.replace(",", "."));
            if (n === null || Number.isFinite(n)) {
              const v = n === null ? null : euros ? Math.round(n * 100) : Math.round(n);
              if (v === null || ((min === undefined || v >= min) && (max === undefined || v <= max))) a.change(v);
            }
          }}
          onBlur={() => void a.flush()}
        />
      )}
    </Shell>
  );
}

/* Liste déroulante --------------------------------------------------------------- */
export function SelectField({
  initial,
  options,
  allowEmpty = true,
  ...p
}: Common & { initial: string | null; options: Option[]; allowEmpty?: boolean }) {
  const id = useId();
  const a = useAutosave<string>(p.target, initial ?? "");
  const ro = p.readOnly || a.readOnly;
  return (
    <Shell id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      {ro ? (
        <ReadOnlyValue value={options.find((o) => o.value === a.value)?.label ?? a.value} />
      ) : (
        <select id={id} className={s.input} value={a.value} onChange={(e) => a.change(e.target.value, true)}>
          {allowEmpty && <option value="">Choisir…</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Shell>
  );
}

/* Oui / non (+ « non renseigné ») ------------------------------------------------- */
export function YesNoField({
  initial,
  labels = ["Oui", "Non"],
  ...p
}: Common & { initial: boolean | null; labels?: [string, string] }) {
  const id = useId();
  const a = useAutosave<boolean | null>(p.target, initial, 0);
  const ro = p.readOnly || a.readOnly;
  const opts: { v: boolean; l: string }[] = [
    { v: true, l: labels[0] },
    { v: false, l: labels[1] },
  ];
  return (
    <Shell as="legend" id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      <div className={s.chips} role="radiogroup" aria-labelledby={id}>
        {opts.map((o) => {
          const on = a.value === o.v;
          return (
            <label key={String(o.v)} className={`${s.chip} ${on ? s.chipOn : ""} ${ro ? s.chipDisabled : ""}`}>
              <input
                type="radio"
                name={id}
                checked={on}
                disabled={ro}
                onChange={() => !ro && a.change(o.v, true)}
                onClick={() => {
                  if (!ro && on) a.change(null, true);
                }}
              />
              {o.l}
            </label>
          );
        })}
      </div>
    </Shell>
  );
}

/* Cases à cocher multiples ------------------------------------------------------- */
export function ChipsField({
  initial,
  options,
  single,
  onValueChange,
  ...p
}: Common & { initial: string[] | null; options: Option[]; single?: boolean; onValueChange?: (v: string[]) => void }) {
  const id = useId();
  const a = useAutosave<string[]>(p.target, initial ?? [], 400);
  const ro = p.readOnly || a.readOnly;
  return (
    <Shell as="legend" id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full ?? true} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      <div className={s.chips}>
        {options.map((o) => {
          const on = a.value.includes(o.value);
          return (
            <label key={o.value} className={`${s.chip} ${on ? s.chipOn : ""} ${ro ? s.chipDisabled : ""}`}>
              <input
                type="checkbox"
                checked={on}
                disabled={ro}
                onChange={() => {
                  if (ro) return;
                  const next = single ? (on ? [] : [o.value]) : on ? a.value.filter((x) => x !== o.value) : [...a.value, o.value];
                  a.change(next);
                  onValueChange?.(next);
                }}
              />
              <span className={s.check} aria-hidden="true">
                {on && <Check size={11} strokeWidth={3} />}
              </span>
              {o.label}
            </label>
          );
        })}
      </div>
    </Shell>
  );
}

/* Choix unique parmi une liste (radio en pastilles), valeur texte ---------------- */
export function RadioChipsField({ initial, options, ...p }: Common & { initial: string | null; options: Option[] }) {
  const id = useId();
  const a = useAutosave<string | null>(p.target, initial, 0);
  const ro = p.readOnly || a.readOnly;
  return (
    <Shell as="legend" id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full ?? true} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      <div className={s.chips} role="radiogroup" aria-labelledby={id}>
        {options.length === 0 && <span className={s.hint}>Cochez d&apos;abord vos attentes ci-dessus.</span>}
        {options.map((o) => {
          const on = a.value === o.value;
          return (
            <label key={o.value} className={`${s.chip} ${on ? s.chipOn : ""} ${ro ? s.chipDisabled : ""}`}>
              <input type="radio" name={id} checked={on} disabled={ro} onChange={() => !ro && a.change(o.value, true)} />
              {o.label}
            </label>
          );
        })}
      </div>
    </Shell>
  );
}

/* Curseur 1 à 10 ----------------------------------------------------------------- */
export const MOOD_GRADIENT =
  "linear-gradient(90deg, #d9a49a 0%, #e3bb94 30%, #e6d49a 55%, #c9d39c 75%, #b7c79a 100%)";

export function SliderField({
  initial,
  min = 1,
  max = 10,
  gradient,
  scale,
  ...p
}: Common & { initial: number | null; min?: number; max?: number; gradient?: string; scale?: [string, string] }) {
  const id = useId();
  const a = useAutosave<number | null>(p.target, initial, 500);
  const ro = p.readOnly || a.readOnly;
  const v = a.value ?? Math.round((min + max) / 2);
  return (
    <Shell id={id} hideLabel={p.hideLabel} label={p.label} hint={p.hint} full={p.full ?? true} status={a.status} error={a.error} onRetry={() => void a.flush()}>
      <div className={s.sliderWrap}>
        <input
          id={id}
          type="range"
          className={s.slider}
          min={min}
          max={max}
          step={1}
          value={v}
          disabled={ro}
          style={{ ["--track" as string]: gradient ?? undefined, opacity: a.value == null ? 0.55 : 1 }}
          aria-valuetext={a.value == null ? "Non renseigné" : `${v} sur ${max}`}
          onChange={(e) => a.change(Number(e.target.value))}
          onPointerUp={() => void a.flush()}
          onKeyUp={() => void a.flush()}
        />
        <span className={s.sliderValue}>{a.value == null ? "·" : v}</span>
      </div>
      {scale && (
        <div className={s.sliderScale}>
          <span>{scale[0]}</span>
          <span>{scale[1]}</span>
        </div>
      )}
    </Shell>
  );
}

export function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className={s.grid}>{children}</div>;
}
