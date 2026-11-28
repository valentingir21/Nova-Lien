"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import a from "./admin.module.css";

/**
 * Mode bilan : plein écran, une section par écran, gros champs, Précédent / Suivant.
 * Pensé pour une tablette ou un ordinateur posé sur la table pendant le premier
 * rendez-vous. Sauvegarde automatique ; les notes privées n'y apparaissent jamais.
 */
export function BilanFrame({ screens, exitHref, title }: { screens: { id: string; title: string; node: React.ReactNode }[]; exitHref: string; title: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    document.getElementById("bilan-body")?.scrollTo({ top: 0 });
  }, [i]);
  const sc = screens[i];
  return (
    <div className={a.bilan} role="dialog" aria-modal="true" aria-label={`Bilan : ${title}`}>
      <header className={a.bilanTop}>
        <div style={{ minWidth: 0 }}>
          <p className={a.vueTitle} style={{ marginBottom: 2 }}>
            Bilan · {i + 1} sur {screens.length}
          </p>
          <h1 style={{ fontSize: "clamp(22px, 3vw, 30px)" }}>{sc.title}</h1>
        </div>
        <Link href={exitHref} className={a.bilanExit} aria-label="Quitter le mode bilan">
          <X size={20} /> Quitter
        </Link>
      </header>
      <nav className={a.bilanSteps} aria-label="Sections du bilan">
        {screens.map((x, n) => (
          <button key={x.id} type="button" className={n === i ? a.bilanStepOn : undefined} aria-current={n === i ? "step" : undefined} onClick={() => setI(n)}>
            {x.title}
          </button>
        ))}
      </nav>
      <div className={a.bilanBody} id="bilan-body">
        {screens.map((x, n) => (
          <div key={x.id} hidden={n !== i}>
            {x.node}
          </div>
        ))}
      </div>
      <footer className={a.bilanNav}>
        <button type="button" onClick={() => setI(i - 1)} disabled={i === 0}>
          <ChevronLeft size={20} /> Précédent
        </button>
        {i < screens.length - 1 ? (
          <button type="button" className={a.bilanNext} onClick={() => setI(i + 1)}>
            Suivant <ChevronRight size={20} />
          </button>
        ) : (
          <Link href={exitHref} className={a.bilanNext}>
            Terminer le bilan
          </Link>
        )}
      </footer>
    </div>
  );
}
