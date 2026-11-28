"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { setDiscreet } from "@/app/admin/actions";
import a from "./admin.module.css";

/** Bouton « Mode discret » (en-tête du dossier, éditeur de compte rendu). */
export function DiscreetToggle({ on }: { on: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={`${a.discreetBtn} ${on ? a.discreetOn : ""}`} aria-pressed={on} disabled={pending} onClick={() => start(() => setDiscreet(!on))}>
      {on ? <EyeOff size={16} /> : <Eye size={16} />} {on ? "Mode discret actif" : "Mode discret"}
    </button>
  );
}

/** Contenu privé masqué par défaut : il faut cliquer pour l'afficher, il se masque en quittant l'onglet. */
export function Reveal({ children, label = "Afficher les notes" }: { children: React.ReactNode; label?: string }) {
  const [shown, setShown] = useState(false);
  if (!shown)
    return (
      <div className={a.revealBox}>
        <Lock size={22} strokeWidth={1.5} />
        <p>Contenu privé masqué, pour qu&apos;il ne s&apos;affiche jamais par surprise devant le client.</p>
        <button type="button" className="nl-btn-inline" style={{ minHeight: 44 }} onClick={() => setShown(true)}>
          {label}
        </button>
      </div>
    );
  return (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
        <button type="button" className="nl-btn-inline" onClick={() => setShown(false)}>
          <EyeOff size={14} style={{ verticalAlign: -2 }} /> Masquer
        </button>
      </div>
      {children}
    </>
  );
}
