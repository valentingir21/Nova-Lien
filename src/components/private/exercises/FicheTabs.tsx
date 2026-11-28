"use client";

import { useEffect, useState } from "react";
import s from "./exercises.module.css";

const TABS = [
  { id: "comment-faire", label: "Comment faire" },
  { id: "historique", label: "Notre historique" },
  { id: "echanges", label: "Échanger avec Amandine" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/**
 * Fiche d'exercice en 3 onglets collants (la fiche complète était très longue
 * sur téléphone). Le bouton « Je m'entraîne » reste toujours accessible en bas.
 * Les ancres #historique et #echanges ouvrent directement le bon onglet.
 */
export function FicheTabs({ how, history, talk, trainBar, unreadReplies }: { how: React.ReactNode; history: React.ReactNode; talk: React.ReactNode; trainBar: React.ReactNode; unreadReplies?: boolean }) {
  const [tab, setTab] = useState<Tab>("comment-faire");
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (TABS.some((t) => t.id === h)) setTab(h as Tab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const choose = (t: Tab) => {
    setTab(t);
    window.history.replaceState(window.history.state, "", `#${t}`);
    document.getElementById("fiche-tabs")?.scrollIntoView({ block: "start" });
  };
  return (
    <>
      <div className={s.ficheTabs} id="fiche-tabs" role="tablist" aria-label="Rubriques de la fiche">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} className={`${s.ficheTab} ${tab === t.id ? s.ficheTabOn : ""}`} onClick={() => choose(t.id)}>
            {t.label}
            {t.id === "echanges" && unreadReplies && <span className={s.ficheTabDot} aria-label="Nouvelle réponse" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel-comment-faire" aria-labelledby="tab-comment-faire" hidden={tab !== "comment-faire"}>
        {how}
      </div>
      <div role="tabpanel" id="panel-historique" aria-labelledby="tab-historique" hidden={tab !== "historique"}>
        {history}
      </div>
      <div role="tabpanel" id="panel-echanges" aria-labelledby="tab-echanges" hidden={tab !== "echanges"}>
        {talk}
      </div>
      {trainBar && <div className={s.trainBar}>{trainBar}</div>}
    </>
  );
}
