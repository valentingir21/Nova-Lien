"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Heading2, Image as ImageIcon, Lightbulb, List, ListOrdered, Pilcrow, Trash2, Video } from "lucide-react";
import { saveArticle } from "@/app/admin/actions";
import { BLOCK_LABELS, type Block } from "@/lib/content/blocks";
import { Uploader } from "@/components/private/media/Uploader";
import { ArticleView } from "@/components/private/media/ArticleView";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import a from "./admin.module.css";

const NEW: Record<Block["type"], Block> = {
  h2: { type: "h2", text: "" },
  p: { type: "p", text: "" },
  ul: { type: "ul", items: [""] },
  ol: { type: "ol", items: [""] },
  tip: { type: "tip", text: "" },
  image: { type: "image", path: null, caption: "" },
  video: { type: "video", url: "", caption: "" },
};
const ICONS = { h2: Heading2, p: Pilcrow, ul: List, ol: ListOrdered, tip: Lightbulb, image: ImageIcon, video: Video };

/**
 * Éditeur simple de fiche : titres, paragraphes, listes, conseil, images, vidéo.
 * La fiche s'affiche ensuite comme une vraie page sur le téléphone du client.
 */
export function ArticleEditor({ id, initial, images, maxMb }: { id: string; initial: Block[]; images: Record<string, string>; maxMb: number }) {
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const set = (next: Block[]) => {
    setBlocks(next);
    setDirty(true);
  };
  const update = (i: number, b: Block) => set(blocks.map((x, n) => (n === i ? b : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  const save = () =>
    start(async () => {
      const r = await saveArticle(id, blocks);
      if (!r.ok) return toast(r.error, "error");
      setDirty(false);
      toast("Fiche enregistrée");
      router.refresh();
    });

  return (
    <div className={a.tplGrid}>
      <div style={{ display: "grid", gap: 10 }}>
        {blocks.map((b, i) => {
          const Icon = ICONS[b.type];
          return (
            <div key={i} className={a.childRow}>
              <div className={a.childHead}>
                <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                  <Icon size={15} /> {BLOCK_LABELS[b.type]}
                </span>
                <div style={{ display: "flex", gap: 4 }}>
                  <button type="button" className={a.iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">
                    <ArrowUp size={15} />
                  </button>
                  <button type="button" className={a.iconBtn} onClick={() => move(i, 1)} disabled={i === blocks.length - 1} aria-label="Descendre">
                    <ArrowDown size={15} />
                  </button>
                  <button type="button" className={a.iconBtn} onClick={() => set(blocks.filter((_, n) => n !== i))} aria-label="Supprimer le bloc">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              {(b.type === "h2" || b.type === "p" || b.type === "tip") &&
                (b.type === "h2" ? (
                  <input className={a.input} style={{ width: "100%", fontWeight: 700 }} value={b.text} onChange={(e) => update(i, { ...b, text: e.target.value })} aria-label="Titre" placeholder="Titre de la partie" />
                ) : (
                  <textarea className={a.input} style={{ width: "100%" }} rows={b.type === "tip" ? 2 : 4} value={b.text} onChange={(e) => update(i, { ...b, text: e.target.value })} aria-label={BLOCK_LABELS[b.type]} />
                ))}
              {(b.type === "ul" || b.type === "ol") && (
                <textarea
                  className={a.input}
                  style={{ width: "100%" }}
                  rows={Math.max(3, b.items.length + 1)}
                  value={b.items.join("\n")}
                  onChange={(e) => update(i, { ...b, items: e.target.value.split("\n") })}
                  aria-label="Éléments, un par ligne"
                  placeholder="Un élément par ligne"
                />
              )}
              {b.type === "image" && (
                <div style={{ display: "grid", gap: 8 }}>
                  {b.path ? (
                    <p style={{ fontSize: 13.5 }}>
                      <Check size={14} /> Image ajoutée{images[b.path] ? "" : " (visible après enregistrement)"}
                    </p>
                  ) : (
                    <Uploader bucket="resources" prefix="fiches" accept="image/*" multiple={false} compact capture maxVideoMb={maxMb} label="Ajouter l'image" onUploaded={(u) => update(i, { ...b, path: u.path })} />
                  )}
                  <input className={a.input} value={b.caption ?? ""} onChange={(e) => update(i, { ...b, caption: e.target.value })} placeholder="Légende (facultatif)" aria-label="Légende" />
                </div>
              )}
              {b.type === "video" && (
                <div style={{ display: "grid", gap: 8 }}>
                  <input className={a.input} type="url" value={b.url} onChange={(e) => update(i, { ...b, url: e.target.value })} placeholder="Lien YouTube (non répertorié) ou Vimeo" aria-label="Lien de la vidéo" />
                  <input className={a.input} value={b.caption ?? ""} onChange={(e) => update(i, { ...b, caption: e.target.value })} placeholder="Légende (facultatif)" aria-label="Légende" />
                </div>
              )}
            </div>
          );
        })}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(Object.keys(NEW) as Block["type"][]).map((t) => {
            const Icon = ICONS[t];
            return (
              <Button key={t} size="sm" variant="ghost" onClick={() => set([...blocks, structuredClone(NEW[t])])}>
                <Icon size={15} /> {BLOCK_LABELS[t]}
              </Button>
            );
          })}
        </div>
        <div style={{ position: "sticky", bottom: 16, display: "flex", gap: 10, alignItems: "center" }}>
          <Button onClick={save} disabled={pending || !dirty}>
            <Check size={16} /> {dirty ? "Enregistrer la fiche" : "Enregistrée"}
          </Button>
        </div>
      </div>
      <aside>
        <p style={{ fontWeight: 650, marginBottom: 8 }}>Comme le client la lira</p>
        <div className={a.tplPreview} style={{ padding: 0 }}>
          <ArticleView blocks={blocks} images={images} />
        </div>
      </aside>
    </div>
  );
}
