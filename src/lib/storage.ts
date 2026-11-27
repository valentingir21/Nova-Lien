import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";

export type Bucket = "dog-photos" | "media" | "resources";

/** Durée de validité des URLs signées (courte, renouvelée à chaque rendu). */
export const SIGNED_TTL = 60 * 60;

/**
 * URL signée avec le client de session : les policies Storage (alignées sur
 * la RLS) décident si l'utilisateur a le droit de lire le fichier.
 */
export async function signedUrl(supabase: ServerSupabase, bucket: Bucket, path: string | null | undefined, ttl = SIGNED_TTL) {
  if (!path) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, ttl);
  return data?.signedUrl ?? null;
}

export async function signedUrls(supabase: ServerSupabase, bucket: Bucket, paths: (string | null | undefined)[], ttl = SIGNED_TTL) {
  const list = [...new Set(paths.filter(Boolean) as string[])];
  if (list.length === 0) return new Map<string, string>();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(list, ttl);
  const map = new Map<string, string>();
  for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  return map;
}

/** Extrait l'identifiant d'une vidéo YouTube ou Vimeo pour un lecteur intégré. */
export function videoEmbed(url: string | null | undefined): string | null {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}${vm[2] ? `?h=${vm[2]}` : ""}`;
  return null;
}
