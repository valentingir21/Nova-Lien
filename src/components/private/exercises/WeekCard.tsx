"use client";

import { useMemo } from "react";
import { Check, CirclePause } from "lucide-react";
import { computeStreak } from "@/lib/domain/progress";
import { streakLine, weekLegend } from "@/lib/domain/exercises";
import { fmtDayLabel } from "@/lib/domain/dates";
import { useExerciseSync } from "./SyncProvider";
import s from "./exercises.module.css";

/**
 * « Semaine en douceur » : les 7 jours, un libellé clair (« 5 jours sur 7 »)
 * et une série bienveillante. Les jours en pause ne cassent pas la série.
 * Tient compte des coches encore en attente de synchronisation.
 */
export function WeekCard({
  dogId,
  dogName,
  today,
  practicedDays,
  pausedDays,
  title,
  children,
}: {
  dogId: string;
  dogName: string;
  today: string;
  practicedDays: string[];
  pausedDays: string[];
  title?: string;
  children?: React.ReactNode;
}) {
  const { pending } = useExerciseSync();
  const streak = useMemo(() => {
    const days = new Set(practicedDays);
    for (const o of pending) if (o.dogId === dogId && o.kind === "log") days.add(o.day);
    return computeStreak(days, today, pausedDays);
  }, [practicedDays, pending, dogId, today, pausedDays]);

  return (
    <div className={s.card} style={{ background: "var(--nl-cream)" }}>
      <div className={s.sectionHead} style={{ marginBottom: 0 }}>
        <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 650, fontSize: 17 }}>{title ?? `Ma semaine avec ${dogName}`}</p>
      </div>
      <div className={s.week}>
        {streak.week.map((d) => {
          const l = fmtDayLabel(d.ymd);
          const state = d.practiced ? "entraînement fait" : d.paused ? "en pause" : d.isFuture ? "à venir" : "pas d'entraînement";
          return (
            <div key={d.ymd} className={s.day}>
              <span>{l.weekday}</span>
              <span
                className={`${s.dayDot} ${d.practiced ? s.dayOn : ""} ${d.paused && !d.practiced ? s.dayPaused : ""} ${d.isToday ? s.dayToday : ""} ${d.isFuture ? s.dayFuture : ""}`}
                role="img"
                aria-label={`${l.weekday} ${l.day} : ${state}`}
              >
                {d.practiced ? <Check size={16} strokeWidth={2.6} /> : d.paused ? <CirclePause size={14} strokeWidth={1.8} /> : null}
              </span>
            </div>
          );
        })}
      </div>
      <div className={s.legend}>
        <strong>{weekLegend(streak.week)}</strong>
        <span>{streakLine(streak.current, dogName, streak.practicedThisWeek)}</span>
      </div>
      {children}
    </div>
  );
}
