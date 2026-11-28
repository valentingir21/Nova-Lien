"use client";

import { CloudRain, CloudSun, Sun } from "lucide-react";
import s from "./exercises.module.css";

const FEELING_UI = [
  { value: "easy", label: "Facile", icon: Sun },
  { value: "mixed", label: "Mitigé", icon: CloudSun },
  { value: "hard", label: "Difficile", icon: CloudRain },
] as const;

/** Sélecteur facultatif « Fait par » (membres du foyer). */
export function DoneByPicker({ household, value, onChange }: { household: string[]; value: string | null; onChange: (v: string | null) => void }) {
  if (household.length === 0) return null;
  return (
    <div className={s.chips} role="group" aria-label="Fait par (facultatif)">
      {household.map((m) => (
        <button key={m} type="button" className={`${s.chip} ${value === m ? s.chipOn : ""}`} aria-pressed={value === m} onClick={() => onChange(value === m ? null : m)}>
          {m}
        </button>
      ))}
    </div>
  );
}

export function FeelingPicker({ value, onChange }: { value: string | null; onChange: (v: "easy" | "mixed" | "hard") => void }) {
  return (
    <div className={s.feelings} role="radiogroup" aria-label="Comment ça s'est passé ?">
      {FEELING_UI.map((f) => (
        <button key={f.value} type="button" role="radio" aria-checked={value === f.value} className={`${s.feeling} ${value === f.value ? s.feelingOn : ""}`} onClick={() => onChange(f.value)}>
          <f.icon size={30} strokeWidth={1.4} aria-hidden="true" />
          {f.label}
        </button>
      ))}
    </div>
  );
}

