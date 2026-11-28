import { describe, expect, it } from "vitest";
import { findMoov, neuterMetadata } from "@/lib/media/mp4";

/** Construit un atome : taille (4 octets) + type + contenu. */
function atom(type: string, ...children: Uint8Array[]): Uint8Array {
  const body = children.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(8 + body);
  new DataView(out.buffer).setUint32(0, 8 + body);
  out.set([...type].map((c) => c.charCodeAt(0)), 4);
  let off = 8;
  for (const c of children) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}
const text = (t: string) => new TextEncoder().encode(t);

describe("suppression des métadonnées vidéo (GPS)", () => {
  const gps = text("+48.8584+002.2945/");
  const mdat = atom("mdat", text("IMAGES-ET-SON"));
  const moov = atom(
    "moov",
    atom("mvhd", new Uint8Array(20)),
    atom("trak", atom("tkhd", new Uint8Array(12)), atom("udta", atom("©xyz", gps))),
    atom("meta", atom("keys", text("com.apple.quicktime.location.ISO6709")), atom("ilst", gps)),
    atom("udta", atom("©xyz", gps)),
  );
  const file = new Uint8Array([...atom("ftyp", text("qt  ")), ...mdat, ...moov]);

  it("trouve le moov et neutralise udta / meta, à taille identique", async () => {
    const found = await findMoov(async (a, b) => file.slice(a, b), file.length);
    expect(found).toEqual({ offset: file.length - moov.length, size: moov.length });
    const copy = file.slice(found!.offset, found!.offset + found!.size);
    expect(neuterMetadata(copy)).toBe(3);
    expect(copy.length).toBe(moov.length);
    const asText = new TextDecoder("latin1").decode(copy);
    expect(asText).not.toContain("48.8584");
    expect(asText).not.toContain("ISO6709");
    expect(asText).toContain("mvhd");
    expect(asText).toContain("tkhd");
    expect(asText).toContain("free");
  });

  it("ne touche pas aux données audio et vidéo (mdat)", () => {
    const copy = moov.slice();
    neuterMetadata(copy);
    expect(new TextDecoder().decode(file.slice(16, 16 + mdat.length))).toContain("IMAGES-ET-SON");
  });

  it("un atome incohérent n'est pas modifié", () => {
    const broken = moov.slice();
    new DataView(broken.buffer).setUint32(8, 9999);
    const before = broken.slice();
    neuterMetadata(broken);
    expect(broken.slice(8, 16)).toEqual(before.slice(8, 16));
  });
});
