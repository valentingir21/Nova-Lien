"use client";

import Link from "next/link";
import { ClipboardList } from "lucide-react";
import a from "./admin.module.css";

type Item = { id: string; label: string; filled: number; total: number | null };

/** Sommaire collant de la fiche (ordinateur) ou liste déroulante (mobile), avec le remplissage par section. */
export function FicheToc({ items, dogId }: { items: Item[]; dogId: string }) {
  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    // Une section repliée s'ouvre quand on y saute.
    const btn = el.querySelector<HTMLButtonElement>("button[aria-expanded='false']");
    btn?.click();
  };
  return (
    <aside className={a.toc} aria-label="Sommaire de la fiche">
      <Link href={`/admin/dossiers/${dogId}/bilan`} className={a.bilanBtn}>
        <ClipboardList size={17} strokeWidth={1.7} /> Démarrer le bilan
      </Link>
      <label className="nl-mobile-only" style={{ marginTop: 10 }}>
        <span className="nl-visually-hidden">Aller à la section</span>
        <select className={a.input} style={{ width: "100%" }} defaultValue="" onChange={(e) => e.target.value && go(e.target.value)}>
          <option value="">Aller à une section…</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label} {i.total ? `(${i.filled} sur ${i.total})` : ""}
            </option>
          ))}
        </select>
      </label>
      <ul className={`${a.tocList} nl-desktop-only`}>
        {items.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => go(i.id)}>
              <span>{i.label}</span>
              <span className={a.tocCount} aria-label={i.total ? `${i.filled} champs remplis sur ${i.total}` : undefined}>
                {i.total ? `${i.filled}/${i.total}` : i.filled ? "✓" : ""}
              </span>
            </button>
            {i.total ? (
              <span className={a.tocBar} aria-hidden="true">
                <span style={{ width: `${Math.round((i.filled / i.total) * 100)}%` }} />
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </aside>
  );
}
