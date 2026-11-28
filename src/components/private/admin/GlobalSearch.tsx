"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { globalSearch, type SearchHit } from "@/app/admin/actions";
import { Sheet } from "@/components/private/exercises/Sheet";
import a from "./admin.module.css";

/** Recherche globale : barre en haut du tableau de bord et raccourci Cmd / Ctrl + K partout dans l'admin. */
export function GlobalSearch({ inline }: { inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);
  const [pending, start] = useTransition();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
  }, [open]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (q.trim().length < 2) return;
      start(async () => {
        setHits(await globalSearch(q));
        setActive(0);
      });
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  const go = (h: SearchHit) => {
    setOpen(false);
    setQ("");
    setHits([]);
    router.push(h.href);
  };
  const shown = q.trim().length < 2 ? [] : hits;

  return (
    <>
      {inline && (
        <button type="button" className={a.searchBar} onClick={() => setOpen(true)}>
          <Search size={17} strokeWidth={1.7} /> Rechercher un client, un chien, un téléphone, un compte rendu…
          <kbd className="nl-desktop-only">⌘ K</kbd>
        </button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} label="Recherche">
        <label className={a.searchField}>
          <Search size={18} strokeWidth={1.7} />
          <span className="nl-visually-hidden">Rechercher</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nom, chien, téléphone, mot du compte rendu…"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, shown.length - 1));
              if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
              if (e.key === "Enter" && shown[active]) go(shown[active]);
            }}
            aria-controls="search-results"
          />
        </label>
        <ul id="search-results" className={a.searchList} role="listbox" aria-label="Résultats">
          {q.trim().length >= 2 && !pending && shown.length === 0 && <li className={a.searchEmpty}>Aucun résultat.</li>}
          {shown.map((h, i) => (
            <li key={h.href + i} role="option" aria-selected={i === active}>
              <button type="button" className={i === active ? a.searchActive : undefined} onClick={() => go(h)} onMouseEnter={() => setActive(i)}>
                <span>
                  <strong>{h.title}</strong>
                  <small>{h.sub}</small>
                </span>
                <em>{h.kind}</em>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
