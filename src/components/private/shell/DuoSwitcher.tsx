"use client";

import { useTransition } from "react";
import { selectDuo } from "@/app/espace-client/actions";
import s from "./shell.module.css";

/** Sélecteur de duo élégant, affiché seulement si le client a plusieurs chiens. */
export function DuoSwitcher({ duos, current, disabled }: { duos: { id: string; name: string; photo: string | null }[]; current: string; disabled?: boolean }) {
  const [pending, start] = useTransition();
  if (duos.length < 2) return null;
  return (
    <div className={s.duoSwitch} role="radiogroup" aria-label="Choisir le duo" style={{ opacity: pending ? 0.6 : 1 }}>
      {duos.map((d) => (
        <button
          key={d.id}
          type="button"
          role="radio"
          aria-checked={d.id === current}
          className={`${s.duoBtn} ${d.id === current ? s.duoBtnOn : ""}`}
          disabled={disabled || pending}
          onClick={() => start(() => selectDuo(d.id))}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {d.photo ? <img src={d.photo} alt="" className={s.duoAvatar} /> : <span className={s.duoAvatar} />}
          {d.name}
        </button>
      ))}
    </div>
  );
}
