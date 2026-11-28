import { LibraryBig, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { REPORT_PHRASE_SECTIONS } from "@/lib/schemas/options";
import { Card, Collapsible, PageHeader } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, TextField } from "@/components/private/fields/AutosaveField";
import { NewTemplate } from "@/components/private/admin/SmallActions";
import { TemplateLibrary } from "@/components/private/admin/ExerciseTools";
import { createExerciseTemplate } from "@/app/admin/exercise-actions";
import { frequencyLabel } from "@/lib/domain/exercises";
import { DeleteButton } from "@/components/private/admin/PackageTools";

export const metadata = { title: "Modèles" };

export default async function TemplatesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: tpls }, { data: lib }, { data: levels }, { data: steps }, { data: uses }] = await Promise.all([
    supabase.from("templates").select("*").eq("kind", "phrase").order("position").order("created_at"),
    supabase.from("exercise_templates").select("id, title, category, status, is_example, frequency_type, frequency_target").order("category").order("title"),
    supabase.from("exercise_template_levels").select("template_id"),
    supabase.from("exercise_template_steps").select("template_id"),
    supabase.from("duo_exercises").select("template_id, dog_id").not("template_id", "is", null),
  ]);
  const phrases = tpls ?? [];
  const count = (rows: { template_id: string | null }[] | null, id: string) => (rows ?? []).filter((r) => r.template_id === id).length;
  const rows = (lib ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    status: t.status,
    is_example: t.is_example,
    frequency: frequencyLabel(t.frequency_type, t.frequency_target),
    levels: count(levels, t.id),
    steps: count(steps, t.id),
    uses: new Set((uses ?? []).filter((u) => u.template_id === t.id).map((u) => u.dog_id)).size,
  }));
  const categories = [...new Set(rows.map((r) => r.category).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr"));
  return (
    <>
      <PageHeader eyebrow="Contenus" title="Modèles" lead="Votre bibliothèque d'exercices (étapes, niveaux, médias) et vos phrases types, à réutiliser pour chaque duo." />
      <Collapsible title={`Bibliothèque d'exercices (${rows.length})`} icon={LibraryBig} defaultOpen>
        <div style={{ marginBottom: 12 }}>
          <form action={createExerciseTemplate}>
            <button type="submit" className="nl-btn-inline" style={{ minHeight: 44, display: "inline-flex", gap: 6, alignItems: "center" }}>
              <Plus size={16} /> Nouvel exercice
            </button>
          </form>
        </div>
        <TemplateLibrary rows={rows} categories={categories} />
      </Collapsible>
      <div style={{ height: 12 }} />
      {REPORT_PHRASE_SECTIONS.map((sec) => {
        const list = phrases.filter((p) => p.section === sec.value);
        return (
          <Collapsible key={sec.value} title={`Phrases types : ${sec.label} (${list.length})`}>
            <div style={{ display: "grid", gap: 10 }}>
              {list.map((t) => (
                <Card key={t.id} tone="cream">
                  <AutosaveScope initialAt={t.updated_at} showStamp={false}>
                    <FieldGrid>
                      <TextField target={{ table: "templates", id: t.id, field: "title" }} label="Titre court (bouton)" initial={t.title} full />
                      <TextField target={{ table: "templates", id: t.id, field: "body" }} label="Texte inséré" initial={t.body} multiline rows={3} full />
                    </FieldGrid>
                  </AutosaveScope>
                  <DeleteButton table="templates" id={t.id} path="/admin/modeles" label="Supprimer" confirmText="Supprimer cette phrase type ?" />
                </Card>
              ))}
              <div>
                <NewTemplate kind="phrase" section={sec.value} label="Nouvelle phrase type" />
              </div>
            </div>
          </Collapsible>
        );
      })}
    </>
  );
}
