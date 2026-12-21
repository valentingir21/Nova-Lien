"use client";

import { useActionState, useState, useTransition } from "react";
import { ExternalLink, Star, Trash2 } from "lucide-react";
import { changePassword, requestDeletion, submitTestimonial } from "@/app/espace-client/actions";
import { Button, ButtonLink } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";

const msg = (t: "error" | "info", text: string) => (
  <p
    role={t === "error" ? "alert" : "status"}
    style={{ padding: "10px 14px", borderRadius: 12, fontSize: 14, background: t === "error" ? "var(--nl-danger-soft)" : "var(--nl-sage-mist)", color: t === "error" ? "var(--nl-danger)" : "var(--nl-sage-dark)" }}
  >
    {text}
  </p>
);

export function PasswordForm({ readOnly }: { readOnly: boolean }) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 12 }}>
      {state?.error && msg("error", state.error)}
      {state?.info && msg("info", state.info)}
      <div className={f.grid}>
        <div className={f.field}>
          <label className={f.label} htmlFor="pw">Nouveau mot de passe</label>
          <input id="pw" name="password" type="password" autoComplete="new-password" className={f.input} disabled={readOnly} />
          <span className={f.hint}>10 caractères minimum, avec une lettre et un chiffre.</span>
        </div>
        <div className={f.field}>
          <label className={f.label} htmlFor="pw2">Confirmation</label>
          <input id="pw2" name="confirm" type="password" autoComplete="new-password" className={f.input} disabled={readOnly} />
        </div>
      </div>
      <div>
        <Button type="submit" variant="secondary" disabled={readOnly || pending}>
          {pending ? "Un instant…" : "Modifier mon mot de passe"}
        </Button>
      </div>
    </form>
  );
}

export function TestimonialForm({
  readOnly,
  defaultName,
  dogId,
  googleUrl,
  existing,
}: {
  readOnly: boolean;
  defaultName: string;
  dogId: string;
  googleUrl: string | null;
  /** Avis déjà envoyé : affiché avec son statut, et modifiable. */
  existing: { id: string; content: string; author_name: string; status: string } | null;
}) {
  const [state, action, pending] = useActionState(submitTestimonial, undefined);
  const [editing, setEditing] = useState(false);
  const shown = existing && !editing;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {shown ? (
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontWeight: 650 }}>Votre avis</span>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                padding: "3px 10px",
                borderRadius: 999,
                background: existing.status === "published" ? "var(--nl-sage-mist)" : "var(--nl-cream)",
                color: existing.status === "published" ? "var(--nl-sage-dark)" : "var(--nl-body)",
              }}
            >
              {existing.status === "published" ? "Publié sur le site" : existing.status === "rejected" ? "Non publié" : "En attente de relecture"}
            </span>
          </div>
          <blockquote style={{ margin: 0, padding: "12px 14px", borderRadius: 14, background: "var(--nl-cream-soft)", fontSize: 15, lineHeight: 1.6, color: "var(--nl-body)", whiteSpace: "pre-line" }}>
            {existing.content}
            <span style={{ display: "block", marginTop: 6, fontWeight: 600, color: "var(--nl-ink)" }}>{existing.author_name}</span>
          </blockquote>
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)} disabled={readOnly}>
              Modifier
            </Button>
          </div>
          {existing.status === "published" && <span className={f.hint}>Une modification repasse par la relecture d&apos;Amandine avant d&apos;être publiée.</span>}
        </div>
      ) : state?.ok && !existing ? (
        msg("info", "Merci pour votre avis ! Il sera publié sur le site après relecture par Amandine.")
      ) : (
        <form action={action} style={{ display: "grid", gap: 12 }}>
          {state?.error && msg("error", state.error)}
          <input type="hidden" name="dog_id" value={dogId} />
          {existing && <input type="hidden" name="id" value={existing.id} />}
          <div className={f.field}>
            <label className={f.label} htmlFor="t-content">Votre avis</label>
            <textarea id="t-content" name="content" rows={4} className={f.input} disabled={readOnly} defaultValue={existing?.content ?? ""} placeholder="Ce que l'accompagnement vous a apporté, à vous et à votre chien…" />
          </div>
          <div className={f.field}>
            <label className={f.label} htmlFor="t-name">Signé</label>
            <input id="t-name" name="author_name" defaultValue={existing?.author_name ?? defaultName} className={f.input} disabled={readOnly} />
            <span className={f.hint}>Seul ce prénom (et le nom de votre chien) apparaîtra sur le site.</span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button type="submit" disabled={readOnly || pending}>
              <Star size={16} strokeWidth={1.6} /> {pending ? "Envoi…" : existing ? "Enregistrer mon avis" : "Envoyer mon avis"}
            </Button>
            {existing && (
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Annuler
              </Button>
            )}
          </div>
        </form>
      )}
      {googleUrl && (
        <div>
          <ButtonLink href={googleUrl} variant="secondary" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} strokeWidth={1.6} /> Laisser aussi un avis Google
          </ButtonLink>
        </div>
      )}
    </div>
  );
}

export function DeletionRequest({ readOnly }: { readOnly: boolean }) {
  const [step, setStep] = useState(0);
  const [pending, start] = useTransition();
  const toast = useToast();
  if (step === 2) return msg("info", "Votre demande a bien été transmise à Amandine. Elle vous recontactera sous un mois au plus tard.");
  return step === 0 ? (
    <Button variant="danger" disabled={readOnly} onClick={() => setStep(1)}>
      <Trash2 size={16} strokeWidth={1.6} /> Demander la suppression de mes données
    </Button>
  ) : (
    <div style={{ display: "grid", gap: 10 }}>
      <p style={{ fontSize: 14.5, color: "var(--nl-body)" }}>
        Cette demande entraînera la suppression définitive de votre dossier, de vos comptes rendus, photos et vidéos. Souhaitez-vous la confirmer ?
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button
          variant="danger"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await requestDeletion();
              if (!r.ok) toast(r.error, "error");
              else setStep(2);
            })
          }
        >
          Oui, je confirme ma demande
        </Button>
        <Button variant="ghost" onClick={() => setStep(0)}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
