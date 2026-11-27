"use client";

import { useId, useState } from "react";
import { Quote } from "lucide-react";
import { SaveStatus, useAutosave } from "@/components/private/fields/AutosaveField";
import type { FieldTarget } from "@/lib/schemas/fields";
import f from "@/components/private/fields/fields.module.css";
import a from "./admin.module.css";

/** Zone de texte en sauvegarde automatique + « Insérer une phrase type ». */
export function PhraseField({
  target,
  label,
  initial,
  phrases,
  rows = 4,
  placeholder,
}: {
  target: FieldTarget;
  label: string;
  initial: string | null;
  phrases: { id: string; title: string; body: string | null }[];
  rows?: number;
  placeholder?: string;
}) {
  const id = useId();
  const s = useAutosave<string>(target, initial ?? "");
  const [open, setOpen] = useState(false);
  return (
    <div className={f.field}>
      <div className={f.head}>
        <label htmlFor={id} className={f.label}>
          {label}
        </label>
        <SaveStatus status={s.status} error={s.error} onRetry={() => void s.flush()} />
      </div>
      <textarea id={id} className={f.input} rows={rows} value={s.value} placeholder={placeholder} onChange={(e) => s.change(e.target.value)} onBlur={() => void s.flush()} />
      {phrases.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            style={{ border: 0, background: "none", color: "var(--nl-sage-deep)", fontWeight: 600, fontSize: 13, cursor: "pointer", padding: "4px 0", display: "inline-flex", gap: 6, alignItems: "center" }}
          >
            <Quote size={14} /> Insérer une phrase type
          </button>
          {open && (
            <div className={a.phraseList}>
              {phrases.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="nl-btn-inline"
                  title={p.body ?? ""}
                  onClick={() => {
                    const text = (p.body ?? p.title).trim();
                    s.change(s.value.trim() ? `${s.value.trimEnd()}\n${text}` : text, true);
                    setOpen(false);
                  }}
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
