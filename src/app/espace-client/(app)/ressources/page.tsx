import { FolderHeart } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { visibleResources } from "@/lib/espace/data";
import { videoEmbed } from "@/lib/video";
import { EmptyState, PageHeader } from "@/components/private/ui";
import { ResourceLibrary, type Res } from "@/components/private/espace/ResourceLibrary";

export const metadata = { title: "Mes ressources" };

/*
 * Rendu rapide : aucune URL signée n'est générée ici (elles l'étaient pour
 * chaque élément à chaque visite). L'URL est demandée à l'ouverture d'une fiche.
 */
export default async function RessourcesPage({ searchParams }: { searchParams: Promise<{ fiche?: string }> }) {
  const [{ fiche }, { duo, client, readOnly }] = await Promise.all([searchParams, getEspaceContext()]);
  const supabase = await createClient();
  const [{ list, linkedIds, assignedIds }, { data: favs }, { data: prefs }] = await Promise.all([
    visibleResources(supabase, duo.id),
    supabase.from("resource_favorites").select("resource_id").eq("client_id", client.id),
    supabase.from("client_preferences").select("resources_seen_at").eq("client_id", client.id).maybeSingle(),
  ]);
  const seen = prefs?.resources_seen_at ?? null;
  const items: Res[] = list.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    kind: (r.kind === "video" && !r.storage_path ? "link" : r.kind) as Res["kind"],
    externalUrl: r.storage_path ? null : r.external_url,
    embed: r.kind === "link" || r.kind === "video" ? videoEmbed(r.external_url) : null,
    linked: linkedIds.has(r.id) || assignedIds.has(r.id),
    troubleshooting: r.is_troubleshooting,
    hasContent: Array.isArray(r.content) && r.content.length > 0,
    isNew: !!seen && r.created_at > seen,
  }));
  return (
    <>
      <PageHeader eyebrow="Bibliothèque" title="Mes ressources" lead="Fiches, vidéos et exercices pour avancer entre les séances." />
      {items.length === 0 ? (
        <EmptyState icon={FolderHeart} title="La bibliothèque se remplit bientôt" text="Amandine y déposera des fiches et des vidéos adaptées à votre duo." />
      ) : (
        <ResourceLibrary items={items} openId={fiche} favorites={(favs ?? []).map((f) => f.resource_id)} readOnly={readOnly} />
      )}
    </>
  );
}
