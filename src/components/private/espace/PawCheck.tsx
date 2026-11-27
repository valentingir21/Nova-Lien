"use client";

import { useOptimistic, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PawPrint } from "lucide-react";
import { toggleCheck } from "@/app/espace/actions";
import { useToast } from "@/components/private/ui/Toast";
import s from "./espace.module.css";

/**
 * Case à cocher d'un devoir : une empreinte de patte se pose quand on coche.
 * Optimiste (réponse immédiate), puis confirmée par le serveur.
 */
export function PawCheck({
  homeworkId,
  dogId,
  day,
  checked,
  readOnly,
  size = "md",
  label,
}: {
  homeworkId: string;
  dogId: string;
  day?: string;
  checked: boolean;
  readOnly?: boolean;
  size?: "md" | "sm";
  label: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [, start] = useTransition();
  const reduce = useReducedMotion();
  const toast = useToast();

  const onClick = () => {
    if (readOnly) return;
    const next = !optimistic;
    start(async () => {
      setOptimistic(next);
      const res = await toggleCheck({ homeworkId, dogId, day, checked: next });
      if (!res.ok) toast(res.error, "error");
      else if (next && size === "md") toast("Bravo, c'est noté 🐾");
    });
  };

  return (
    <button
      type="button"
      className={`${s.paw} ${optimistic ? s.pawOn : ""} ${size === "sm" ? s.pawSm : ""}`}
      onClick={onClick}
      disabled={readOnly}
      aria-pressed={optimistic}
      aria-label={label}
      title={label}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {optimistic ? (
          <motion.span
            key="on"
            initial={reduce ? { opacity: 0 } : { scale: 1.8, rotate: -25, opacity: 0, y: -10 }}
            animate={{ scale: 1, rotate: -12, opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={reduce ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 18 }}
            style={{ display: "inline-flex" }}
          >
            <PawPrint size={size === "sm" ? 18 : 26} strokeWidth={1.6} fill="currentColor" fillOpacity={0.25} aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ display: "inline-flex" }}>
            <PawPrint size={size === "sm" ? 16 : 22} strokeWidth={1.3} aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
      {size === "md" && <span>{optimistic ? "Fait" : "Aujourd'hui"}</span>}
    </button>
  );
}
