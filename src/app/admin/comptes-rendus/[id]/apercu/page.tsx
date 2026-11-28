import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadReportView } from "@/lib/espace/report";
import { ButtonLink, Notice } from "@/components/private/ui";
import { ReportNotebook } from "@/components/private/espace/ReportNotebook";

export const metadata = { title: "Aperçu client" };

export default async function ReportPreview({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  // forClient: false pour voir aussi un brouillon ; les notes privées ne sont jamais chargées.
  const view = await loadReportView(supabase, id, { forClient: false });
  if (!view) notFound();
  const { data: dog } = await supabase.from("dogs").select("name").eq("id", view.report.dog_id).single();
  return (
    <div style={{ maxWidth: 860, margin: "0 auto" }}>
      <div style={{ marginBottom: 12 }}>
        <ButtonLink href={`/admin/comptes-rendus/${id}`} variant="ghost" size="sm">
          <ArrowLeft size={16} /> Retour à l&apos;éditeur
        </ButtonLink>
      </div>
      <div style={{ marginBottom: 14 }}>
        <Notice tone="lock" icon={Eye}>
          Aperçu tel que le client le verra{view.report.status === "draft" ? " après publication (actuellement en brouillon, invisible pour lui)" : ""}. Les notes privées n&apos;y figurent pas.
        </Notice>
      </div>
      <ReportNotebook view={{ ...view, media: view.media }} dogName={dog?.name ?? ""} readOnly resourceHref={() => "/admin/ressources"} exerciseHref={null} />
    </div>
  );
}
