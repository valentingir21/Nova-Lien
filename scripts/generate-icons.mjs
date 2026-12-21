/**
 * Icônes du site : logo rond complet de Nova Lien (le même rond que dans l'en-tête).
 *   node scripts/generate-icons.mjs
 * Source : public/logo-novalien.png (original 1080 x 1350), recadré comme src/assets/logo-carre.png.
 * Les fichiers sortent dans scripts/.icons-out/ (non versionné) ; les copier ensuite :
 *   favicon.ico, icon.png, apple-icon.png -> src/app/
 *   apple-icon.png -> public/icons/apple-touch-icon.png ; icon-192.png, icon-512.png, icon-maskable-512.png -> public/icons/
 */
import sharp from "sharp";
import { writeFileSync, mkdirSync } from "node:fs";
const ROOT = new URL("../", import.meta.url).pathname;
const SRC = ROOT + "public/logo-novalien.png";
const CROP = { left: 23, top: 163, width: 1022, height: 1022 }; // carré de logo-carre.png (rond de l'en-tête)
const OUT = ROOT + "scripts/.icons-out/"; mkdirSync(OUT, { recursive: true });
const CREAM = "#fbfaf4";
// Couleur du fond du logo, lue dans l'original (pour l'icône maskable).
const { data: px } = await sharp(SRC).extract({ left: 5, top: 5, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const GREEN = { r: px[0], g: px[1], b: px[2] };
console.log("vert du logo", GREEN);

/** Disque du logo, diamètre d, bords anticrénelés, transparent autour. */
async function disk(d) {
  let img = sharp(SRC).extract(CROP).resize(d, d, { kernel: "lanczos3" });
  if (d <= 48) img = img.sharpen({ sigma: 0.5 });
  const rgb = await img.removeAlpha().raw().toBuffer();
  // masque : cercle rendu à 8x puis réduit, pour un bord net et anticrénelé
  const S = d * 8;
  const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}" fill="#fff"/></svg>`))
    .extractChannel(3).resize(d, d, { kernel: "lanczos3" }).raw().toBuffer({ resolveWithObject: true });
  const mc = m.info.channels;
  const rgba = Buffer.alloc(d * d * 4);
  for (let i = 0; i < d * d; i++) { rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = m.data[i * mc]; }
  return sharp(rgba, { raw: { width: d, height: d, channels: 4 } }).png().toBuffer();
}
const margin = (n) => Math.round(n * 0.015);
async function icon(n, bg) {
  const m = margin(n), d = n - 2 * m;
  const base = sharp({ create: { width: n, height: n, channels: 4, background: bg ?? { r: 0, g: 0, b: 0, alpha: 0 } } });
  const out = await base.composite([{ input: await disk(d), left: m, top: m }]).png().toBuffer();
  // fond opaque (apple-icon) : second passage pour retirer le canal alpha
  return bg ? sharp(out).flatten({ background: bg }).removeAlpha().png({ compressionLevel: 9 }).toBuffer() : sharp(out).png({ compressionLevel: 9 }).toBuffer();
}
const files = {
  "icon-16.png": await icon(16), "icon-32.png": await icon(32), "icon-48.png": await icon(48),
  "icon.png": await icon(192),
  "apple-icon.png": await icon(180, CREAM),
  "icon-192.png": await icon(192), "icon-512.png": await icon(512),
};
// maskable : fond vert plein, rond dans la zone sûre (80 %)
{
  const n = 512, d = Math.round(n * 0.8), o = Math.round((n - d) / 2);
  files["icon-maskable-512.png"] = await sharp({ create: { width: n, height: n, channels: 4, background: { ...GREEN, alpha: 1 } } }).composite([{ input: await disk(d), left: o, top: o }]).png().toBuffer();
  files["icon-maskable-512.png"] = await sharp(files["icon-maskable-512.png"]).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
}
for (const [k, v] of Object.entries(files)) writeFileSync(OUT + k, v);
// favicon.ico : 16, 32, 48 en PNG
const ims = [files["icon-16.png"], files["icon-32.png"], files["icon-48.png"]], sizes = [16, 32, 48];
const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(ims.length, 4);
let off = 6 + 16 * ims.length; const dir = [];
ims.forEach((b, i) => { const e = Buffer.alloc(16); e.writeUInt8(sizes[i] % 256, 0); e.writeUInt8(sizes[i] % 256, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(b.length, 8); e.writeUInt32LE(off, 12); off += b.length; dir.push(e); });
writeFileSync(OUT + "favicon.ico", Buffer.concat([head, ...dir, ...ims]));
console.log("ok", Object.keys(files).join(", "), "favicon.ico");
