"use server";

import { z } from "zod";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sanitizeBlocks, type Block } from "@/lib/content/blocks";

/**
 * URL signée d'une ressource, générée à l'OUVERTURE (et non pour toute la liste
 * au rendu de la page). La RLS décide de l'accès : un client n'obtient que ce
 * qui lui est visible.
 */
export async function getResourceAccess(id: string): Promise<{ url: string | null; content: Block[] | null; images: Record<string, string> }> {
  const empty = { url: null, content: null, images: {} };
  if (!(await getViewer()) || !z.string().uuid().safeParse(id).success) return empty;
  const supabase = await createClient();
  const { data: r } = await supabase.from("resources").select("storage_path, external_url, content").eq("id", id).eq("published", true).maybeSingle();
  if (!r) return empty;
  const content = sanitizeBlocks(r.content);
  const imgPaths = content.flatMap((b) => (b.type === "image" && b.path ? [b.path] : []));
  const paths = [...(r.storage_path ? [r.storage_path] : []), ...imgPaths];
  const { data: signed } = paths.length ? await supabase.storage.from("resources").createSignedUrls(paths, 3600) : { data: [] };
  const map = new Map((signed ?? []).filter((x) => x.path && x.signedUrl).map((x) => [x.path as string, x.signedUrl]));
  return {
    url: r.storage_path ? (map.get(r.storage_path) ?? null) : r.external_url,
    content: content.length ? content : null,
    images: Object.fromEntries(imgPaths.filter((p) => map.has(p)).map((p) => [p, map.get(p)!])),
  };
}

/** Dernière visite de la bibliothèque (pastille « Nouveau » pour ce qui a été partagé depuis). */
export async function markResourcesSeen() {
  const viewer = await getViewer();
  if (!viewer?.clientId || viewer.role !== "client") return;
  const supabase = await createClient();
  await supabase.from("client_preferences").update({ resources_seen_at: new Date().toISOString() }).eq("client_id", viewer.clientId);
}
