import { createClient } from "@supabase/supabase-js";
import Eyebrow from "@/components/ui/Eyebrow";

type T = { id: string; author_name: string; dog_name: string | null; content: string };

/**
 * Avis validés par Amandine. Lecture serveur (clé secrète, colonnes publiques uniquement).
 * Jamais d'avis d'un dossier de démonstration, même publié par erreur.
 */
async function loadPublished(): Promise<T[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return [];
  try {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await db
      .from("testimonials")
      .select("id, author_name, dog_name, content, clients(is_demo)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(12);
    type Row = T & { clients: { is_demo: boolean } | null };
    return ((data as Row[] | null) ?? [])
      .filter((t) => !t.clients?.is_demo)
      .slice(0, 6)
      .map(({ id, author_name, dog_name, content }) => ({ id, author_name, dog_name, content }));
  } catch {
    return [];
  }
}

const tones = [
  { bg: "#8f9e63", fg: "#fbfaf4", sub: "#ebe2c8" },
  { bg: "#f1ecdc", fg: "#1c2018", sub: "#6b7a44" },
  { bg: "#ffffff", fg: "#1c2018", sub: "#6b7a44" },
];

/** Section sobre, affichée seulement s'il existe au moins un avis publié. */
export default async function Testimonials() {
  const list = await loadPublished();
  if (list.length === 0) return null;
  return (
    <section className="testimonials-section" style={{ padding: "100px 56px", background: "#fbfaf4" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto" }}>
        <Eyebrow>Ils en parlent</Eyebrow>
        <h2
          style={{
            fontFamily: "var(--font-quicksand), system-ui, sans-serif",
            fontWeight: 600,
            fontSize: "clamp(28px, 3vw, 40px)",
            lineHeight: 1.1,
            color: "#1c2018",
            margin: "0 0 40px",
            letterSpacing: "-0.02em",
          }}
        >
          Des duos qui ont <span style={{ color: "#6b7a44" }}>retrouvé leur lien.</span>
        </h2>
        <div className="testimonials-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20 }}>
          {list.map((t, i) => {
            const tone = tones[i % 3];
            return (
              <figure
                key={t.id}
                style={{
                  margin: 0,
                  background: tone.bg,
                  color: tone.fg,
                  border: tone.bg === "#ffffff" ? "1px solid #e8e4d4" : "none",
                  borderRadius: 24,
                  padding: "28px 28px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                <blockquote style={{ margin: 0, fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 16, lineHeight: 1.65 }}>« {t.content} »</blockquote>
                <figcaption style={{ fontFamily: "var(--font-quicksand), system-ui, sans-serif", fontWeight: 600, fontSize: 15, color: tone.sub, marginTop: "auto" }}>
                  {t.author_name}
                  {t.dog_name ? ` et ${t.dog_name}` : ""}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .testimonials-section { padding: 64px 24px !important; }
          .testimonials-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
