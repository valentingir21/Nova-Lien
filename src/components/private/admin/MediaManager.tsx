"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EyeOff, Link2, Trash2 } from "lucide-react";
import { addMedia, deleteRow } from "@/app/admin/actions";
import { Uploader } from "@/components/private/media/Uploader";
import { Gallery, type ViewItem } from "@/components/private/media/Viewer";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";

/** Photos / vidéos d'un duo ou d'une séance : upload, lien YouTube/Vimeo, suppression. */
export function MediaManager({
  dogId,
  reportId,
  items,
  maxVideoMb,
  hidden = [],
}: {
  dogId: string;
  reportId?: string;
  items: ViewItem[];
  maxVideoMb: number;
  hidden?: string[];
}) {
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const path = reportId ? `/admin/comptes-rendus/${reportId}` : `/admin/dossiers/${dogId}`;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {items.length > 0 && (
        <div>
          <Gallery items={items} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            {items.map((m, i) => (
              <Button
                key={m.id}
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => {
                  if (!confirm("Supprimer ce média ?")) return;
                  start(async () => {
                    const r = await deleteRow("media", m.id, path);
                    if (!r.ok) toast(r.error, "error");
                    router.refresh();
                  });
                }}
              >
                <Trash2 size={14} /> Média {i + 1}
                {hidden.includes(m.id) && <EyeOff size={14} aria-label="masqué au client" />}
              </Button>
            ))}
          </div>
        </div>
      )}
      <div className={f.field}>
        <label className={f.label} htmlFor={`cap-${reportId ?? dogId}`}>Légende (facultative, pour le prochain ajout)</label>
        <input id={`cap-${reportId ?? dogId}`} className={f.input} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ex. Premier rappel réussi en longe" />
      </div>
      <Uploader
        bucket="media"
        prefix={dogId}
        capture
        maxVideoMb={maxVideoMb}
        hint={`Images compressées automatiquement. Vidéos jusqu'à ${maxVideoMb} Mo : au-delà, utilisez un lien YouTube non répertorié ou Vimeo.`}
        onUploaded={async (u) => {
          const r = await addMedia({ dog_id: dogId, report_id: reportId ?? null, kind: u.kind === "video" ? "video" : "image", storage_path: u.path, caption: caption || null });
          if (!r.ok) toast(r.error, "error");
          router.refresh();
        }}
      />
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div className={f.field} style={{ flex: "1 1 260px" }}>
          <label className={f.label} htmlFor={`url-${reportId ?? dogId}`}>Ou un lien vidéo (YouTube non répertorié, Vimeo)</label>
          <input id={`url-${reportId ?? dogId}`} className={f.input} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtu.be/…" />
        </div>
        <Button
          variant="secondary"
          disabled={pending || !url}
          onClick={() =>
            start(async () => {
              const r = await addMedia({ dog_id: dogId, report_id: reportId ?? null, kind: "link", external_url: url, caption: caption || null });
              if (!r.ok) return toast(r.error, "error");
              setUrl("");
              router.refresh();
            })
          }
        >
          <Link2 size={16} /> Ajouter le lien
        </Button>
      </div>
    </div>
  );
}
