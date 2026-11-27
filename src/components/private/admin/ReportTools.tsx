"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Plus, Send, Sparkles, Trash2, Undo2 } from "lucide-react";
import { addHomework, addWinMilestone, deleteDraftReport, markFeedbackRead, setReportStatus } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";

export function PublishButton({ reportId, status }: { reportId: string; status: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const published = status === "published";
  return (
    <Button
      variant={published ? "secondary" : "primary"}
      block
      disabled={pending}
      onClick={() => {
        if (!published && !confirm("Publier ce compte rendu ? Le client pourra le lire immédiatement.")) return;
        if (published && !confirm("Repasser en brouillon ? Le compte rendu ne sera plus visible par le client.")) return;
        start(async () => {
          const r = await setReportStatus(reportId, published ? "draft" : "published");
          if (!r.ok) return toast(r.error, "error");
          toast(
            published
              ? "Repassé en brouillon."
              : r.email === "sent"
                ? "Publié ! Le client a été prévenu par e-mail."
                : r.email === "skipped"
                  ? "Publié (e-mail non envoyé : Resend non configuré)."
                  : "Publié.",
          );
          router.refresh();
        });
      }}
    >
      {published ? <Undo2 size={16} /> : <Send size={16} />} {pending ? "Un instant…" : published ? "Repasser en brouillon" : "Publier"}
    </Button>
  );
}

export function AddHomework({ reportId, templates }: { reportId: string; templates: { id: string; title: string }[] }) {
  const [tpl, setTpl] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const add = (templateId?: string) =>
    start(async () => {
      const r = await addHomework(reportId, templateId);
      if (!r.ok) toast(r.error, "error");
      setTpl("");
      router.refresh();
    });
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <select className={f.input} style={{ flex: "1 1 220px", maxWidth: 360 }} value={tpl} onChange={(e) => (setTpl(e.target.value), e.target.value && add(e.target.value))} aria-label="Ajouter un exercice depuis un modèle" disabled={pending}>
        <option value="">Ajouter depuis un modèle…</option>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
          </option>
        ))}
      </select>
      <Button variant="secondary" size="sm" disabled={pending} onClick={() => add()}>
        <Plus size={14} /> Exercice vierge
      </Button>
    </div>
  );
}

export function AddWin({ reportId }: { reportId: string }) {
  const [t, setT] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
      <input className={f.input} style={{ flex: "1 1 240px" }} value={t} onChange={(e) => setT(e.target.value)} placeholder="Petite victoire pour la frise (ex. Premier rappel en longe réussi)" aria-label="Petite victoire" />
      <Button
        variant="secondary"
        size="sm"
        disabled={pending || !t.trim()}
        onClick={() =>
          start(async () => {
            const r = await addWinMilestone(reportId, t);
            if (!r.ok) return toast(r.error, "error");
            setT("");
            toast("Ajoutée à la frise de progression.");
            router.refresh();
          })
        }
      >
        <Sparkles size={14} /> Ajouter à la frise
      </Button>
    </div>
  );
}

export function MarkRead({ feedbackId }: { feedbackId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markFeedbackRead(feedbackId);
          router.refresh();
        })
      }
    >
      <CheckCheck size={14} /> Marquer comme lu
    </Button>
  );
}

export function DeleteDraft({ reportId, dogId }: { reportId: string; dogId: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm("Supprimer définitivement ce brouillon (devoirs et notes privées compris) ?")) return;
        start(async () => {
          const r = await deleteDraftReport(reportId);
          if (!r.ok) return toast(r.error, "error");
          router.push(`/admin/dossiers/${dogId}?onglet=comptes-rendus`);
        });
      }}
    >
      <Trash2 size={14} /> Supprimer ce brouillon
    </Button>
  );
}
