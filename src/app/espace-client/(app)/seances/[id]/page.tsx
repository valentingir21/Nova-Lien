import { notFound } from "next/navigation";
import { ArrowLeft, Download, Flag, Footprints, MessageSquareHeart, Sparkles, TriangleAlert } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadReportView } from "@/lib/espace/report";
import { env } from "@/lib/env";
import { ButtonLink, Card, PageHeader } from "@/components/private/ui";
import { ReportNotebook } from "@/components/private/espace/ReportNotebook";
import { FeedbackForm } from "@/components/private/espace/FeedbackForm";
import { FloatingFeedback } from "@/components/private/espace/FloatingFeedback";
import p from "@/components/private/espace/pages.module.css";

/** Première phrase d'un texte (encadré « À retenir », 3 lignes maximum). */
function firstSentence(t: string) {
  const one = t.split(/(?<=[.!?])\s+/)[0].trim();
  return one.length > 180 ? `${one.slice(0, 177)}…` : one;
}

export const metadata = { title: "Compte rendu" };

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { duo, readOnly } = await getEspaceContext();
  const supabase = await createClient();
  const view = await loadReportView(supabase, id, { forClient: true });
  if (!view || view.report.dog_id !== duo.id) notFound();
  const r = view.report;

  return (
    <>
      <div style={{ marginBottom: 12 }}>
        <ButtonLink href="/espace-client/seances" variant="ghost" size="sm">
          <ArrowLeft size={16} strokeWidth={1.6} /> Toutes les séances
        </ButtonLink>
      </div>
      <PageHeader
        eyebrow="Compte rendu"
        title={r.session_number ? `Séance ${r.session_number}${r.session_total ? ` sur ${r.session_total}` : ""}` : "Séance"}
        actions={
          <ButtonLink href={`/api/pdf/compte-rendu/${r.id}`} variant="secondary" size="sm" target="_blank">
            <Download size={16} strokeWidth={1.6} /> PDF
          </ButtonLink>
        }
      />
      {(r.goal || view.exercises.length > 0 || r.vigilance) && (
        <section className={p.keep} aria-labelledby="a-retenir">
          <h2 id="a-retenir">
            <Sparkles size={17} strokeWidth={1.7} /> À retenir
          </h2>
          <ul>
            {r.goal && (
              <li>
                <Flag size={16} strokeWidth={1.7} aria-hidden="true" />
                <span>{firstSentence(r.goal)}</span>
              </li>
            )}
            {view.exercises.length > 0 && (
              <li>
                <Footprints size={16} strokeWidth={1.7} aria-hidden="true" />
                <span>
                  D&apos;ici la prochaine fois : {view.exercises.map((e) => e.title).join(", ")}.
                </span>
              </li>
            )}
            {r.vigilance && (
              <li>
                <TriangleAlert size={16} strokeWidth={1.7} aria-hidden="true" />
                <span>{firstSentence(r.vigilance)}</span>
              </li>
            )}
          </ul>
        </section>
      )}
      <nav className={p.toc} aria-label="Sommaire du compte rendu">
        {[
          ["etat", "État du jour", true],
          ["objectif", "Objectif", !!r.goal],
          ["travaille", "Travaillé", r.worked_themes.length > 0 || !!r.worked_details],
          ["reussites", "Réussites", !!r.wins],
          ["vigilance", "Vigilance", !!r.vigilance],
          ["devoirs", "Prochaine étape", true],
          ["mon-retour", "Mon retour", true],
        ]
          .filter((x) => x[2])
          .map(([id, label]) => (
            <a key={id as string} href={`#${id}`}>
              {label as string}
            </a>
          ))}
      </nav>
      <ReportNotebook view={view} dogName={duo.name} readOnly={readOnly} />

      <Card pad="lg" style={{ marginTop: 16 }} id="mon-retour">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <MessageSquareHeart size={24} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
          <h2 style={{ fontSize: 20 }}>Mon retour</h2>
        </div>
        <FeedbackForm reportId={r.id} dogId={duo.id} initial={view.feedback} media={view.feedbackMedia} readOnly={readOnly} maxVideoMb={env.videoMaxMb} />
      </Card>
      {!view.feedback?.submitted_at && !readOnly && <FloatingFeedback />}
    </>
  );
}
