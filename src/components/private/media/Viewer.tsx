"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, ExternalLink, FileText, Play, X } from "lucide-react";
import s from "@/components/private/espace/pages.module.css";

export type ViewItem = {
  id: string;
  kind: "image" | "video" | "link" | "pdf";
  url: string | null;
  embed?: string | null;
  title?: string | null;
  caption?: string | null;
};

/** Visionneuse plein écran : image, vidéo, lecteur intégré YouTube/Vimeo, aperçu PDF. */
export function Viewer({ item, onClose }: { item: ViewItem | null; onClose: () => void }) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div className={s.viewer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className={s.viewerBox}
            role="dialog"
            aria-modal="true"
            aria-label={item.title ?? "Aperçu"}
            initial={{ y: 16, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 10, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={s.viewerHead}>
              <p style={{ fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title ?? item.caption ?? "Aperçu"}</p>
              <div style={{ display: "flex", gap: 6 }}>
                {item.url && item.kind !== "link" && (
                  <a href={item.url} download target="_blank" rel="noopener noreferrer" aria-label="Télécharger" style={{ display: "inline-flex", padding: 10, color: "var(--nl-sage-deep)" }}>
                    <Download size={20} strokeWidth={1.6} />
                  </a>
                )}
                {item.kind === "link" && item.url && (
                  <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir dans un nouvel onglet" style={{ display: "inline-flex", padding: 10, color: "var(--nl-sage-deep)" }}>
                    <ExternalLink size={20} strokeWidth={1.6} />
                  </a>
                )}
                <button type="button" onClick={onClose} aria-label="Fermer" style={{ border: 0, background: "none", padding: 10, cursor: "pointer", display: "inline-flex" }}>
                  <X size={22} strokeWidth={1.6} />
                </button>
              </div>
            </div>
            <div className={s.viewerBody}>
              {item.kind === "image" && item.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt={item.caption ?? ""} />
              )}
              {item.kind === "video" && item.url && <video src={item.url} controls playsInline autoPlay />}
              {item.kind === "pdf" && item.url && <iframe className="pdf" src={item.url} title={item.title ?? "Fiche PDF"} />}
              {item.kind === "link" &&
                (item.embed ? (
                  <iframe src={item.embed} title={item.title ?? "Vidéo"} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                ) : (
                  <div style={{ padding: 32, textAlign: "center" }}>
                    <a href={item.url ?? "#"} target="_blank" rel="noopener noreferrer" style={{ color: "var(--nl-sage-deep)", fontWeight: 600 }}>
                      Ouvrir le lien
                    </a>
                  </div>
                ))}
            </div>
            {item.caption && item.title && <p style={{ padding: "12px 18px", fontSize: 14, color: "var(--nl-body)" }}>{item.caption}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Galerie de miniatures cliquables. */
export function Gallery({ items }: { items: ViewItem[] }) {
  const [open, setOpen] = useState<ViewItem | null>(null);
  return (
    <>
      <div className={s.gallery}>
        {items.map((m) => (
          <button key={m.id} type="button" className={s.thumb} onClick={() => setOpen(m)} aria-label={m.caption ?? "Ouvrir le média"}>
            {m.kind === "image" && m.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt={m.caption ?? ""} loading="lazy" />
            )}
            {m.kind === "video" && m.url && <video src={`${m.url}#t=0.5`} muted playsInline preload="metadata" />}
            {(m.kind === "link" || m.kind === "pdf") && (
              <span style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "var(--nl-sage-deep)" }}>
                {m.kind === "pdf" ? <FileText size={32} strokeWidth={1.3} /> : <Play size={32} strokeWidth={1.3} />}
              </span>
            )}
            {(m.kind === "video" || m.kind === "link") && (
              <span className={s.thumbBadge}>
                <Play size={14} strokeWidth={2} fill="currentColor" />
              </span>
            )}
          </button>
        ))}
      </div>
      <Viewer item={open} onClose={() => setOpen(null)} />
    </>
  );
}
