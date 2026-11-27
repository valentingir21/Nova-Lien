import { LibraryBig } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { REPORT_PHRASE_SECTIONS } from "@/lib/schemas/options";
import { Card, Collapsible, PageHeader } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, SelectField, TextField } from "@/components/private/fields/AutosaveField";
import { NewTemplate } from "@/components/private/admin/SmallActions";
import { DeleteButton } from "@/components/private/admin/PackageTools";

export const metadata = { title: "Modèles" };

export default async function TemplatesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: tpls }, { data: resources }] = await Promise.all([
    supabase.from("templates").select("*").order("position").order("created_at"),
    supabase.from("resources").select("id, title").order("title"),
  ]);
  const exercises = (tpls ?? []).filter((t) => t.kind === "exercise");
  const phrases = (tpls ?? []).filter((t) => t.kind === "phrase");
  const resOpts = (resources ?? []).map((r) => ({ value: r.id, label: r.title }));
  return (
    <>
      <PageHeader eyebrow="Contenus" title="Modèles" lead="Exercices et phrases types réutilisables dans les comptes rendus, pour ne plus se répéter." />
      <Collapsible title={`Exercices (${exercises.length})`} icon={LibraryBig} defaultOpen>
        <div style={{ display: "grid", gap: 10 }}>
          {exercises.map((t) => (
            <Card key={t.id} tone="cream">
              <AutosaveScope initialAt={t.updated_at} showStamp={false}>
                <FieldGrid>
                  <TextField target={{ table: "templates", id: t.id, field: "title" }} label="Titre" initial={t.title} />
                  <SelectField target={{ table: "templates", id: t.id, field: "resource_id" }} label="Fiche liée" initial={t.resource_id} options={resOpts} />
                  <TextField target={{ table: "templates", id: t.id, field: "body" }} label="Description" initial={t.body} multiline rows={2} full />
                  <TextField target={{ table: "templates", id: t.id, field: "level" }} label="Niveau par défaut" initial={t.level} />
                  <TextField target={{ table: "templates", id: t.id, field: "frequency" }} label="Fréquence par défaut" initial={t.frequency} />
                  <TextField target={{ table: "templates", id: t.id, field: "duration" }} label="Durée par défaut" initial={t.duration} />
                </FieldGrid>
              </AutosaveScope>
              <DeleteButton table="templates" id={t.id} path="/admin/modeles" label="Supprimer" confirmText="Supprimer ce modèle ?" />
            </Card>
          ))}
          <div>
            <NewTemplate kind="exercise" label="Nouvel exercice" />
          </div>
        </div>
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
