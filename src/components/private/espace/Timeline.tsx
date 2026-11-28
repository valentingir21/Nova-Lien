import Link from "next/link";
import { BadgeCheck, Flag, NotebookPen, Sparkles, Star } from "lucide-react";
import type { TimelineItem } from "@/lib/espace/timeline";
import { fmtLong, fmtShort, startOfWeek } from "@/lib/domain/dates";
import s from "./pages.module.css";

/** Frise de progression ; groupée par semaine si `byWeek`. Une icône par type d'événement. */
export function Timeline({ items, byWeek }: { items: TimelineItem[]; byWeek?: boolean }) {
  const weeks = items.map((it) => startOfWeek(it.day));
  return (
    <ol className={s.timeline}>
      {items.map((it, idx) => {
        const Icon = it.kind === "session" ? NotebookPen : it.kind === "start" ? Flag : it.kind === "win" ? Sparkles : it.kind === "level" ? BadgeCheck : Star;
        const week = weeks[idx];
        const heading = byWeek && week !== weeks[idx - 1] ? <p className={s.weekHeading}>Semaine du {fmtShort(week + "T12:00:00Z")}</p> : null;
        const body = (
          <>
            <span className={`${s.tlDot} ${it.kind === "win" || it.kind === "auto" || it.kind === "level" ? s.tlWin : ""}`} aria-hidden="true">
              <Icon size={11} strokeWidth={2} />
            </span>
            <p className={s.tlDate}>{fmtLong(it.day + "T12:00:00Z")}</p>
            <p className={s.tlTitle}>{it.title}</p>
            {it.text && <p className={`${s.tlText} nl-prose`} style={{ fontSize: 14 }}>{it.text}</p>}
          </>
        );
        return (
          <li key={it.key} className={s.tlItem}>
            {heading}
            {it.href ? (
              <Link href={it.href} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
      <li className={s.tlItem} style={{ paddingBottom: 0 }}>
        <span className={s.tlDot} aria-hidden="true" style={{ borderStyle: "dashed" }} />
        <p className={s.tlTitle} style={{ color: "var(--nl-muted)" }}>Et la suite s&apos;écrit ensemble…</p>
      </li>
    </ol>
  );
}
