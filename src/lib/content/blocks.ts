/**
 * Contenu « fiche à lire » : une liste de blocs simples, rédigée par Amandine
 * dans l'admin et affichée nativement sur téléphone (pas de PDF à zoomer).
 */
export type Block =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "image"; path?: string | null; url?: string | null; caption?: string | null }
  | { type: "video"; url: string; caption?: string | null };

export const BLOCK_LABELS: Record<Block["type"], string> = {
  h2: "Titre",
  p: "Paragraphe",
  ul: "Liste à puces",
  ol: "Étapes numérotées",
  tip: "Encadré conseil",
  image: "Image",
  video: "Vidéo (YouTube, Vimeo)",
};

/** Nettoie un contenu reçu (admin) : types connus, textes bornés, 80 blocs maximum. */
export function sanitizeBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  const out: Block[] = [];
  for (const b of raw.slice(0, 80)) {
    if (!b || typeof b !== "object") continue;
    const x = b as Record<string, unknown>;
    switch (x.type) {
      case "h2":
      case "p":
      case "tip":
        out.push({ type: x.type, text: str(x.text, x.type === "h2" ? 200 : 4000) });
        break;
      case "ul":
      case "ol":
        out.push({ type: x.type, items: (Array.isArray(x.items) ? x.items : []).slice(0, 40).map((i) => str(i, 600)) });
        break;
      case "image":
        out.push({ type: "image", path: str(x.path, 300) || null, caption: str(x.caption, 300) || null });
        break;
      case "video":
        out.push({ type: "video", url: str(x.url, 500), caption: str(x.caption, 300) || null });
        break;
    }
  }
  return out;
}

/** Texte brut (recherche, résumé). */
export function blocksText(blocks: Block[]): string {
  return blocks
    .map((b) => ("text" in b ? b.text : "items" in b ? b.items.join(" ") : "caption" in b ? (b.caption ?? "") : ""))
    .join(" ");
}
