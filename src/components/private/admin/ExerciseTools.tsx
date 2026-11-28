"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, BadgeCheck, Check, CirclePause, CirclePlay, Copy, Eye, FilePlus2, Flag, Plus, RefreshCw, Search, Send, Trash2, X } from "lucide-react";
import {
  addTemplateChild,
  attachStepMedia,
  assignExercise,
  deleteExercise,
  deleteTemplateChild,
  insertSinceSummary,
  markThreadRead,
  moveTemplateChild,
  replyThread,
  setExerciseLevel,
  setExerciseStatus,
  setTemplateStatus,
  toggleTemplateMedia,
} from "@/app/admin/exercise-actions";
import { Badge, Button } from "@/components/private/ui";
import { Uploader } from "@/components/private/media/Uploader";
import { useToast } from "@/components/private/ui/Toast";
import a from "./admin.module.css";

function useAction() {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okText?: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast(res.error ?? "Action impossible.", "error");
      else {
        if (okText) toast(okText);
        after?.();
        router.refresh();
      }
    });
  return { pending, run };
}

/* ============================ Bibliothèque ============================ */

export type TemplateRow = { id: string; title: string; category: string | null; status: string; is_example: boolean; frequency: string; levels: number; steps: number; uses: number };

/** Liste des modèles avec recherche et filtres (catégorie, statut). */
export function TemplateLibrary({ rows, categories }: { rows: TemplateRow[]; categories: string[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (!n || r.title.toLowerCase().includes(n) || (r.category ?? "").toLowerCase().includes(n)) && (!cat || r.category === cat) && (!status || r.status === status));
  }, [rows, q, cat, status]);
  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <label style={{ position: "relative", flex: "1 1 220px" }}>
          <span className="nl-visually-hidden">Rechercher un modèle</span>
          <Search size={16} style={{ position: "absolute", left: 12, top: 14, color: "var(--nl-muted)" }} />
          <input className={a.input} style={{ paddingLeft: 36, width: "100%" }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un exercice…" />
        </label>
        <select className={a.input} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie">
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select className={a.input} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Statut">
          <option value="">Publiés et brouillons</option>
          <option value="published">Publiés</option>
          <option value="draft">Brouillons</option>
        </select>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {list.length === 0 && <p style={{ color: "var(--nl-muted)", fontSize: 14 }}>Aucun modèle ne correspond.</p>}
        {list.map((r) => (
          <Link key={r.id} href={`/admin/modeles/exercices/${r.id}`} className={a.libRow}>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 650 }}>{r.title}</p>
              <p style={{ fontSize: 13, color: "var(--nl-muted)", marginTop: 2 }}>
                {[r.category, r.frequency, `${r.levels} niveau${r.levels > 1 ? "x" : ""}`, `${r.steps} étape${r.steps > 1 ? "s" : ""}`, r.uses ? `utilisé par ${r.uses} duo${r.uses > 1 ? "s" : ""}` : null].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
              {r.is_example && <Badge tone="lock">Exemple à adapter</Badge>}
              <Badge tone={r.status === "published" ? "success" : "warm"} dot>
                {r.status === "published" ? "Publié" : "Brouillon"}
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function TemplateStatus({ id, status }: { id: string; status: string }) {
  const { pending, run } = useAction();
  return status === "published" ? (
    <Button variant="secondary" size="sm" disabled={pending} onClick={() => run(() => setTemplateStatus(id, "draft"), "Repassé en brouillon")}>
      Repasser en brouillon
    </Button>
  ) : (
    <Button size="sm" disabled={pending} onClick={() => run(() => setTemplateStatus(id, "published"), "Modèle publié")}>
      <Check size={15} /> Publier le modèle
    </Button>
  );
}

export function AddChild({ table, templateId, label }: { table: "exercise_template_levels" | "exercise_template_steps"; templateId: string; label: string }) {
  const { pending, run } = useAction();
  return (
    <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => addTemplateChild(table, templateId))}>
      <Plus size={15} /> {label}
    </Button>
  );
}

export function ChildControls({ table, id, first, last }: { table: "exercise_template_levels" | "exercise_template_steps"; id: string; first: boolean; last: boolean }) {
  const { pending, run } = useAction();
  return (
    <div style={{ display: "flex", gap: 4 }}>
      <button type="button" className={a.iconBtn} disabled={pending || first} onClick={() => run(() => moveTemplateChild(table, id, -1))} aria-label="Monter">
        <ArrowUp size={15} />
      </button>
      <button type="button" className={a.iconBtn} disabled={pending || last} onClick={() => run(() => moveTemplateChild(table, id, 1))} aria-label="Descendre">
        <ArrowDown size={15} />
      </button>
      <button
        type="button"
        className={a.iconBtn}
        disabled={pending}
        onClick={() => confirm("Supprimer cet élément ?") && run(() => deleteTemplateChild(table, id))}
        aria-label="Supprimer"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export function MediaPicker({ templateId, resources, selected }: { templateId: string; resources: { id: string; title: string; kind: string }[]; selected: string[] }) {
  const { pending, run } = useAction();
  const [q, setQ] = useState("");
  const list = resources.filter((r) => !q || r.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <input className={a.input} style={{ width: "100%", marginBottom: 8 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer les ressources…" aria-label="Filtrer les ressources" />
      <div style={{ display: "grid", gap: 6, maxHeight: 260, overflowY: "auto" }}>
        {list.map((r) => {
          const on = selected.includes(r.id);
          return (
            <label key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, minHeight: 40, cursor: "pointer" }}>
              <input type="checkbox" checked={on} disabled={pending} onChange={() => run(() => toggleTemplateMedia(templateId, r.id, !on))} />
              <span>
                {r.title} <span style={{ color: "var(--nl-muted)" }}>({r.kind === "link" ? "vidéo en ligne" : r.kind === "pdf" ? "PDF" : r.kind === "video" ? "vidéo" : "photo"})</span>
              </span>
            </label>
          );
        })}
      </div>
      <p style={{ fontSize: 12.5, color: "var(--nl-muted)", marginTop: 8 }}>
        Les médias viennent de la page <Link href="/admin/ressources">Ressources</Link> : ajoutez-y une vidéo, une photo, un PDF ou un lien YouTube non répertorié, puis cochez-le ici. Un même média sert à plusieurs exercices.
      </p>
    </div>
  );
}

export function RefreshPreview() {
  const router = useRouter();
  return (
    <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
      <RefreshCw size={14} /> Actualiser l&apos;aperçu
    </Button>
  );
}

/* ============================ Assignation ============================ */

export function AssignExercise({ dogId, reportId, templates }: { dogId: string; reportId?: string; templates: { id: string; title: string; category: string | null }[] }) {
  const { pending, run } = useAction();
  const [tpl, setTpl] = useState("");
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <select className={a.input} value={tpl} onChange={(e) => setTpl(e.target.value)} aria-label="Modèle d'exercice" style={{ flex: "1 1 220px" }}>
        <option value="">Choisir dans la bibliothèque…</option>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.category ? `${t.category} : ` : ""}
            {t.title}
          </option>
        ))}
      </select>
      <Button size="sm" disabled={pending || !tpl} onClick={() => run(() => assignExercise({ dogId, templateId: tpl, reportId }), "Exercice ajouté")}>
        <Plus size={15} /> Ajouter
      </Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => assignExercise({ dogId, reportId }), "Exercice libre ajouté")}>
        <FilePlus2 size={15} /> Exercice libre
      </Button>
    </div>
  );
}

export function LevelControl({ exerciseId, current, levels }: { exerciseId: string; current: number | null; levels: { position: number; name: string }[] }) {
  const { pending, run } = useAction();
  const [v, setV] = useState(current ?? 1);
  if (levels.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <select className={a.input} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Niveau">
        {levels.map((l) => (
          <option key={l.position} value={l.position}>
            Niveau {l.position} : {l.name}
          </option>
        ))}
      </select>
      <Button size="sm" variant={v > (current ?? 0) ? "primary" : "secondary"} disabled={pending || v === current} onClick={() => run(() => setExerciseLevel({ exerciseId, level: v }), v > (current ?? 0) ? "Niveau validé, jalon ajouté chez le client" : "Niveau modifié")}>
        <BadgeCheck size={15} /> {v > (current ?? 0) ? "Valider ce niveau" : "Changer de niveau"}
      </Button>
    </div>
  );
}

export function ExerciseStatusButtons({ id, status, path }: { id: string; status: string; path: string }) {
  const { pending, run } = useAction();
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {status === "active" && (
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setExerciseStatus(id, "paused"), "Exercice en pause")}>
          <CirclePause size={15} /> Mettre en pause
        </Button>
      )}
      {status !== "active" && (
        <Button variant="secondary" size="sm" disabled={pending} onClick={() => run(() => setExerciseStatus(id, "active"), "Exercice réactivé")}>
          <CirclePlay size={15} /> Réactiver
        </Button>
      )}
      {status !== "done" && (
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => setExerciseStatus(id, "done"), "Exercice clôturé")}>
          <Flag size={15} /> Clôturer
        </Button>
      )}
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => confirm("Supprimer cet exercice et tout son historique ? (Préférez « Clôturer » pour garder l'historique.)") && run(() => deleteExercise(id, path), "Exercice supprimé")}>
        <Trash2 size={15} /> Supprimer
      </Button>
    </div>
  );
}

/* ============================ Échanges ============================ */

export function ThreadReply({ threadId, kind, exerciseId, nextLevel, unread }: { threadId: string; kind: string; exerciseId: string; nextLevel: { position: number; name: string } | null; unread: boolean }) {
  const { pending, run } = useAction();
  const [body, setBody] = useState("");
  useEffect(() => {
    if (unread) void markThreadRead(threadId);
  }, [threadId, unread]);
  return (
    <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
      <textarea className={a.input} rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Votre réponse, visible par le client dans la fiche de l'exercice" aria-label="Réponse" style={{ width: "100%" }} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <Button size="sm" disabled={pending || !body.trim()} onClick={() => run(() => replyThread({ threadId, body }), "Réponse envoyée", () => setBody(""))}>
          <Send size={15} /> Répondre
        </Button>
        {kind === "level_request" && nextLevel && (
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => setExerciseLevel({ exerciseId, level: nextLevel.position, threadId, message: body.trim() || null }), "Niveau validé")}>
            <BadgeCheck size={15} /> Valider le niveau {nextLevel.position} : {nextLevel.name}
          </Button>
        )}
        {kind === "level_request" && (
          <Button size="sm" variant="ghost" disabled={pending || !body.trim()} onClick={() => run(() => replyThread({ threadId, body, decline: true }), "Réponse envoyée", () => setBody(""))}>
            <X size={15} /> Pas encore (avec votre réponse)
          </Button>
        )}
        {kind !== "level_request" && (
          <Button size="sm" variant="ghost" disabled={pending || !body.trim()} onClick={() => run(() => replyThread({ threadId, body, close: true }), "Réponse envoyée, échange clos", () => setBody(""))}>
            <Check size={15} /> Répondre et clore
          </Button>
        )}
      </div>
    </div>
  );
}

/* ============================ Compte rendu ============================ */

export function InsertSummary({ reportId }: { reportId: string }) {
  const { pending, run } = useAction();
  const [field, setField] = useState<"observations" | "context" | "worked_details" | "vigilance" | "wins">("observations");
  return (
    <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
      <select className={a.input} value={field} onChange={(e) => setField(e.target.value as typeof field)} aria-label="Section du compte rendu">
        <option value="observations">Dans « Observations d&apos;Amandine »</option>
        <option value="context">Dans « Contexte particulier »</option>
        <option value="worked_details">Dans « Ce qu&apos;on a travaillé »</option>
        <option value="wins">Dans « Ce qui a bien marché »</option>
        <option value="vigilance">Dans « Points de vigilance »</option>
      </select>
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => insertSinceSummary(reportId, field), "Résumé inséré, modifiable dans la section")}>
        <Copy size={14} /> Insérer le résumé
      </Button>
    </div>
  );
}

export function PreviewLink({ href }: { href: string }) {
  return (
    <Link href={href} target="_blank" className="nl-btn-inline" style={{ display: "inline-flex", gap: 6, alignItems: "center", minHeight: 40 }}>
      <Eye size={15} /> Voir comme le client
    </Link>
  );
}

/** Bouton d'envoi d'un formulaire serveur, avec confirmation. */
export function ConfirmSubmit({ children, text, variant = "ghost" }: { children: React.ReactNode; text: string; variant?: "ghost" | "secondary" | "danger" }) {
  return (
    <Button
      type="submit"
      variant={variant}
      size="sm"
      onClick={(e) => {
        if (!confirm(text)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}

/** Ajout rapide d'une photo ou vidéo à une étape (envoi direct, depuis le téléphone aussi). */
export function StepMediaUpload({ stepId, stepLabel, maxVideoMb }: { stepId: string; stepLabel: string; maxVideoMb: number }) {
  const router = useRouter();
  const toast = useToast();
  return (
    <Uploader
      bucket="resources"
      prefix="etapes"
      accept="image/*,video/*"
      multiple={false}
      capture
      compact
      maxVideoMb={maxVideoMb}
      label="Photo ou courte vidéo pour cette étape"
      onUploaded={async (u) => {
        if (u.kind === "pdf") return;
        const r = await attachStepMedia({ stepId, path: u.path, kind: u.kind, title: stepLabel });
        if (!r.ok) toast(r.error, "error");
        else router.refresh();
      }}
    />
  );
}
