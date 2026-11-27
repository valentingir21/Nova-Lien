import { Route, Target } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadTimeline } from "@/lib/espace/timeline";
import { Card, PageHeader } from "@/components/private/ui";
import { ObjectivesForm } from "@/components/private/espace/ObjectivesForm";
import { Timeline } from "@/components/private/espace/Timeline";

export const metadata = { title: "Nos objectifs" };

export default async function ObjectifsPage() {
  const { duo, readOnly } = await getEspaceContext();
  const supabase = await createClient();
  const [{ data: obj }, timeline] = await Promise.all([
    supabase.from("duo_objectives").select("*").eq("dog_id", duo.id).maybeSingle(),
    loadTimeline(supabase, duo.id, { reportHref: (id) => `/espace/seances/${id}` }),
  ]);
  const by = obj?.updated_by ? (await supabase.rpc("profile_name", { uid: obj.updated_by })).data : null;

  return (
    <>
      <PageHeader eyebrow="Ensemble" title="Nos objectifs" lead={`Ce qui compte pour vous et ${duo.name}, et le chemin déjà parcouru.`} />
      <div className="nl-two" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 16, alignItems: "start" }}>
        <Card pad="lg">
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
            <Target size={22} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
            <h2 style={{ fontSize: 19 }}>Nos objectifs</h2>
          </div>
          <p style={{ fontSize: 14, color: "var(--nl-muted)", marginBottom: 18 }}>
            Vous pouvez compléter et modifier ces réponses à tout moment : elles sont enregistrées automatiquement et Amandine les voit.
          </p>
          <ObjectivesForm dogId={duo.id} initial={obj} stampBy={by} readOnly={readOnly} />
        </Card>
        <Card tone="cream" pad="lg" id="progression">
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 18 }}>
            <Route size={22} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
            <h2 style={{ fontSize: 19 }}>Carnet de progression</h2>
          </div>
          <Timeline items={timeline} />
        </Card>
      </div>
    </>
  );
}
