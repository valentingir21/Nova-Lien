import type { Metadata } from "next";
import Link from "next/link";
import ZoneMap from "@/components/ZoneMap";
import { TOWN_TAGS } from "@/lib/zone";
import { GOOGLE_MAPS_URL, JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import ContactForm from "./ContactForm";
import Eyebrow from "@/components/ui/Eyebrow";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Contacter une comportementaliste canine à Dijon",
  description:
    "Demande de premier contact avec Amandine Pinto, éducatrice et comportementaliste canine à Dijon et en Côte-d'Or. Réponse sous 48 h, sans engagement.",
  path: "/contact",
});

const coords = [
  { l: "Téléphone", v: "06 13 31 21 47", sub: "Du lundi au samedi", href: "tel:+33613312147" },
  { l: "Email", v: CONTACT_EMAIL, sub: "Réponse sous 48h", href: `mailto:${CONTACT_EMAIL}` },
  { l: "Instagram", v: "@nova.lien_", sub: "", href: "https://www.instagram.com/nova.lien_/" },
  { l: "Facebook", v: "Nova Lien", sub: "", href: "https://www.facebook.com/profile.php?id=61574337772678" },
];

const villes = TOWN_TAGS;

/**
 * Adresse e-mail : version intacte sur desktop (rendu inchangé), version avec
 * point de coupure avant « @ » sur mobile. Une seule des deux est affichée.
 */
function breakEmail(v: string) {
  const i = v.indexOf("@");
  if (i <= 0) return v;
  return (
    <>
      <span className="email-full">{v}</span>
      <span className="email-split">
        {v.slice(0, i)}
        <wbr />
        {v.slice(i)}
      </span>
    </>
  );
}

export default function ContactPage() {
  return (
    <>
      <JsonLd data={breadcrumb([{ name: "Contact", path: "/contact" }])} />
      <style>{`
        @media (max-width: 1100px) {
          .ct-coords { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
          .ct-coords > * { min-width: 0; }
        }
        @media (max-width: 768px) {
          .ct-section { padding-left: 20px !important; padding-right: 20px !important; }
          .ct-hero { padding-top: 48px !important; padding-bottom: 40px !important; }
          .ct-hero h1 { font-size: clamp(34px, 11vw, 56px) !important; overflow-wrap: break-word; }
          .ct-coords { grid-template-columns: minmax(0, 1fr) !important; gap: 12px !important; }
          .ct-coords > * { min-width: 0; }
          .ct-coords a, .ct-coords a * { overflow-wrap: break-word; }
          .ct-zone { grid-template-columns: minmax(0, 1fr) !important; gap: 32px !important; }
          .ct-zone > * { min-width: 0; }
          .ct-outro { padding: 36px 22px !important; }
          .ct-tall { padding-top: 64px !important; padding-bottom: 64px !important; }
        }
      `}</style>
      {/* HERO */}
      <section className="ct-section ct-hero" style={{ padding: "70px 56px 60px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <h1
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "clamp(56px, 7.5vw, 108px)",
              lineHeight: 0.96,
              margin: "28px 0 0",
              color: "#1c2018",
              letterSpacing: "-0.03em",
            }}
          >
            Comprendre votre chien,
            <br />
            <span style={{ color: "#6b7a44" }}>
              renforcer votre lien.
            </span>
          </h1>
          <p
            style={{
              fontFamily: "var(--font-manrope), system-ui, sans-serif",
              fontSize: 19,
              lineHeight: 1.6,
              color: "#4a4f3f",
              marginTop: 24,
              maxWidth: 720,
            }}
          >
            Une question ? Un doute ? Envie d&apos;en savoir plus ? N&apos;hésitez pas à me contacter,
            je vous répondrai dans les meilleurs délais, <strong>sans engagement</strong>.
          </p>
        </div>
      </section>

      {/* COORDINATES */}
      <section className="ct-section" style={{ padding: "40px 56px 80px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div className="ct-coords" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 16 }}>
            {coords.map((x, i) => (
              <a
                key={i}
                href={x.href}
                target={x.href.startsWith("http") ? "_blank" : undefined}
                rel={x.href.startsWith("http") ? "noopener noreferrer" : undefined}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e8e4d4",
                  borderRadius: 20,
                  padding: "24px 26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  textDecoration: "none",
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 11,
                    color: "#6b7a44",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                  }}
                >
                  {x.l}
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                    fontWeight: 600,
                    fontSize: 18,
                    color: "#1c2018",
                    lineHeight: 1.25,
                    marginTop: 6,
                  }}
                >
                  {breakEmail(x.v)}
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 12.5,
                    color: "#7a7f6b",
                  }}
                >
                  {x.sub}
                </div>
              </a>
            ))}
          </div>
          <a
            href={GOOGLE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ct-google"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              marginTop: 20,
              fontFamily: "var(--font-manrope), system-ui, sans-serif",
              fontSize: 14,
              fontWeight: 600,
              color: "#6b7a44",
              textDecoration: "underline",
              textUnderlineOffset: 4,
            }}
          >
            Voir les avis sur Google
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17 17 7" />
              <path d="M7 7h10v10" />
            </svg>
          </a>
        </div>
      </section>

      {/* ZONE */}
      <section className="ct-section ct-tall" style={{ padding: "80px 56px", background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div className="ct-zone" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "center" }}>
            <div>
              <Eyebrow>Zone d&apos;intervention</Eyebrow>
              <h2
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 600,
                  fontSize: "clamp(40px, 4.5vw, 56px)",
                  lineHeight: 1,
                  color: "#1c2018",
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                Dijon &amp;
                <br />
                <span style={{ color: "#6b7a44" }}>ses alentours.</span>
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 17,
                  lineHeight: 1.65,
                  color: "#4a4f3f",
                  marginTop: 24,
                  maxWidth: 460,
                }}
              >
                J&apos;interviens dans un rayon d&apos;environ <strong>30&nbsp;km autour de Dijon</strong>.
                Hors zone ? Contactez-moi quand même.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 24 }}>
                {villes.map((c, i) => (
                  <span
                    key={i}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
                      background: "#ffffff",
                      border: "1px solid #e8e4d4",
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 12.5,
                      color: "#4a4f3f",
                      fontWeight: 500,
                    }}
                  >
                    {c}
                  </span>
                ))}
                <span
                  style={{
                    padding: "6px 12px",
                    borderRadius: 999,
                    background: "#dde2ce",
                    color: "#6b7a44",
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  + alentours
                </span>
              </div>
              <Link href="/zone-intervention" className="zone-link">
                Voir la zone d&apos;intervention et les communes
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            {/* Map */}
            <div
              style={{
                position: "relative",
                aspectRatio: "4 / 3",
                borderRadius: 28,
                overflow: "hidden",
                boxShadow: "0 20px 50px rgba(28,32,24,0.15)",
              }}
            >
              <ZoneMap />
            </div>
          </div>
        </div>
      </section>

      {/* FORM */}
      <ContactForm />

      {/* OUTRO */}
      <section className="ct-section" style={{ padding: "0 56px 110px", background: "#fbfaf4" }}>
        <div
          className="ct-outro"
          style={{
            maxWidth: 800,
            margin: "0 auto",
            background: "#f1ecdc",
            color: "#1c2018",
            borderRadius: 32,
            padding: "52px 56px",
            textAlign: "center",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "relative" }}>
            <div
              style={{
                fontFamily: "var(--font-lora), Georgia, serif",
                fontWeight: 400,
                fontSize: 64,
                lineHeight: 1,
                marginBottom: 8,
                opacity: 0.7,
              }}
            >
              &ldquo;
            </div>
            <p
              style={{
                fontFamily: "var(--font-lora), Georgia, serif",
                fontStyle: "italic",
                fontSize: 22,
                lineHeight: 1.55,
                margin: 0,
                fontWeight: 500,
              }}
            >
              Merci d&apos;avoir pris le temps de me partager votre situation. Faire cette démarche,
              c&apos;est déjà un grand pas pour vous, votre chien, et envers vous-même.
            </p>
            <p
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 16,
                lineHeight: 1.65,
                margin: "20px 0 0",
                opacity: 0.92,
              }}
            >
              Je serai ravie d&apos;échanger avec vous et de vous accompagner vers une relation plus
              sereine et une meilleure compréhension de votre duo.
            </p>
            <div
              style={{
                marginTop: 28,
                fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 22,
              }}
            >
              À très vite 🐾
            </div>
            <div
              style={{
                marginTop: 4,
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 13,
                opacity: 0.8,
                letterSpacing: "0.04em",
              }}
            >
              NOVA LIEN · Éducatrice canine comportementaliste · Amandine PINTO
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
