import type { Metadata } from "next";
import Link from "next/link";
import Eyebrow from "@/components/ui/Eyebrow";
import ZoneMap from "@/components/ZoneMap";
import { JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import { SECTORS } from "@/lib/zone";

export const metadata: Metadata = pageMeta({
  title: "Éducatrice canine à Dijon et dans un rayon de 30 km",
  description:
    "Zone d'intervention de Nova Lien : Dijon et les communes dans un rayon de 30 km (Chenôve, Talant, Quetigny, Saint-Julien, Genlis, Gevrey-Chambertin…). Séances à domicile, en extérieur ou sur terrain clôturé.",
  path: "/zone-intervention",
});

const FONT_TITLE = "var(--font-quicksand), system-ui, sans-serif";
const FONT_TEXT = "var(--font-manrope), system-ui, sans-serif";

const h2Style = { fontFamily: FONT_TITLE, fontWeight: 600, fontSize: "clamp(28px, 3.2vw, 40px)", lineHeight: 1.1, color: "#1c2018", margin: "0 0 20px", letterSpacing: "-0.01em" } as const;
const pStyle = { fontFamily: FONT_TEXT, fontSize: 17, lineHeight: 1.7, color: "#4a4f3f", margin: "0 0 14px" } as const;
const card = { background: "#ffffff", border: "1px solid #e8e4d4", borderRadius: 24, padding: "28px 26px" } as const;

/** Textes repris de la page Services. */
const PRESTATIONS = [
  { t: "Bilan comportemental", d: "Une rencontre d'environ 1h à votre domicile, sans jugement, pour échanger en profondeur sur votre chien, votre quotidien et vos objectifs.", href: "/services#tarifs" },
  { t: "Conseils pré-adoption", d: "Vous envisagez d'adopter un chiot ou un chien ?", href: "/services#prestations" },
  { t: "Éducation chiot", d: "Vous venez d'accueillir un chiot ? Félicitations.", href: "/services#prestations" },
  { t: "Rééducation comportementale", d: "Un comportement difficile à gérer au quotidien ?", href: "/services#prestations" },
  { t: "Renforcement du lien humain-chien", d: "Vous aimez votre chien, mais vous ne vous comprenez plus vraiment ?", href: "/services#prestations" },
];

const LIEUX = [
  { t: "À votre domicile", d: "Pour travailler directement dans l'environnement du quotidien de votre chien." },
  { t: "En extérieur", d: "Séance de suivi en extérieur : en nature, environnement urbain, apprendre la gestion de l'environnement avec ces différents stimuli." },
  { t: "Sur terrain clôturé privé", d: "Situé à Ahuy (40 Rue du Puits de Bois, 21121), sur le terrain professionnel de Valérie, éducatrice canine « De la main à la patte 21 »." },
];

export default function ZoneInterventionPage() {
  return (
    <>
      <JsonLd data={breadcrumb([{ name: "Zone d'intervention", path: "/zone-intervention" }])} />
      <style>{`
        .zi-section { padding-left: 56px; padding-right: 56px; }
        .zi-tags { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
        .zi-tags li { padding: 6px 12px; border-radius: 999px; background: #fbfaf4; border: 1px solid #e8e4d4; font-family: ${FONT_TEXT}; font-size: 14px; color: #4a4f3f; font-weight: 500; }
        .zi-presta a { color: #1c2018; text-decoration: none; }
        .zi-presta a:hover h3 { text-decoration: underline; text-decoration-color: #8f9e63; text-underline-offset: 3px; }
        @media (max-width: 1024px) {
          .zi-section { padding-left: 40px !important; padding-right: 40px !important; }
          .zi-hero { grid-template-columns: minmax(0, 1fr) !important; gap: 36px !important; }
          .zi-map { max-width: 640px; }
          .zi-grid3 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
        }
        @media (max-width: 768px) {
          .zi-section { padding-left: 20px !important; padding-right: 20px !important; }
          .zi-pad { padding-top: 56px !important; padding-bottom: 56px !important; }
          .zi-top { padding-top: 40px !important; }
          .zi-grid3, .zi-grid2 { grid-template-columns: minmax(0, 1fr) !important; }
          .zi-cta { padding: 36px 22px !important; border-radius: 26px !important; }
        }
      `}</style>

      {/* EN-TÊTE ET CARTE */}
      <section className="zi-section zi-pad zi-top" style={{ paddingTop: 72, paddingBottom: 80, background: "#fbfaf4" }}>
        <div className="zi-hero" style={{ maxWidth: 1240, margin: "0 auto", display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 64, alignItems: "center" }}>
          <div>
            <Eyebrow>Zone d&apos;intervention</Eyebrow>
            <h1 style={{ fontFamily: FONT_TITLE, fontWeight: 600, fontSize: "clamp(36px, 4.6vw, 60px)", lineHeight: 1.05, color: "#1c2018", margin: "0 0 24px", letterSpacing: "-0.02em" }}>
              Éducatrice canine à Dijon <span style={{ color: "#6b7a44" }}>et dans un rayon de 30&nbsp;km</span>
            </h1>
            <p style={pStyle}>
              J&apos;interviens dans un rayon d&apos;environ <strong>30&nbsp;km autour de Dijon</strong>. Hors zone ? Contactez-moi quand même.
            </p>
          </div>
          <div className="zi-map" style={{ position: "relative", aspectRatio: "4 / 3", borderRadius: 28, overflow: "hidden", boxShadow: "0 20px 50px rgba(28,32,24,0.15)", width: "100%" }}>
            <ZoneMap />
          </div>
        </div>
      </section>

      {/* COMMUNES PAR SECTEUR */}
      <section className="zi-section zi-pad" style={{ paddingTop: 88, paddingBottom: 88, background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <h2 style={h2Style}>Les communes, par secteur</h2>
          <p style={{ ...pStyle, maxWidth: 720, marginBottom: 32 }}>Voici les communes où j&apos;interviens, et leurs alentours.</p>
          <div className="zi-grid3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20 }}>
            {SECTORS.map((s) => (
              <div key={s.name} style={card}>
                <h3 style={{ fontFamily: FONT_TITLE, fontWeight: 600, fontSize: 20, color: "#1c2018", margin: "0 0 14px" }}>{s.name}</h3>
                <ul className="zi-tags">
                  {s.towns.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DÉPLACEMENT */}
      <section className="zi-section zi-pad" style={{ paddingTop: 88, paddingBottom: 88, background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <h2 style={h2Style}>Je me déplace jusqu&apos;à vous</h2>
          <p style={{ ...pStyle, maxWidth: 720, marginBottom: 32 }}>
            Selon la problématique de votre chien, j&apos;adapte le lieu de travail pour que chaque séance soit la plus efficace possible.
          </p>
          <div className="zi-grid3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20 }}>
            {LIEUX.map((l) => (
              <div key={l.t} style={card}>
                <h3 style={{ fontFamily: FONT_TITLE, fontWeight: 600, fontSize: 20, color: "#1c2018", margin: "0 0 10px" }}>{l.t}</h3>
                <p style={{ ...pStyle, fontSize: 15, margin: 0 }}>{l.d}</p>
              </div>
            ))}
          </div>
          <div style={{ ...card, marginTop: 20, background: "#f1ecdc", borderColor: "#f1ecdc" }}>
            <h3 style={{ fontFamily: FONT_TITLE, fontWeight: 600, fontSize: 20, color: "#1c2018", margin: "0 0 10px" }}>Au-delà de 30&nbsp;km</h3>
            <p style={{ ...pStyle, fontSize: 15, margin: 0 }}>
              Les frais de déplacement sont inclus dans le tarif pour Dijon et ses alentours (rayon de 30&nbsp;km). Au-delà, un supplément peut s&apos;appliquer, on en parle au moment du bilan.
            </p>
          </div>
        </div>
      </section>

      {/* PRESTATIONS */}
      <section className="zi-section zi-pad" style={{ paddingTop: 88, paddingBottom: 88, background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <h2 style={h2Style}>Les prestations</h2>
          <div className="zi-grid3 zi-presta" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 20 }}>
            {PRESTATIONS.map((p) => (
              <Link key={p.t} href={p.href} style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
                <h3 style={{ fontFamily: FONT_TITLE, fontWeight: 600, fontSize: 20, color: "#1c2018", margin: 0 }}>{p.t}</h3>
                <p style={{ ...pStyle, fontSize: 15, margin: 0 }}>{p.d}</p>
                <span style={{ fontFamily: FONT_TEXT, fontSize: 14, fontWeight: 700, color: "#6b7a44", marginTop: "auto" }}>
                  Voir la prestation <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
            <Link href="/services#tarifs" style={{ ...card, display: "flex", flexDirection: "column", gap: 10, background: "#dde2ce", borderColor: "#dde2ce" }}>
              <h3 style={{ fontFamily: FONT_TITLE, fontWeight: 600, fontSize: 20, color: "#1c2018", margin: 0 }}>Services &amp; Tarifs</h3>
              <span style={{ fontFamily: FONT_TEXT, fontSize: 14, fontWeight: 700, color: "#6b7a44", marginTop: "auto" }}>
                Voir les tarifs <span aria-hidden="true">→</span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="zi-section zi-pad" style={{ paddingTop: 88, paddingBottom: 110, background: "#fbfaf4" }}>
        <div className="zi-cta" style={{ maxWidth: 1000, margin: "0 auto", background: "#f1ecdc", borderRadius: 36, padding: "56px 56px", textAlign: "center" }}>
          <h2 style={{ ...h2Style, marginBottom: 12 }}>
            Demande de <span style={{ color: "#6b7a44" }}>premier contact.</span>
          </h2>
          <p style={{ ...pStyle, marginBottom: 28 }}>Réponse sous 48h.</p>
          <Link
            href="/contact"
            style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "#8f9e63", color: "#fbfaf4", fontFamily: FONT_TEXT, fontWeight: 600, fontSize: 16, padding: "16px 30px", borderRadius: 999, textDecoration: "none" }}
          >
            Remplir le formulaire de contact <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </>
  );
}
