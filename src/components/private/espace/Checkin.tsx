"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { checkinProblem } from "@/app/espace-client/request-actions";
import { useToast } from "@/components/private/ui/Toast";
import s from "./pages.module.css";

/** « Où en êtes-vous aujourd'hui ? » : curseur de 1 à 10, une fois par semaine. */
export function Checkin({ problemId, dogId, initial, readOnly }: { problemId: string; dogId: string; initial: number; readOnly: boolean }) {
  const [v, setV] = useState(initial);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  if (done)
    return (
      <p className={s.checkinDone}>
        <Check size={16} /> Merci, c&apos;est noté. Amandine le verra avant votre prochaine séance.
      </p>
    );
  return (
    <div className={s.checkin}>
      <label className={s.checkinLabel}>
        Aujourd&apos;hui, la charge mentale est à <strong>{v}/10</strong>
        <input type="range" min={1} max={10} step={1} value={v} onChange={(e) => setV(Number(e.target.value))} disabled={readOnly} className={s.checkinRange} />
      </label>
      <div className={s.checkinScale} aria-hidden="true">
        <span>Légère</span>
        <span>Lourde</span>
      </div>
      <button
        type="button"
        className={s.checkinBtn}
        disabled={readOnly || pending}
        onClick={() =>
          start(async () => {
            const r = await checkinProblem({ problemId, dogId, value: v });
            if (!r.ok) return toast(r.error, "error");
            setDone(true);
            router.refresh();
          })
        }
      >
        Enregistrer
      </button>
    </div>
  );
}
