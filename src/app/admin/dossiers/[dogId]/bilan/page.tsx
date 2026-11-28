import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DOG_SECTIONS, OWNER_SECTIONS, readValue } from "@/lib/schemas/duoSections";
import { SectionFields } from "@/components/private/admin/SectionFields";
import { ProblemsTable } from "@/components/private/admin/ProblemsTable";
import { ObjectivesForm } from "@/components/private/espace/ObjectivesForm";
import { BilanFrame } from "@/components/private/admin/BilanFrame";

export const metadata = { title: "Bilan" };

/** Mode bilan : la fiche du duo, section par section (sans aucune note privée). */
export default async function BilanPage({ params }: { params: Promise<{ dogId: string }> }) {
  await requireAdmin();
  const { dogId } = await params;
  const supabase = await createClient();
  const { data: dog } = await supabase.from("dogs").select("*").eq("id", dogId).maybeSingle();
  if (!dog) notFound();
  const [{ data: client }, { data: problems }, { data: objectives }] = await Promise.all([
    supabase.from("clients").select("*").eq("id", dog.client_id).single(),
    supabase.from("duo_problems").select("id, problem, since, situations, actions_taken, mental_load, duo_problem_private(human_attitude, visible_to_client)").eq("dog_id", dogId).order("position"),
    supabase.from("duo_objectives").select("*").eq("dog_id", dogId).maybeSingle(),
  ]);
  if (!client) notFound();
  const vals = (row: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.map((k) => [k, readValue(row, k)]));
  const screens = [
    ...OWNER_SECTIONS.map((sec) => ({
      id: sec.id,
      title: sec.title,
      node: <SectionFields table="clients" id={client.id} fields={sec.fields} values={vals(client as unknown as Record<string, unknown>, sec.fields.map((f) => f.key))} />,
    })),
    ...DOG_SECTIONS.map((sec) => ({
      id: sec.id,
      title: sec.id === "informations" ? `${dog.name} : carte d'identité` : sec.title,
      node: <SectionFields table="dogs" id={dog.id} fields={sec.fields} values={vals(dog as unknown as Record<string, unknown>, sec.fields.map((f) => f.key))} />,
    })),
    {
      id: "problematiques",
      title: "Les problématiques",
      node: (
        <ProblemsTable
          dogId={dog.id}
          rows={(problems ?? []).map(({ duo_problem_private: pv, ...p }) => {
            const priv = (Array.isArray(pv) ? pv[0] : pv) as { human_attitude: string | null; visible_to_client: boolean } | null;
            return { ...p, human_attitude: priv?.human_attitude ?? null, attitude_visible: priv?.visible_to_client ?? false };
          })}
        />
      ),
    },
    { id: "objectifs", title: "Les objectifs, ensemble", node: <ObjectivesForm dogId={dog.id} initial={objectives} stampBy={null} readOnly={false} voice="admin" /> },
  ];
  return <BilanFrame screens={screens} exitHref={`/admin/dossiers/${dog.id}?onglet=fiche`} title={`${dog.name} et ${client.first_name}`} />;
}
