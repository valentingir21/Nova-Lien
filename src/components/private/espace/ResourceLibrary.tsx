"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { BookOpenText, FileText, Heart, Image as ImageIcon, Link2, Search, Star, Video } from "lucide-react";
import { Viewer, type ViewItem } from "@/components/private/media/Viewer";
import { getResourceAccess, markResourcesSeen } from "@/app/espace-client/resource-actions";
import { toggleFavorite } from "@/app/espace-client/request-actions";
import { Badge, EmptyState } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";
import s from "./pages.module.css";
import u from "@/components/private/ui/ui.module.css";

export type Res = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  kind: "pdf" | "video" | "image" | "link" | "article";
  externalUrl: string | null;
  embed: string | null;
  linked: boolean;
  troubleshooting: boolean;
  hasContent: boolean;
  isNew: boolean;
};

const KIND_ICON = { pdf: FileText, video: Video, image: ImageIcon, link: Link2, article: BookOpenText };
const KIND_LABEL = { pdf: "Fiche", video: "Vidéo", image: "Image", link: "Vidéo en ligne", article: "Fiche à lire" };

const toView = (r: Res): ViewItem => ({
  id: r.id,
  kind: r.kind === "article" ? "pdf" : r.kind,
  url: r.externalUrl,
  embed: r.embed,
  title: r.title,
  caption: r.description,
  // Lien externe : rien à signer. Sinon, URL signée et contenu demandés à l'ouverture.
  resolve: r.kind === "link" && !r.hasContent ? undefined : () => getResourceAccess(r.id),
});

export function ResourceLibrary({ items, openId, favorites, readOnly }: { items: Res[]; openId?: string; favorites: string[]; readOnly: boolean }) {
  const [cat, setCat] = useState<string>("Toutes");
  const [q, setQ] = useState("");
  const [favs, setFavs] = useState(new Set(favorites));
  const [, start] = useTransition();
  const toast = useToast();
  const [open, setOpen] = useState<ViewItem | null>(() => {
    const r = items.find((x) => x.id === openId);
    return r ? toView(r) : null;
  });
  useEffect(() => {
    if (!readOnly) void markResourcesSeen();
  }, [readOnly]);
  const cats = useMemo(() => ["Toutes", "Mes favoris", ...Array.from(new Set(items.map((i) => i.category).filter(Boolean) as string[])).sort()], [items]);
  const norm = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const filtered = items.filter(
    (i) =>
      (cat === "Toutes" || (cat === "Mes favoris" ? favs.has(i.id) : i.category === cat)) &&
      (!q || norm(`${i.title} ${i.description ?? ""} ${i.category ?? ""}`).includes(norm(q))),
  );
  const linked = filtered.filter((i) => i.linked || i.troubleshooting);
  const others = filtered.filter((i) => !linked.includes(i));

  const fav = (id: string) => {
    if (readOnly) return;
    const on = !favs.has(id);
    const next = new Set(favs);
    if (on) next.add(id);
    else next.delete(id);
    setFavs(next);
    start(async () => {
      const r = await toggleFavorite(id, on);
      if (!r.ok) toast(r.error, "error");
    });
  };

  const card = (r: Res, highlight: boolean) => {
    const Icon = KIND_ICON[r.hasContent ? "article" : r.kind];
    const isFav = favs.has(r.id);
    return (
      <div key={r.id} className={`${u.card} ${highlight ? u.cardCream : ""} ${s.resCard}`} style={{ position: "relative" }}>
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: 8 }}>
          <span className={u.iconBubble} style={highlight ? { background: "#fff" } : undefined}>
            <Icon size={20} strokeWidth={1.5} />
          </span>
          <span style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
            {r.isNew && <Badge tone="warm">Nouveau</Badge>}
            {r.troubleshooting ? <Badge tone="warm">Si ça bloque</Badge> : r.linked ? <Badge tone="sage">Liée à mes exercices</Badge> : null}
            <button
              type="button"
              className={s.favBtn}
              aria-pressed={isFav}
              aria-label={isFav ? `Retirer « ${r.title} » des favoris` : `Ajouter « ${r.title} » aux favoris`}
              onClick={() => fav(r.id)}
              disabled={readOnly}
            >
              <Heart size={18} strokeWidth={1.7} fill={isFav ? "currentColor" : "none"} />
            </button>
          </span>
        </span>
        <button type="button" className={s.resOpen} onClick={() => setOpen(toView(r))} aria-label={`Ouvrir « ${r.title} »`}>
          <span className={s.resTitle}>{r.title}</span>
          {r.description && <span className={s.resDesc}>{r.description}</span>}
          <span style={{ fontSize: 12.5, color: "var(--nl-muted)", marginTop: "auto" }}>
            {KIND_LABEL[r.hasContent ? "article" : r.kind]}
            {r.category ? ` · ${r.category}` : ""}
          </span>
        </button>
      </div>
    );
  };

  return (
    <>
      <div className={s.search}>
        <Search size={18} strokeWidth={1.6} />
        <input className={f.input} type="search" placeholder="Rechercher une fiche, un exercice…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
      </div>
      <div className={s.filters} role="tablist" aria-label="Thèmes">
        {cats.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={cat === c} className={`${s.filter} ${cat === c ? s.filterOn : ""}`} onClick={() => setCat(c)}>
            {c === "Mes favoris" ? <Heart size={13} strokeWidth={1.8} style={{ marginRight: 4, verticalAlign: -2 }} /> : null}
            {c}
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <EmptyState
          icon={cat === "Mes favoris" ? Heart : Search}
          title={cat === "Mes favoris" ? "Pas encore de favori" : "Aucune ressource trouvée"}
          text={cat === "Mes favoris" ? "Touchez le cœur d'une fiche pour la retrouver ici en un instant." : "Essayez un autre mot ou un autre thème."}
        />
      )}
      {linked.length > 0 && (
        <>
          <p style={{ display: "flex", gap: 8, alignItems: "center", fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 17, margin: "8px 0 10px" }}>
            <Star size={18} strokeWidth={1.6} style={{ color: "var(--nl-sage-deep)" }} /> Liées à mes exercices
          </p>
          <div className={s.resGrid}>{linked.map((r) => card(r, true))}</div>
        </>
      )}
      {others.length > 0 && (
        <>
          {linked.length > 0 && <p style={{ fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 17, margin: "24px 0 10px" }}>Toute la bibliothèque</p>}
          <div className={s.resGrid}>{others.map((r) => card(r, false))}</div>
        </>
      )}
      <Viewer item={open} onClose={() => setOpen(null)} />
    </>
  );
}
