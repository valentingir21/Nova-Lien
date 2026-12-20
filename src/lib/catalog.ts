import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Catalogue des prestations, lu par la page publique Services & tarifs.
 * Source unique des prix : Admin > Réglages > Catalogue. Si la base n'est pas
 * joignable (build sans variables), on retombe sur les tarifs actuels du site.
 */
export type PublicForfait = { name: string; sessions: number; price: number; discount: number; pop: boolean; desc: string };

export const FALLBACK_FORFAITS: PublicForfait[] = [
  { name: "Découverte", sessions: 3, price: 150, discount: 0, pop: false, desc: "Pour démarrer ou traiter une problématique ciblée." },
  { name: "Accompagnement", sessions: 5, price: 238, discount: 5, pop: true, desc: "Le plus choisi, pour un travail de fond, structuré et progressif." },
  { name: "Sérénité", sessions: 8, price: 360, discount: 10, pop: false, desc: "Pour un suivi complet et progressif dans la durée." },
  { name: "Approfondi", sessions: 10, price: 425, discount: 15, pop: false, desc: "Pour les cas complexes ou un suivi long terme (chiot, rééducation)." },
];

export async function publicCatalog(): Promise<{ forfaits: PublicForfait[]; sessionPrice: number; bilanPrice: number }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return { forfaits: FALLBACK_FORFAITS, sessionPrice: 50, bilanPrice: 50 };
  try {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await db.from("service_catalog").select("kind, title, sessions_count, price_cents, discount_pct, description, highlighted").eq("active", true).order("position");
    if (error || !data?.length) return { forfaits: FALLBACK_FORFAITS, sessionPrice: 50, bilanPrice: 50 };
    const seance = data.find((d) => d.kind === "seance");
    const bilan = data.find((d) => d.kind === "bilan");
    const forfaits = data
      .filter((d) => d.kind === "forfait")
      .map((d) => ({ name: d.title, sessions: d.sessions_count, price: Math.round(d.price_cents / 100), discount: d.discount_pct, pop: d.highlighted, desc: d.description ?? "" }));
    return {
      forfaits: forfaits.length ? forfaits : FALLBACK_FORFAITS,
      sessionPrice: seance ? Math.round(seance.price_cents / 100) : 50,
      bilanPrice: bilan ? Math.round(bilan.price_cents / 100) : 50,
    };
  } catch {
    return { forfaits: FALLBACK_FORFAITS, sessionPrice: 50, bilanPrice: 50 };
  }
}
