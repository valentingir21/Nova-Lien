/**
 * Suppression des métadonnées d'une vidéo MP4 / MOV (iPhone, Android), sans
 * réencodage : les atomes `udta` et `meta` (où se trouvent la position GPS
 * « ©xyz » ou « com.apple.quicktime.location.ISO6709 », le modèle d'appareil,
 * la date de prise de vue…) sont renommés `free` et remplis de zéros, à taille
 * identique. Aucun décalage ne change : les pistes audio et vidéo restent
 * lisibles telles quelles, et rien de la position n'est conservé dans le fichier.
 */

const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "edts", "dinf", "stbl"]);
const SENSITIVE = new Set(["udta", "meta"]);

const type4 = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);

/** Neutralise les atomes sensibles dans un `moov` (modifié en place). Retourne leur nombre. */
export function neuterMetadata(moov: Uint8Array): number {
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
  let count = 0;
  const walk = (start: number, end: number) => {
    let off = start;
    while (off + 8 <= end) {
      let size = view.getUint32(off);
      let header = 8;
      if (size === 1) {
        if (off + 16 > end) return;
        size = Number(view.getBigUint64(off + 8));
        header = 16;
      } else if (size === 0) size = end - off;
      if (size < header || off + size > end) return; // atome incohérent : on s'arrête sans rien casser
      const t = type4(moov, off + 4);
      if (SENSITIVE.has(t)) {
        moov.set([0x66, 0x72, 0x65, 0x65], off + 4); // « free »
        moov.fill(0, off + header, off + size);
        count++;
      } else if (CONTAINERS.has(t)) {
        walk(off + header, off + size);
      }
      off += size;
    }
  };
  // Le tampon commence par l'en-tête du moov lui-même.
  walk(0, moov.byteLength);
  return count;
}

/** Position et taille de l'atome `moov` de premier niveau (lecture par petits morceaux). */
export async function findMoov(read: (start: number, end: number) => Promise<Uint8Array>, total: number): Promise<{ offset: number; size: number } | null> {
  let off = 0;
  for (let guard = 0; off + 8 <= total && guard < 10000; guard++) {
    const h = await read(off, Math.min(off + 16, total));
    const v = new DataView(h.buffer, h.byteOffset, h.byteLength);
    let size = v.getUint32(0);
    if (size === 1 && h.byteLength >= 16) size = Number(v.getBigUint64(8));
    else if (size === 0) size = total - off;
    if (size < 8) return null;
    if (type4(h, 4) === "moov") return { offset: off, size };
    off += size;
  }
  return null;
}
