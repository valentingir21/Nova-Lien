"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createResource } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { Uploader } from "@/components/private/media/Uploader";
import { useToast } from "@/components/private/ui/Toast";
import { RESOURCE_CATEGORIES, RESOURCE_KINDS } from "@/lib/schemas/options";
import f from "@/components/private/fields/fields.module.css";

export function ResourceCreate({ maxMb }: { maxMb: number }) {
  const [form, setForm] = useState({ title: "", kind: "pdf", category: "", description: "", external_url: "" });
  const [path, setPath] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  const isLink = form.kind === "link";
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {error && <p role="alert" style={{ color: "var(--nl-danger)", fontSize: 14 }}>{error}</p>}
      <div className={f.grid}>
        <div className={f.field}>
          <label className={f.label} htmlFor="r-title">Titre</label>
          <input id="r-title" className={f.input} value={form.title} onChange={set("title")} />
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="r-kind">Type</label>
          <select id="r-kind" className={f.input} value={form.kind} onChange={(e) => (setForm({ ...form, kind: e.target.value }), setPath(null))}>
            {RESOURCE_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="r-cat">Thème</label>
          <input id="r-cat" className={f.input} list="r-cats" value={form.category} onChange={set("category")} />
          <datalist id="r-cats">{RESOURCE_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="r-desc">Description courte</label>
          <input id="r-desc" className={f.input} value={form.description} onChange={set("description")} />
        </div>
        {isLink || form.kind === "video" ? (
          <div className={`${f.field} ${f.full}`}>
            <label className={f.label} htmlFor="r-url">{isLink ? "Lien" : "Lien YouTube non répertorié ou Vimeo (ou déposez un fichier ci-dessous)"}</label>
            <input id="r-url" type="url" className={f.input} value={form.external_url} onChange={set("external_url")} placeholder="https://" />
          </div>
        ) : null}
      </div>
      {!isLink && (
        path ? (
          <p style={{ padding: 12, borderRadius: 12, background: "var(--nl-sage-mist)", fontSize: 14 }}>Fichier prêt.</p>
        ) : (
          <Uploader
            bucket="resources"
            prefix="fiches"
            multiple={false}
            accept={form.kind === "pdf" ? "application/pdf" : form.kind === "image" ? "image/*" : "video/*"}
            maxVideoMb={maxMb}
            label={form.kind === "pdf" ? "Déposer la fiche PDF" : form.kind === "image" ? "Déposer l'image" : "Déposer la vidéo"}
            onUploaded={(u) => setPath(u.path)}
          />
        )
      )}
      <div>
        <Button
          disabled={pending || !form.title}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await createResource({
                title: form.title,
                kind: form.kind as "pdf",
                category: form.category || null,
                description: form.description || null,
                storage_path: path,
                external_url: form.external_url || null,
              });
              if (!r.ok) return setError(r.error);
              toast("Ressource ajoutée à la bibliothèque.");
              setForm({ title: "", kind: "pdf", category: "", description: "", external_url: "" });
              setPath(null);
              router.refresh();
            })
          }
        >
          <Plus size={16} /> Ajouter à la bibliothèque
        </Button>
      </div>
    </div>
  );
}
