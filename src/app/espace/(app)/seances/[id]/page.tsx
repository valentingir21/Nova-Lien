import { notFound } from "next/navigation";
import { ArrowLeft, Download, MessageSquareHeart } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadReportView } from "@/lib/espace/report";
import { env } from "@/lib/env";
import { ButtonLink, Card, PageHeader } from "@/components/private/ui";
import { ReportNotebook } from "@/components/private/espace/ReportNotebook";
import { FeedbackForm } from "@/components/private/espace/FeedbackForm";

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
        <ButtonLink href="/espace/seances" variant="ghost" size="sm">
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
      <ReportNotebook view={view} dogName={duo.name} readOnly={readOnly} />

      <Card pad="lg" style={{ marginTop: 16 }} id="mon-retour">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <MessageSquareHeart size={24} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
          <h2 style={{ fontSize: 20 }}>Mon retour</h2>
        </div>
        <FeedbackForm reportId={r.id} dogId={duo.id} initial={view.feedback} media={view.feedbackMedia} readOnly={readOnly} maxVideoMb={env.videoMaxMb} />
      </Card>
    </>
  );
}
