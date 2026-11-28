"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dumbbell } from "lucide-react";
import type { LogLite } from "@/lib/domain/exercises";
import type { ExerciseView } from "@/lib/espace/exercise-types";
import { applyToLogs } from "@/lib/offline/ops";
import { useExerciseSync } from "./SyncProvider";
import { GuidedSession } from "./Guided";
import s from "./exercises.module.css";

/** Bouton « Je m'entraîne » : ouvre le mode guidé par-dessus la page (fonctionne hors ligne). */
export function TrainButton({
  exercise,
  dogId,
  dogName,
  today,
  household,
  logs,
  maxVideoMb,
  autoOpen,
  closeHref,
}: {
  exercise: ExerciseView;
  dogId: string;
  dogName: string;
  today: string;
  household: string[];
  logs: LogLite[];
  maxVideoMb: number;
  autoOpen?: boolean;
  closeHref?: string;
}) {
  const [open, setOpen] = useState(!!autoOpen);
  const { pending, readOnly } = useExerciseSync();
  const router = useRouter();
  const effective = applyToLogs(logs, pending.filter((o) => o.dogId === dogId));
  return (
    <>
      {!autoOpen && (
        <button type="button" className={s.train} onClick={() => setOpen(true)} disabled={readOnly}>
          <Dumbbell size={18} strokeWidth={1.7} /> Je m&apos;entraîne
        </button>
      )}
      {open && (
        <GuidedSession
          exercise={exercise}
          dogId={dogId}
          dogName={dogName}
          today={today}
          household={household}
          logs={effective}
          maxVideoMb={maxVideoMb}
          onClose={() => {
            setOpen(false);
            if (closeHref) router.push(closeHref);
          }}
        />
      )}
    </>
  );
}
