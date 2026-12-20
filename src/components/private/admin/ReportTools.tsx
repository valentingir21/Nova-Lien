"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Clock, Copy, Send, Sparkles, Trash2, Undo2 } from "lucide-react";
import { addWinMilestone, copyFromPreviousReport, createBlankReport, openReportForAppointment, deleteDraftReport, markFeedbackRead, reportMissing, scheduleReport, setReportStatus } from "@/app/admin/actions";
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
        start(async () => {
          // Sections clés vides : rappelées avant publication (jamais bloquant), relues au moment du clic.
          if (!published) {
            const missing = await reportMissing(reportId);
            const warn = missing.length ? `Il manque : ${missing.join(", ")}.\n\nPublier quand même ? Le client pourra le lire immédiatement.` : "Publier ce compte rendu ? Le client pourra le lire immédiatement.";
            if (!confirm(warn)) return;
          }
          if (published && !confirm("Repasser en brouillon ? Le compte rendu ne sera plus visible par le client.")) return;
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

/** « Reprendre du compte rendu précédent » : devoirs, matériel et lieu, à ajuster ensuite. */
export function CopyPrevious({ reportId }: { reportId: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await copyFromPreviousReport(reportId);
          if (!r.ok) return toast(r.error, "error");
          toast(r.copied ? `${r.copied} devoir${r.copied > 1 ? "s" : ""} repris, à ajuster` : "Matériel et lieu repris");
          router.refresh();
        })
      }
    >
      <Copy size={15} /> Reprendre du compte rendu précédent
    </Button>
  );
}

/** Publication programmée (« Publier demain à 9 h »). */
export function SchedulePublish({ reportId, scheduledAt, defaultAt }: { reportId: string; scheduledAt: string | null; defaultAt: string }) {
  const [at, setAt] = useState(defaultAt);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const run = (value: string | null) =>
    start(async () => {
      const r = await scheduleReport(reportId, value);
      if (!r.ok) return toast(r.error, "error");
      toast(value ? "Publication programmée" : "Programmation annulée");
      router.refresh();
    });
  if (scheduledAt)
    return (
      <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
        <p style={{ fontSize: 13.5, display: "flex", gap: 6, alignItems: "center" }}>
          <Clock size={15} /> Publication programmée le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(scheduledAt))}
        </p>
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(null)}>
          Annuler la programmation
        </Button>
      </div>
    );
  return (
    <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
      <label style={{ fontSize: 13, fontWeight: 600 }} htmlFor={`sched-${reportId}`}>
        Ou publier plus tard (le client est prévenu à ce moment-là)
      </label>
      <input id={`sched-${reportId}`} type="datetime-local" className={f.input} value={at} onChange={(e) => setAt(e.target.value)} />
      <Button variant="secondary" size="sm" disabled={pending || !at} onClick={() => run(at)}>
        <Clock size={15} /> Programmer
      </Button>
    </div>
  );
}

/** Numéro de séance calculé ; « Corriger » ouvre les champs si besoin. */
export function SessionNumber({ computed, children }: { computed: string; children: React.ReactNode }) {
  const [edit, setEdit] = useState(false);
  return (
    <div style={{ gridColumn: "1 / -1" }}>
      {!edit ? (
        <p style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 15 }}>
          <strong>Séance {computed}</strong>
          <span style={{ fontSize: 13, color: "var(--nl-muted)" }}>calculé à partir du forfait et des rendez-vous réalisés</span>
          <button type="button" className="nl-btn-inline" onClick={() => setEdit(true)}>
            Corriger
          </button>
        </p>
      ) : (
        children
      )}
    </div>
  );
}

/** Panneau « Contexte » à onglets (aide de travail, jamais visible du client). */
export function ContextTabs({ tabs }: { tabs: { id: string; label: string; node: React.ReactNode }[] }) {
  const [cur, setCur] = useState(tabs[0]?.id);
  return (
    <div>
      <div role="tablist" aria-label="Contexte" style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={cur === t.id}
            onClick={() => setCur(t.id)}
            className="nl-btn-inline"
            style={cur === t.id ? { background: "var(--nl-lock-ink)", color: "#fff", borderColor: "var(--nl-lock-ink)" } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" hidden={cur !== t.id}>
          {t.node}
        </div>
      ))}
    </div>
  );
}

/** Nouveau compte rendu depuis la liste : choisir le duo, puis la séance réalisée (ou un compte rendu libre). */
export function NewReportPicker({ duos, sessions }: { duos: { id: string; label: string }[]; sessions: { id: string; dogId: string; label: string }[] }) {
  const [dog, setDog] = useState("");
  const [appt, setAppt] = useState("");
  const [pending, start] = useTransition();
  const mine = sessions.filter((x) => x.dogId === dog);
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <select className={f.input} style={{ flex: "1 1 200px", maxWidth: "100%" }} value={dog} onChange={(e) => (setDog(e.target.value), setAppt(""))} aria-label="Duo">
        <option value="">Choisir le duo…</option>
        {duos.map((d) => (
          <option key={d.id} value={d.id}>
            {d.label}
          </option>
        ))}
      </select>
      <select className={f.input} style={{ flex: "1 1 220px", maxWidth: "100%" }} value={appt} onChange={(e) => setAppt(e.target.value)} disabled={!dog} aria-label="Séance réalisée">
        <option value="">{dog ? (mine.length ? "Choisir la séance réalisée…" : "Compte rendu libre (sans rendez-vous)") : "Puis la séance"}</option>
        {mine.map((x) => (
          <option key={x.id} value={x.id}>
            {x.label}
          </option>
        ))}
      </select>
      <Button size="sm" disabled={!dog || pending} onClick={() => start(() => (appt ? openReportForAppointment(appt) : createBlankReport(dog)))}>
        <Send size={15} /> Rédiger
      </Button>
    </div>
  );
}
