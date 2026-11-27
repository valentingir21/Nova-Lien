"use client";

import { useMemo, useState } from "react";
import { FileText, Image as ImageIcon, Link2, Search, Star, Video } from "lucide-react";
import { Viewer, type ViewItem } from "@/components/private/media/Viewer";
import { Badge, EmptyState } from "@/components/private/ui";
import f from "@/components/private/fields/fields.module.css";
import s from "./pages.module.css";
import u from "@/components/private/ui/ui.module.css";

export type Res = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  kind: "pdf" | "video" | "image" | "link";
  url: string | null;
  embed: string | null;
  linked: boolean;
  troubleshooting: boolean;
};

const KIND_ICON = { pdf: FileText, video: Video, image: ImageIcon, link: Link2 };
const KIND_LABEL = { pdf: "Fiche", video: "Vidéo", image: "Image", link: "Lien" };

export function ResourceLibrary({ items, openId }: { items: Res[]; openId?: string }) {
  const [cat, setCat] = useState<string>("Toutes");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<ViewItem | null>(() => {
    const r = items.find((x) => x.id === openId);
    return r ? { id: r.id, kind: r.kind, url: r.url, embed: r.embed, title: r.title, caption: r.description } : null;
  });
  const cats = useMemo(() => ["Toutes", ...Array.from(new Set(items.map((i) => i.category).filter(Boolean) as string[])).sort()], [items]);
  const norm = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const filtered = items.filter((i) => (cat === "Toutes" || i.category === cat) && (!q || norm(`${i.title} ${i.description ?? ""} ${i.category ?? ""}`).includes(norm(q))));
  const linked = filtered.filter((i) => i.linked || i.troubleshooting);
  const others = filtered.filter((i) => !linked.includes(i));

  const card = (r: Res, highlight: boolean) => {
    const Icon = KIND_ICON[r.kind];
    return (
      <button
        key={r.id}
        type="button"
        className={`${u.card} ${u.cardLink} ${highlight ? u.cardCream : ""} ${s.resCard}`}
        onClick={() => setOpen({ id: r.id, kind: r.kind, url: r.url, embed: r.embed, title: r.title, caption: r.description })}
      >
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
          <span className={u.iconBubble} style={highlight ? { background: "#fff" } : undefined}>
            <Icon size={20} strokeWidth={1.5} />
          </span>
          {r.troubleshooting ? <Badge tone="warm">Si ça bloque</Badge> : r.linked ? <Badge tone="sage">Mes devoirs</Badge> : null}
        </span>
        <span className={s.resTitle}>{r.title}</span>
        {r.description && <span className={s.resDesc}>{r.description}</span>}
        <span style={{ fontSize: 12.5, color: "var(--nl-muted)", marginTop: "auto" }}>
          {KIND_LABEL[r.kind]}
          {r.category ? ` · ${r.category}` : ""}
        </span>
      </button>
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
            {c}
          </button>
        ))}
      </div>
      {filtered.length === 0 && <EmptyState icon={Search} title="Aucune ressource trouvée" text="Essayez un autre mot ou un autre thème." />}
      {linked.length > 0 && (
        <>
          <p style={{ display: "flex", gap: 8, alignItems: "center", fontFamily: "var(--nl-font-display)", fontWeight: 600, fontSize: 17, margin: "8px 0 10px" }}>
            <Star size={18} strokeWidth={1.6} style={{ color: "var(--nl-sage-deep)" }} /> Liées à mes devoirs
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
