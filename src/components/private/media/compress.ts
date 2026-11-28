/**
 * Compression d'image dans le navigateur : redimensionnement (2000 px max) et
 * ré-encodage JPEG. Le passage par un canvas supprime toutes les métadonnées
 * EXIF, dont la géolocalisation.
 */
export async function compressImage(file: File, maxSide = 2000, quality = 0.85): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // Format non décodable (certains HEIC) : envoyé tel quel.
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
  return blob ?? file;
}

/**
 * Vidéo : retire la position GPS et les autres métadonnées (sans réencodage,
 * voir src/lib/media/mp4.ts). En cas de format inattendu, le fichier est
 * renvoyé tel quel plutôt que d'être abîmé.
 */
export async function stripVideoMetadata(file: File): Promise<Blob> {
  const { findMoov, neuterMetadata } = await import("@/lib/media/mp4");
  try {
    const read = async (a: number, b: number) => new Uint8Array(await file.slice(a, b).arrayBuffer());
    const moov = await findMoov(read, file.size);
    if (!moov || moov.size > 64 * 1024 * 1024) return file;
    const bytes = await read(moov.offset, moov.offset + moov.size);
    if (neuterMetadata(bytes) === 0) return file;
    return new Blob([file.slice(0, moov.offset), bytes, file.slice(moov.offset + moov.size)], { type: file.type || "video/mp4" });
  } catch {
    return file;
  }
}
