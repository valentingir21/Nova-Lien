import { FolderHeart } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { resourceUrls, visibleResources } from "@/lib/espace/data";
import { videoEmbed } from "@/lib/storage";
import { EmptyState, PageHeader } from "@/components/private/ui";
import { ResourceLibrary, type Res } from "@/components/private/espace/ResourceLibrary";

export const metadata = { title: "Mes ressources" };

export default async function RessourcesPage({ searchParams }: { searchParams: Promise<{ fiche?: string }> }) {
  const [{ fiche }, { duo }] = await Promise.all([searchParams, getEspaceContext()]);
  const supabase = await createClient();
  const { list, linkedIds, assignedIds } = await visibleResources(supabase, duo.id);
  const urls = await resourceUrls(supabase, list.map((r) => r.storage_path));
  const items: Res[] = list.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    kind: (r.kind === "video" && !r.storage_path ? "link" : r.kind) as Res["kind"],
    url: r.storage_path ? urls.get(r.storage_path) ?? null : r.external_url,
    embed: r.kind === "link" || r.kind === "video" ? videoEmbed(r.external_url) : null,
    linked: linkedIds.has(r.id) || assignedIds.has(r.id),
    troubleshooting: r.is_troubleshooting,
  }));
  return (
    <>
      <PageHeader eyebrow="Bibliothèque" title="Mes ressources" lead="Fiches, vidéos et exercices pour avancer entre les séances." />
      {items.length === 0 ? (
        <EmptyState icon={FolderHeart} title="La bibliothèque se remplit bientôt" text="Amandine y déposera des fiches et des vidéos adaptées à votre duo." />
      ) : (
        <ResourceLibrary items={items} openId={fiche} />
      )}
    </>
  );
}
