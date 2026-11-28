"use client";

import { useState } from "react";
import { FileText, Image as ImageIcon, PlayCircle } from "lucide-react";
import type { MediaView } from "@/lib/espace/exercise-types";
import s from "./exercises.module.css";

/** Vidéo (Storage ou YouTube / Vimeo), photos et PDF de démonstration d'un exercice. */
export function MediaPlayer({ items }: { items: MediaView[] }) {
  const visual = items.filter((m) => m.kind !== "pdf");
  const pdfs = items.filter((m) => m.kind === "pdf");
  const [cur, setCur] = useState(0);
  const m = visual[cur];
  return (
    <div>
      {m && (
        <div className={s.mediaFrame}>
          {m.kind === "video" && m.url && <video key={m.id} src={m.url} controls playsInline preload="metadata" aria-label={m.title} />}
          {m.kind === "link" && m.embed && (
            <iframe key={m.id} src={m.embed} title={m.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
          )}
          {m.kind === "link" && !m.embed && m.url && (
            <a href={m.url} target="_blank" rel="noreferrer" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "var(--nl-sage-dark)" }}>
              Ouvrir la vidéo
            </a>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {m.kind === "image" && m.url && <img key={m.id} src={m.url} alt={m.title} />}
        </div>
      )}
      {(visual.length > 1 || pdfs.length > 0) && (
        <div className={s.mediaThumbs}>
          {visual.map((v, n) => (
            <button key={v.id} type="button" className={`${s.mediaThumb} ${n === cur ? s.mediaThumbOn : ""}`} onClick={() => setCur(n)} aria-pressed={n === cur}>
              {v.kind === "image" ? <ImageIcon size={15} /> : <PlayCircle size={15} />} {v.title}
            </button>
          ))}
          {pdfs.map((p) =>
            p.url ? (
              <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className={s.mediaThumb} style={{ textDecoration: "none", color: "var(--nl-ink)" }}>
                <FileText size={15} /> {p.title} (PDF)
              </a>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
