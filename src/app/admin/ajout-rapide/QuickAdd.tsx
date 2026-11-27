"use client";

import { useState, useTransition } from "react";
import { Check, Dog } from "lucide-react";
import { addMedia, createResource } from "@/app/admin/actions";
import { Uploader } from "@/components/private/media/Uploader";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";
import p from "@/components/private/espace/pages.module.css";

type DogOpt = { id: string; name: string; owner: string; photo: string | null; todayReport: string | null };

/** Ajout rapide sur téléphone : choisir le duo, prendre la photo, légender. En trois gestes. */
export function QuickAdd({ dogs, maxMb }: { dogs: DogOpt[]; maxMb: number }) {
  const [dogId, setDogId] = useState<string | null>(dogs.length === 1 ? dogs[0].id : null);
  const [target, setTarget] = useState<"seance" | "duo" | "bibliotheque">("seance");
  const [caption, setCaption] = useState("");
  const [q, setQ] = useState("");
  const [count, setCount] = useState(0);
  const [, start] = useTransition();
  const toast = useToast();
  const dog = dogs.find((d) => d.id === dogId);
  const effTarget = target === "seance" && !dog?.todayReport ? "duo" : target;
  const shown = dogs.filter((d) => !q || `${d.name} ${d.owner}`.toLowerCase().includes(q.toLowerCase())).slice(0, 12);

  return (
    <div style={{ display: "grid", gap: 18, maxWidth: 560 }}>
      <section>
        <p style={{ fontWeight: 700, marginBottom: 8 }}>1. Le duo</p>
        <input className={f.input} type="search" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} aria-label="Rechercher un duo" />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 8 }}>
          {shown.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDogId(d.id)}
              aria-pressed={dogId === d.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 8,
                minHeight: 56,
                borderRadius: 16,
                border: dogId === d.id ? "2px solid var(--nl-sage)" : "1px solid var(--nl-border)",
                background: dogId === d.id ? "var(--nl-sage-mist)" : "#fff",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{ width: 40, height: 40, borderRadius: 12, overflow: "hidden", background: "var(--nl-sage-soft)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {d.photo ? <img src={d.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Dog size={18} />}
              </span>
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 14 }}>{d.name}</strong>
                <span style={{ fontSize: 12, color: "var(--nl-muted)" }}>{d.owner}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {dog && (
        <section>
          <p style={{ fontWeight: 700, marginBottom: 8 }}>2. Rattacher à</p>
          <div className={p.filters}>
            {[
              { v: "seance" as const, l: dog.todayReport ? "La séance du jour" : "Séance du jour (aucune)", disabled: !dog.todayReport },
              { v: "duo" as const, l: "La fiche du duo" },
              { v: "bibliotheque" as const, l: "La bibliothèque" },
            ].map((o) => (
              <button key={o.v} type="button" disabled={"disabled" in o && o.disabled} className={`${p.filter} ${effTarget === o.v ? p.filterOn : ""}`} onClick={() => setTarget(o.v)}>
                {o.l}
              </button>
            ))}
          </div>
          <div className={f.field} style={{ marginTop: 10 }}>
            <label className={f.label} htmlFor="qa-cap">Légende</label>
            <input id="qa-cap" className={f.input} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ex. Rappel réussi au parc" />
          </div>
        </section>
      )}

      {dog && (
        <section>
          <p style={{ fontWeight: 700, marginBottom: 8 }}>3. Photo ou vidéo</p>
          <Uploader
            bucket={effTarget === "bibliotheque" ? "resources" : "media"}
            prefix={effTarget === "bibliotheque" ? "fiches" : dog.id}
            capture
            maxVideoMb={maxMb}
            label="Prendre ou choisir"
            onUploaded={(u) =>
              new Promise<void>((resolve) =>
                start(async () => {
                  const r =
                    effTarget === "bibliotheque"
                      ? await createResource({ title: caption || `Média du ${new Date().toLocaleDateString("fr-FR")}`, kind: u.kind === "video" ? "video" : "image", storage_path: u.path })
                      : await addMedia({ dog_id: dog.id, report_id: effTarget === "seance" ? dog.todayReport : null, kind: u.kind === "video" ? "video" : "image", storage_path: u.path, caption: caption || null });
                  if (!r.ok) toast(r.error, "error");
                  else {
                    setCount((c) => c + 1);
                    toast("Ajouté !");
                  }
                  resolve();
                }),
              )
            }
          />
          {count > 0 && (
            <p style={{ marginTop: 10, color: "var(--nl-sage-dark)", fontWeight: 600, display: "flex", gap: 6, alignItems: "center" }}>
              <Check size={16} /> {count} fichier{count > 1 ? "s" : ""} ajouté{count > 1 ? "s" : ""}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
