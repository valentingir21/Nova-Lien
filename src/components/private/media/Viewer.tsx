"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Download, ExternalLink, FileText, Loader2, Play, X } from "lucide-react";
import type { Block } from "@/lib/content/blocks";
import { ArticleView } from "./ArticleView";
import s from "@/components/private/espace/pages.module.css";

export type ViewItem = {
  id: string;
  kind: "image" | "video" | "link" | "pdf";
  url: string | null;
  embed?: string | null;
  title?: string | null;
  caption?: string | null;
  /** Fiche rédigée en ligne : affichée nativement, le PDF reste téléchargeable. */
  content?: Block[] | null;
  /** URL signée demandée à l'ouverture (pas au rendu de la liste). */
  resolve?: () => Promise<{ url: string | null; content?: Block[] | null; images?: Record<string, string> }>;
};

const subscribeNoop = () => () => {};
const useMounted = () => useSyncExternalStore(subscribeNoop, () => true, () => false);
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;

/** Rendu fiable de toutes les pages d'un PDF (pdf.js), zoom au pincement natif. */
function PdfPages({ url }: { url: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "done" | "error">("loading");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const doc = await pdfjs.getDocument({ url }).promise;
        const el = box.current;
        if (!el || cancelled) return;
        el.innerHTML = "";
        const width = Math.min(el.clientWidth || window.innerWidth, 900);
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const scale = (width / base.width) * Math.min(2, window.devicePixelRatio || 1);
          const vp = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          canvas.style.width = "100%";
          canvas.setAttribute("aria-label", `Page ${n} sur ${doc.numPages}`);
          canvas.setAttribute("role", "img");
          el.appendChild(canvas);
          await page.render({ canvas, viewport: vp }).promise;
          if (cancelled) return;
        }
        setState("done");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);
  return (
    <div className={s.pdfPages}>
      {state === "loading" && (
        <p className={s.viewerNote}>
          <Loader2 size={18} className="nl-spin" /> Ouverture de la fiche…
        </p>
      )}
      {state === "error" && (
        <p className={s.viewerNote}>
          La fiche n&apos;a pas pu s&apos;afficher ici.{" "}
          <a href={url} target="_blank" rel="noopener noreferrer">
            Ouvrir le PDF
          </a>
        </p>
      )}
      <div ref={box} />
    </div>
  );
}

/**
 * Visionneuse : image, vidéo, lecteur YouTube / Vimeo, fiche en ligne, PDF.
 * - rendue dans un portail (jamais sous l'en-tête collant ni la barre d'onglets) ;
 * - plein écran sur téléphone, Fermer / Télécharger / Ouvrir toujours visibles ;
 * - PDF : pdf.js sur téléphone (toutes les pages), lecteur natif sur ordinateur ;
 * - le geste « retour » du téléphone la ferme.
 */
export function Viewer({ item, onClose }: { item: ViewItem | null; onClose: () => void }) {
  const mounted = useMounted();
  const reduce = useReducedMotion();
  const [loaded, setLoaded] = useState<{ id: string; url: string | null; content?: Block[] | null; images?: Record<string, string> } | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // URL à la demande
  useEffect(() => {
    if (!item?.resolve) return;
    let alive = true;
    void item.resolve().then((r) => alive && setLoaded({ id: item.id, ...r }));
    return () => {
      alive = false;
    };
  }, [item]);

  // Échap, défilement bloqué, geste retour
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    history.pushState({ ...(history.state ?? {}), nlViewer: item.id }, "");
    const onPop = () => closeRef.current();
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
      document.body.style.overflow = prev;
      if (history.state?.nlViewer === item.id) history.back();
    };
  }, [item]);

  if (!mounted) return null;
  const ready = item && (!item.resolve || loaded?.id === item.id);
  const url = item ? (item.resolve ? (loaded?.id === item.id ? loaded.url : null) : item.url) : null;
  const content = item ? (item.content ?? (loaded?.id === item.id ? loaded.content : null) ?? null) : null;
  const images = loaded?.id === item?.id ? (loaded?.images ?? {}) : {};
  const hasArticle = !!content?.length;

  const ui = (
    <AnimatePresence>
      {item && (
        <motion.div className={s.viewer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className={s.viewerBox}
            role="dialog"
            aria-modal="true"
            aria-label={item.title ?? "Aperçu"}
            initial={reduce ? false : { y: 16, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 10, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={s.viewerHead}>
              <p className={s.viewerTitle}>{item.title ?? item.caption ?? "Aperçu"}</p>
              <div className={s.viewerActions}>
                {url && item.kind !== "link" && (
                  <a href={url} download className={s.viewerBtn} aria-label="Télécharger">
                    <Download size={20} strokeWidth={1.6} />
                  </a>
                )}
                {url && (
                  <a href={url} target="_blank" rel="noopener noreferrer" className={s.viewerBtn} aria-label="Ouvrir dans un nouvel onglet">
                    <ExternalLink size={20} strokeWidth={1.6} />
                  </a>
                )}
                <button type="button" onClick={onClose} className={s.viewerBtn} aria-label="Fermer">
                  <X size={22} strokeWidth={1.6} />
                </button>
              </div>
            </div>
            <div className={`${s.viewerBody} ${hasArticle || item.kind === "pdf" ? s.viewerScroll : ""}`}>
              {!ready && (
                <p className={s.viewerNote}>
                  <Loader2 size={18} className="nl-spin" /> Chargement…
                </p>
              )}
              {ready && hasArticle && <ArticleView blocks={content!} images={images} />}
              {ready && !hasArticle && (
                <>
                  {item.kind === "image" && url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={item.caption ?? ""} />
                  )}
                  {item.kind === "video" && url && <video src={url} controls playsInline autoPlay />}
                  {item.kind === "pdf" && url && (isPhone() ? <PdfPages url={url} /> : <iframe className="pdf" src={url} title={item.title ?? "Fiche PDF"} />)}
                  {item.kind === "link" &&
                    (item.embed ? (
                      <iframe src={item.embed} title={item.title ?? "Vidéo"} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                    ) : (
                      <p className={s.viewerNote}>
                        <a href={item.url ?? "#"} target="_blank" rel="noopener noreferrer">
                          Ouvrir le lien
                        </a>
                      </p>
                    ))}
                </>
              )}
            </div>
            {item.caption && item.title && !hasArticle && <p className={s.viewerCaption}>{item.caption}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return createPortal(ui, document.querySelector(".nl-private") ?? document.body);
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
