import { BookOpenText, FileText, FolderHeart, Image as ImageIcon, Link2, PencilLine, Plus, Video } from "lucide-react";
import { createArticle } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { RESOURCE_CATEGORIES } from "@/lib/schemas/options";
import { Badge, Card, Collapsible, EmptyState, PageHeader } from "@/components/private/ui";
import { AutosaveScope, FieldGrid, SelectField, TextField, YesNoField } from "@/components/private/fields/AutosaveField";
import { ResourceCreate } from "@/components/private/admin/ResourceCreate";
import { Assignments, RemoveResource } from "@/components/private/admin/SmallActions";

export const metadata = { title: "Ressources" };
const ICON = { pdf: FileText, video: Video, image: ImageIcon, link: Link2, article: BookOpenText };

export default async function AdminResources() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: list }, { data: dogs }, { data: assigns }] = await Promise.all([
    supabase.from("resources").select("*").order("created_at", { ascending: false }),
    supabase.from("dogs").select("id, name, clients(first_name)").is("archived_at", null).order("name"),
    supabase.from("resource_assignments").select("resource_id, dog_id"),
  ]);
  const dogOpts = (dogs ?? []).map((d) => ({ id: d.id, label: `${d.name} (${(d.clients as unknown as { first_name: string }).first_name})` }));
  return (
    <>
      <PageHeader eyebrow="Contenus" title="Bibliothèque de ressources" lead="Fiches PDF, vidéos, images et liens, visibles par tous les clients ou par certains duos." />
      <div style={{ marginBottom: 14 }}>
        <Collapsible title="Ajouter une ressource" icon={Plus} defaultOpen={(list ?? []).length === 0}>
          <form action={createArticle} style={{ marginBottom: 14 }}>
            <button type="submit" className="nl-btn-inline" style={{ minHeight: 44, display: "inline-flex", gap: 6, alignItems: "center" }}>
              <PencilLine size={16} /> Rédiger une fiche (lisible sur téléphone)
            </button>
          </form>
          <ResourceCreate maxMb={env.videoMaxMb} />
        </Collapsible>
      </div>
      {(list ?? []).length === 0 && <EmptyState icon={FolderHeart} title="Bibliothèque vide" text="Ajoutez votre première fiche : elle pourra être liée aux devoirs des comptes rendus." />}
      <div style={{ display: "grid", gap: 10 }}>
        {(list ?? []).map((r) => {
          const Icon = ICON[r.kind as keyof typeof ICON] ?? FileText;
          return (
            <Card key={r.id}>
              <details>
                <summary style={{ listStyle: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
                  <Icon size={20} strokeWidth={1.5} style={{ color: "var(--nl-sage-deep)" }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <strong>{r.title}</strong>
                    <span style={{ display: "block", fontSize: 13, color: "var(--nl-muted)" }}>{r.category ?? "Sans thème"}</span>
                  </span>
                  {r.is_troubleshooting && <Badge tone="warm">Si ça bloque</Badge>}
                  <Badge tone={r.visibility === "all" ? "sage" : "neutral"}>{r.visibility === "all" ? "Tous les clients" : "Certains duos"}</Badge>
                  {!r.published && <Badge tone="neutral">Masquée</Badge>}
                </summary>
                <div style={{ marginTop: 16, display: "grid", gap: 14 }}>
                  <AutosaveScope initialAt={r.updated_at}>
                    <FieldGrid>
                      <TextField target={{ table: "resources", id: r.id, field: "title" }} label="Titre" initial={r.title} />
                      <TextField target={{ table: "resources", id: r.id, field: "category" }} label="Thème" initial={r.category} hint={RESOURCE_CATEGORIES.join(", ")} />
                      <TextField target={{ table: "resources", id: r.id, field: "description" }} label="Description" initial={r.description} multiline rows={2} full />
                      {!r.storage_path && <TextField target={{ table: "resources", id: r.id, field: "external_url" }} label="Lien" type="url" initial={r.external_url} full />}
                      <SelectField target={{ table: "resources", id: r.id, field: "visibility" }} label="Visibilité" initial={r.visibility} allowEmpty={false} options={[{ value: "all", label: "Tous les clients" }, { value: "selected", label: "Seulement les duos choisis" }]} />
                      <YesNoField target={{ table: "resources", id: r.id, field: "is_troubleshooting" }} label="Fiche « Pourquoi ça ne fonctionne pas ? »" initial={r.is_troubleshooting} />
                      <YesNoField target={{ table: "resources", id: r.id, field: "published" }} label="Publiée" labels={["Oui", "Masquée"]} initial={r.published} />
                    </FieldGrid>
                  </AutosaveScope>
                  <div>
                    <p style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>Attribuer à des duos (mise en avant dans leur espace)</p>
                    <Assignments resourceId={r.id} dogs={dogOpts} assigned={(assigns ?? []).filter((x) => x.resource_id === r.id).map((x) => x.dog_id)} />
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {(r.kind === "article" || r.kind === "pdf") && (
                      <a href={`/admin/ressources/${r.id}`} className="nl-btn-inline" style={{ display: "inline-flex", alignItems: "center", minHeight: 40, textDecoration: "none" }}>
                        <PencilLine size={15} style={{ marginRight: 6 }} /> {Array.isArray(r.content) && r.content.length ? "Modifier la fiche rédigée" : "Rédiger la version lisible sur téléphone"}
                      </a>
                    )}
                    <RemoveResource id={r.id} />
                  </div>
                </div>
              </details>
            </Card>
          );
        })}
      </div>
    </>
  );
}
