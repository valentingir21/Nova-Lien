import Link from "next/link";
import { Flag, NotebookPen, Sparkles, Star } from "lucide-react";
import type { TimelineItem } from "@/lib/espace/timeline";
import { fmtLong } from "@/lib/domain/dates";
import s from "./pages.module.css";

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className={s.timeline}>
      {items.map((it) => {
        const Icon = it.kind === "session" ? NotebookPen : it.kind === "start" ? Flag : it.kind === "win" ? Sparkles : Star;
        const body = (
          <>
            <span className={`${s.tlDot} ${it.kind === "win" || it.kind === "auto" ? s.tlWin : ""}`} aria-hidden="true">
              <Icon size={11} strokeWidth={2} />
            </span>
            <p className={s.tlDate}>{fmtLong(it.day + "T12:00:00Z")}</p>
            <p className={s.tlTitle}>{it.title}</p>
            {it.text && <p className={`${s.tlText} nl-prose`} style={{ fontSize: 14 }}>{it.text}</p>}
          </>
        );
        return (
          <li key={it.key} className={s.tlItem}>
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
