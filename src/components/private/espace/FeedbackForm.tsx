"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, Trash2 } from "lucide-react";
import { ensureFeedback, submitFeedback, addFeedbackMedia, removeFeedbackMedia } from "@/app/espace-client/actions";
import { AutosaveScope, FieldGrid, SliderField, TextField, MOOD_GRADIENT } from "@/components/private/fields/AutosaveField";
import { Uploader } from "@/components/private/media/Uploader";
import { Gallery, type ViewItem } from "@/components/private/media/Viewer";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import { fmtStamp } from "@/lib/domain/dates";

type Feedback = {
  id: string;
  rating: number | null;
  between_text: string | null;
  exercises_done: string | null;
  difficulties: string | null;
  questions: string | null;
  submitted_at: string | null;
  updated_at: string;
} | null;

export function FeedbackForm({
  reportId,
  dogId,
  initial,
  media,
  readOnly,
  maxVideoMb,
}: {
  reportId: string;
  dogId: string;
  initial: Feedback;
  media: ViewItem[];
  readOnly: boolean;
  maxVideoMb: number;
}) {
  const [fb, setFb] = useState<Feedback>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  if (!fb) {
    return (
      <div style={{ textAlign: "center", padding: "8px 0" }}>
        <p style={{ color: "var(--nl-body)", marginBottom: 14 }}>
          Comment s&apos;est passé l&apos;entre-deux séances ? Vos impressions aident Amandine à préparer la suite.
        </p>
        <Button
          disabled={readOnly || pending}
          onClick={() =>
            start(async () => {
              const res = await ensureFeedback(reportId, dogId);
              if (!res.ok) return toast(res.error, "error");
              setFb({ id: res.id, rating: null, between_text: null, exercises_done: null, difficulties: null, questions: null, submitted_at: null, updated_at: new Date().toISOString() });
            })
          }
        >
          {pending ? "Un instant…" : "Remplir mon retour"}
        </Button>
      </div>
    );
  }

  const target = (field: string) => ({ table: "client_feedback", id: fb.id, field });
  return (
    <AutosaveScope readOnly={readOnly} showStamp={false}>
      <FieldGrid>
        <SliderField
          target={target("rating")}
          initial={fb.rating}
          label="Comment s'est passé l'entre-deux séances ?"
          gradient={MOOD_GRADIENT}
          scale={["Difficile", "Très bien"]}
        />
        <TextField target={target("between_text")} initial={fb.between_text} label="En quelques mots" multiline rows={3} placeholder="Ce que vous avez ressenti, observé…" />
        <TextField target={target("exercises_done")} initial={fb.exercises_done} label="Les exercices que nous avons réalisés" multiline rows={3} />
        <TextField target={target("difficulties")} initial={fb.difficulties} label="Ce qui a été difficile" multiline rows={3} />
        <TextField target={target("questions")} initial={fb.questions} label="Mes questions pour la prochaine fois" multiline rows={3} full />
      </FieldGrid>

      <div style={{ marginTop: 18 }}>
        <p style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>Photos ou courtes vidéos (facultatif)</p>
        {media.length > 0 && (
          <div style={{ marginBottom: 10 }}>
            <Gallery items={media} />
            {!readOnly && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {media.map((m, i) => (
                  <Button
                    key={m.id}
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      start(async () => {
                        const r = await removeFeedbackMedia(m.id);
                        if (!r.ok) toast(r.error, "error");
                        router.refresh();
                      })
                    }
                  >
                    <Trash2 size={14} strokeWidth={1.6} /> Retirer le média {i + 1}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
        {!readOnly && (
          <Uploader
            bucket="media"
            prefix={`${dogId}/feedback`}
            capture
            compact
            maxVideoMb={maxVideoMb}
            label="Montrez-nous un exercice"
            hint={`Vidéos jusqu'à ${maxVideoMb} Mo.`}
            onUploaded={async (u) => {
              const r = await addFeedbackMedia({ feedbackId: fb.id, dogId, path: u.path, kind: u.kind === "video" ? "video" : "image" });
              if (!r.ok) toast(r.error, "error");
              router.refresh();
            }}
          />
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
        <p style={{ fontSize: 13, color: "var(--nl-muted)" }}>
          {fb.submitted_at ? `Envoyé à Amandine le ${fmtStamp(fb.submitted_at)}. Vous pouvez encore le compléter.` : "Enregistré automatiquement. Envoyez-le quand vous êtes prêt(e)."}
        </p>
        <Button
          disabled={readOnly || pending}
          onClick={() =>
            start(async () => {
              const r = await submitFeedback(fb.id);
              if (!r.ok) return toast(r.error, "error");
              setFb({ ...fb, submitted_at: new Date().toISOString() });
              toast("Merci ! Amandine a bien reçu votre retour.");
            })
          }
        >
          <Send size={16} strokeWidth={1.6} /> {fb.submitted_at ? "Renvoyer la mise à jour" : "Envoyer à Amandine"}
        </Button>
      </div>
    </AutosaveScope>
  );
}
