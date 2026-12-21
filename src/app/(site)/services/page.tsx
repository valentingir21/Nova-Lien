import type { Metadata } from "next";
import { JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import Link from "next/link";
import Eyebrow from "@/components/ui/Eyebrow";
import Photo from "@/components/ui/Photo";
import preAdoption from "@/assets/photos/pre-adoption.webp";
import educationChiot from "@/assets/photos/education-chiot.webp";
import reeducation from "@/assets/photos/reeducation.webp";
import renforcement from "@/assets/photos/renforcement.webp";
import valerie from "@/assets/photos/valerie.webp";
import CheckIcon from "@/components/ui/CheckIcon";
import PawPattern from "@/components/ui/PawPattern";
import HowItWorks from "@/components/sections/home/HowItWorks";
import { publicCatalog } from "@/lib/catalog";
import ArrowIcon from "@/components/ui/ArrowIcon";

export const metadata: Metadata = pageMeta({
  title: "Prestations et tarifs : éducation chiot, rééducation, bilan",
  description:
    "Bilan comportemental à domicile, séances individuelles et forfaits à Dijon : éducation du chiot, conseils pré-adoption, rééducation comportementale, renforcement du lien humain-chien.",
  path: "/services",
});

const services = [
  {
    n: "01",
    tag: "Avant l'adoption",
    title: "Conseils pré-adoption",
    hook: "Vous envisagez d'adopter un chiot ou un chien ?",
    intro: "Vouloir mettre toutes les chances de votre côté avant l'arrivée d'un chien, c'est la meilleure décision que vous puissiez prendre.",
    bullets: [
      "Choisir le profil de chien adapté à votre mode de vie",
      "Préparer votre foyer et votre famille à cette nouvelle vie",
      "Anticiper les premières semaines et éviter les erreurs courantes",
      "Partir sur de bonnes bases dès le premier jour",
    ],
    how: "En amont du rendez-vous, vous remplissez un formulaire détaillé sur votre situation et votre projet. Nous échangeons ensuite lors d'une séance à votre domicile.",
    tone: "sage" as const,
    photo: preAdoption,
    alt: "Deux jeunes chiens, un berger allemand et un chiot noir, arrivent en trottinant dans une allée",
    position: "50% 45%",
  },
  {
    n: "02",
    tag: "Période clé",
    title: "Éducation chiot",
    hook: "Vous venez d'accueillir un chiot ? Félicitations.",
    intro: "C'est une période clé, riche en apprentissages… et en questionnements. Plus tôt les bases sont posées, plus la vie ensemble sera sereine.",
    bullets: [
      "Comprendre le comportement et les besoins de votre chiot",
      "Poser des règles de vie claires et bienveillantes",
      "Gérer les premières situations : morsures, propreté, sociabilisation, rappel, …",
      "Construire une relation de confiance dès le départ",
    ],
    how: "Tout commence par un bilan comportemental à votre domicile, suivi de séances adaptées à l'âge et à l'évolution de votre chiot.",
    tone: "cream" as const,
    photo: educationChiot,
    alt: "Séance d'éducation avec un chiot",
    position: "50% 18%",
  },
  {
    n: "03",
    tag: "Réeducation",
    title: "Rééducation comportementale",
    hook: "Un comportement difficile à gérer au quotidien ?",
    intro: "Réactivité, agressivité, peurs, destructions, aboiements, fugues, anxiété de séparation, protection de ressources…",
    bullets: [
      "Identifier l'origine du comportement",
      "Comprendre ce que le chien essaie de dire",
      "Mettre en place un protocole de rééducation adapté",
      "Agir durablement, pas seulement en surface",
    ],
    how: "Le bilan comportemental est le point de départ incontournable. Il me permet d'observer, d'analyser et de construire un protocole adapté à votre chien et à votre situation.",
    tone: "sage" as const,
    photo: reeducation,
    alt: "Deux chiens roux jouent ensemble dans l'herbe",
    position: "50% 50%",
  },
  {
    n: "04",
    tag: "Reconnexion",
    title: "Renforcement du lien humain-chien",
    hook: "Vous aimez votre chien, mais vous ne vous comprenez plus vraiment ?",
    intro: "Vous avez perdu confiance en lui ou en vous ? Vous sentez que quelque chose coince dans votre relation, sans savoir exactement quoi ?",
    bullets: [
      "Retrouver une communication claire et apaisée",
      "Reconstruire la confiance dans les deux sens",
      "Identifier ce qui vous bloque, et le déjouer",
      "Vivre votre quotidien comme un duo, pas un duel",
    ],
    how: "Par des protocoles adaptés à votre duo, toujours précédés d'un bilan comportemental pour comprendre ce qui se joue entre vous et votre chien.",
    tone: "cream" as const,
    photo: renforcement,
    alt: "Un chien beige pose doucement son museau dans une main tendue",
    position: "50% 50%",
  },
];

// Les tarifs viennent du catalogue (Admin > Réglages) ; page régénérée au plus toutes les heures,
// et immédiatement quand Amandine modifie le catalogue.
export const revalidate = 3600;

export default async function ServicesPage() {
  const { forfaits, sessionPrice, bilanPrice } = await publicCatalog();
  return (
    <>
      <style>{`
        @media (max-width: 1180px) {
          .sv-grid4 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 28px 20px !important; }
          .sv-grid4 > * { transform: none !important; }
        }
        @media (max-width: 1024px) {
          .sv-section { padding-left: 40px !important; padding-right: 40px !important; }
          .sv-article { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; gap: 36px !important; padding: 40px 36px !important; }
          .sv-article h2 { font-size: 40px !important; }
        }
        @media (max-width: 640px) {
          .sv-grid4 { grid-template-columns: minmax(0, 1fr) !important; }
        }
        @media (max-width: 768px) {
          .sv-section { padding-left: 20px !important; padding-right: 20px !important; }
          .sv-hero { padding-top: 48px !important; padding-bottom: 48px !important; }
          .sv-article { grid-template-columns: minmax(0, 1fr) !important; gap: 28px !important; padding: 28px 20px !important; border-radius: 28px !important; }
          .sv-article > * { min-width: 0; }
          .sv-article h2 { font-size: clamp(28px, 9vw, 40px) !important; overflow-wrap: break-word; }
          .sv-cta-link { gap: 12px; }
          .sv-grid3, .sv-grid4, .sv-grid2 { grid-template-columns: minmax(0, 1fr) !important; gap: 16px !important; }
          .sv-grid3 > *, .sv-grid4 > *, .sv-grid2 > * { min-width: 0; }
          .sv-collab { grid-template-columns: minmax(0, 1fr) !important; gap: 22px !important; padding: 18px !important; }
          .sv-collab > :first-child { max-width: 360px; width: 100%; margin: 0 auto; }
          .sv-grid2 { gap: 32px !important; }
          .sv-final { grid-template-columns: minmax(0, 1fr) !important; gap: 24px !important; padding: 36px 22px !important; }
          .sv-final h2 { font-size: 32px !important; }
          .sv-tall { padding-top: 64px !important; padding-bottom: 64px !important; }
        }
      `}</style>
      <JsonLd data={breadcrumb([{ name: "Services & Tarifs", path: "/services" }])} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: "Éducation et comportement canin",
          serviceType: "Éducation canine et comportementaliste canin",
          provider: { "@id": `${SITE_URL}/#nova-lien` },
          areaServed: { "@type": "City", name: "Dijon" },
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Prestations et forfaits",
            itemListElement: [
              ...services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.title, description: s.intro } })),
              { "@type": "Offer", name: "Bilan comportemental", price: bilanPrice, priceCurrency: "EUR", itemOffered: { "@type": "Service", name: "Bilan comportemental à domicile" } },
              { "@type": "Offer", name: "Séance individuelle", priceCurrency: "EUR", priceSpecification: { "@type": "UnitPriceSpecification", price: sessionPrice, priceCurrency: "EUR", unitCode: "HUR", unitText: "heure" }, itemOffered: { "@type": "Service", name: "Séance individuelle" } },
              ...forfaits.map((f) => ({ "@type": "Offer", name: `Forfait ${f.name} (${f.sessions} séances)`, price: f.price, priceCurrency: "EUR", itemOffered: { "@type": "Service", name: `Forfait ${f.name}` } })),
            ],
          },
        }}
      />
      <HowItWorks bilanPrice={bilanPrice} sessionPrice={sessionPrice} headingLevel="h1" />

      {/* HERO */}
      <section className="sv-section sv-hero" style={{ padding: "70px 56px 80px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", textAlign: "center" }}>
          <Eyebrow>Mes prestations</Eyebrow>
          <h2
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "clamp(40px, 4.5vw, 56px)",
              lineHeight: 1,
              margin: "16px auto 0",
              color: "#1c2018",
              letterSpacing: "-0.02em",
              maxWidth: 1100,
            }}
          >
            Quatre façons
            <br />
            <span style={{ color: "#6b7a44" }}>de cheminer ensemble.</span>
          </h2>
        </div>
      </section>

      {/* PRESTATIONS */}
      <section id="prestations" className="sv-section" style={{ padding: "0 56px 60px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: 40 }}>
          {services.map((s, i) => (
            <article
              key={i}
              className="sv-article"
              style={{
                background: s.tone === "sage" ? "#f1ecdc" : "#ffffff",
                border: s.tone === "cream" ? "1px solid #e8e4d4" : "none",
                borderRadius: 36,
                padding: "56px 64px",
                display: "grid",
                gridTemplateColumns: "0.9fr 1.1fr",
                gap: 64,
                alignItems: "flex-start",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                  <div
                    style={{
                      fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                      fontWeight: 700,
                      fontSize: 14,
                      color: "#6b7a44",
                      background: "#dde2ce",
                      padding: "6px 12px",
                      borderRadius: 8,
                      letterSpacing: "0.06em",
                    }}
                  >
                    {s.n}
                  </div>
                  <div
                    style={{
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 11,
                      color: "#4a4f3f",
                      fontWeight: 700,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      padding: "6px 12px",
                      borderRadius: 8,
                      background: "rgba(143,158,99,0.12)",
                    }}
                  >
                    {s.tag}
                  </div>
                </div>
                <h2
                  style={{
                    fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                    fontWeight: 600,
                    fontSize: 48,
                    margin: 0,
                    color: "#1c2018",
                    lineHeight: 1.02,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {s.title}
                </h2>
                <p
                  style={{
                    fontFamily: "var(--font-lora), Georgia, serif",
                    fontStyle: "normal",
                    fontSize: 20,
                    lineHeight: 1.45,
                    fontWeight: 500,
                    color: "#6b7a44",
                    margin: "14px 0 0",
                  }}
                >
                  {s.hook}
                </p>
                <p
                  style={{
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 16,
                    lineHeight: 1.7,
                    color: "#4a4f3f",
                    margin: "20px 0 0",
                  }}
                >
                  {s.intro}
                </p>
                <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 10 }}>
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
                    Je vous accompagne pour&nbsp;:
                  </div>
                  {s.bullets.map((b, j) => (
                    <div
                      key={j}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "24px 1fr",
                        gap: 12,
                        alignItems: "flex-start",
                        padding: "8px 0",
                      }}
                    >
                      <div
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 7,
                          background: "#dde2ce",
                          color: "#6b7a44",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginTop: 1,
                          flexShrink: 0,
                        }}
                      >
                        <CheckIcon size={14} color="#6b7a44" />
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-manrope), system-ui, sans-serif",
                          fontSize: 15,
                          lineHeight: 1.55,
                          color: "#1c2018",
                        }}
                      >
                        {b}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <Photo
                  src={s.photo}
                  alt={s.alt}
                  sizes="(max-width: 768px) 90vw, 360px"
                  aspect="4 / 5"
                  position={s.position}
                  style={{ width: "100%", maxWidth: 360, marginLeft: "auto", marginRight: "auto" }}
                />



                <Link
                  href="/contact"
                  className="sv-cta-link"
                  style={{
                    marginTop: 4,
                    background: "#8f9e63",
                    color: "#fbfaf4",
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "14px 22px",
                    borderRadius: 999,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    textDecoration: "none",
                  }}
                >
                  <span>Demander un bilan pour cette prestation</span>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 99,
                      background: "#fbfaf4",
                      color: "#1c2018",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    <ArrowIcon size={13} />
                  </span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* LIEUX */}
      <section className="sv-section sv-tall" style={{ padding: "110px 56px", background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <Eyebrow>Les séances de suivi</Eyebrow>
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
              Trois lieux,
              <br />
              <span style={{ color: "#6b7a44" }}>une seule cohérence.</span>
            </h2>
            <p
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 17,
                lineHeight: 1.65,
                color: "#4a4f3f",
                maxWidth: 660,
                margin: "24px auto 0",
              }}
            >
              Selon la problématique de votre chien, j&apos;adapte le lieu de travail pour que chaque
              séance soit la plus efficace possible.
            </p>
          </div>
          <div className="sv-grid3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
            {[
              { n: "01", t: "À votre domicile", d: "Pour travailler directement dans l'environnement du quotidien de votre chien." },
              { n: "02", t: "En extérieur", d: "Séance de suivi en extérieur : en nature, environnement urbain, apprendre la gestion de l'environnement avec ces différents stimuli." },
              { n: "03", t: "Sur terrain clôturé privé", d: "Situé à Ahuy (40 Rue du Puits de Bois, 21121), sur le terrain professionnel de Valérie, éducatrice canine « De la main à la patte 21 »." },
            ].map((x, i) => (
              <div
                key={i}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e8e4d4",
                  borderRadius: 24,
                  padding: "32px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    background: "#dde2ce",
                    color: "#6b7a44",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                    fontWeight: 700,
                    fontSize: 22,
                    flexShrink: 0,
                  }}
                >
                  {x.n}
                </div>
                <h3
                  style={{
                    fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                    fontWeight: 600,
                    fontSize: 24,
                    margin: 0,
                    color: "#1c2018",
                    lineHeight: 1.2,
                  }}
                >
                  {x.t}
                </h3>
                <p
                  style={{
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 14.5,
                    lineHeight: 1.65,
                    color: "#4a4f3f",
                    margin: 0,
                  }}
                >
                  {x.d}
                </p>
              </div>
            ))}
          </div>
          <figure className="sv-collab" style={{ margin: "40px auto 0", maxWidth: 980, display: "grid", gridTemplateColumns: "minmax(0, 0.8fr) minmax(0, 1.2fr)", gap: 40, alignItems: "center", background: "#ffffff", border: "1px solid #e8e4d4", borderRadius: 28, padding: 28 }}>
            <Photo
              src={valerie}
              alt="Valérie, de « De la Main à la Patte 21 », et Amandine Pinto côte à côte sur le terrain d'Ahuy"
              sizes="(max-width: 768px) 90vw, 360px"
              aspect="4 / 5"
              position="50% 35%"
              radius={20}
            />
            <figcaption style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 18, lineHeight: 1.7, color: "#4a4f3f", margin: 0 }}>
              Nova Lien a le plaisir de collaborer avec Valérie, de «&nbsp;De la Main à la Patte 21&nbsp;», dans une démarche commune de bienveillance et de respect du chien et de l&apos;humain.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* FORFAITS */}
      <section id="tarifs" className="sv-section sv-tall" style={{ padding: "80px 56px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <Eyebrow>Forfaits</Eyebrow>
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
              Plus on chemine,
              <br />
              <span style={{ color: "#6b7a44" }}>plus c&apos;est doux.</span>
            </h2>
          </div>
          <div className="sv-grid4" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 20, alignItems: "stretch" }}>
            {forfaits.map((f, i) => (
              <div
                key={i}
                style={{
                  background: f.pop ? "#8f9e63" : "#ffffff",
                  color: f.pop ? "#fbfaf4" : "#1c2018",
                  border: f.pop ? "none" : "1px solid #e8e4d4",
                  borderRadius: 28,
                  padding: "36px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                  position: "relative",
                  boxShadow: f.pop ? "0 24px 60px rgba(28,32,24,0.18)" : "none",
                  transform: f.pop ? "scale(1.02)" : "none",
                }}
              >
                {f.pop && (
                  <div
                    style={{
                      position: "absolute",
                      top: -12,
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "#fbfaf4",
                      color: "#6b7a44",
                      padding: "6px 14px",
                      borderRadius: 999,
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      border: "1px solid #e8e4d4",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Le + choisi
                  </div>
                )}
                <div>
                  <div
                    style={{
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: f.pop ? "rgba(255,255,255,0.8)" : "#6b7a44",
                      marginBottom: 6,
                    }}
                  >
                    Forfait
                  </div>
                  <h3
                    style={{
                      fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                      fontWeight: 600,
                      fontSize: 26,
                      margin: 0,
                      color: f.pop ? "#fbfaf4" : "#1c2018",
                      lineHeight: 1.1,
                    }}
                  >
                    {f.name}
                  </h3>
                  <div
                    style={{
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 14,
                      marginTop: 4,
                      color: f.pop ? "rgba(255,255,255,0.85)" : "#7a7f6b",
                    }}
                  >
                    {f.sessions} séances
                  </div>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                      <div
                        style={{
                          fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                          fontWeight: 700,
                          fontSize: 48,
                          lineHeight: 1,
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {f.price}
                      </div>
                      <div
                        style={{
                          fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                          fontWeight: 600,
                          fontSize: 20,
                          opacity: 0.85,
                        }}
                      >
                        €
                      </div>
                    </div>
                    {f.discount > 0 && (
                      <div
                        style={{
                          fontFamily: "var(--font-manrope), system-ui, sans-serif",
                          fontSize: 15,
                          fontWeight: 600,
                          color: f.pop ? "rgba(255,255,255,0.7)" : "#9aa089",
                          textDecoration: "line-through",
                        }}
                      >
                        {f.sessions * sessionPrice}&nbsp;€
                      </div>
                    )}
                  </div>
                  {f.discount > 0 && (
                    <div
                      style={{
                        display: "inline-block",
                        marginTop: 6,
                        fontFamily: "var(--font-manrope), system-ui, sans-serif",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        color: f.pop ? "#1c2018" : "#fbfaf4",
                        background: f.pop ? "#fbfaf4" : "#8f9e63",
                        padding: "4px 10px",
                        borderRadius: 999,
                        whiteSpace: "nowrap",
                      }}
                    >
                      −{f.discount}&nbsp;% par rapport au tarif solo
                    </div>
                  )}
                </div>
                <p
                  style={{
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 14,
                    lineHeight: 1.6,
                    margin: 0,
                    color: f.pop ? "rgba(255,255,255,0.92)" : "#4a4f3f",
                    flex: 1,
                  }}
                >
                  {f.desc}
                </p>
                <Link
                  href="/contact"
                  style={{
                    marginTop: "auto",
                    background: f.pop ? "#fbfaf4" : "#8f9e63",
                    color: f.pop ? "#1c2018" : "#fbfaf4",
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "13px 18px",
                    borderRadius: 999,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    textDecoration: "none",
                  }}
                >
                  <span>Choisir ce forfait</span>
                  <span>→</span>
                </Link>
              </div>
            ))}
          </div>
          <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 15, lineHeight: 1.6, color: "#4a4f3f", textAlign: "center", margin: "28px 0 0" }}>
            * réduction en plus sur les forfaits pour les chiens venant de la SPA
          </p>
        </div>
      </section>

      {/* MODALITES */}
      <section className="sv-section sv-tall" style={{ padding: "80px 56px", background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div className="sv-grid2" style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 72, alignItems: "flex-start" }}>
            <div>
              <Eyebrow>Modalités</Eyebrow>
              <h2
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 600,
                  fontSize: "clamp(36px, 4vw, 52px)",
                  lineHeight: 1,
                  color: "#1c2018",
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                Une approche
                <br />
                <span style={{ color: "#6b7a44" }}>souple et claire.</span>
              </h2>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                { t: "Paiement", d: "Les bilans sont à régler le jour du rendez-vous. Les forfaits sont réglés en une fois." },
                { t: "Frais de déplacement", d: "Inclus dans le tarif pour Dijon et ses alentours (rayon de 30 km). Au-delà, un supplément peut s'appliquer, on en parle au moment du bilan." },
                { t: "Moyens de paiement", d: "Espèces, virement bancaire, paiement par carte. Reçu fourni sur demande." },
                { t: "Annulation", d: "Possible jusqu'à 48h avant la séance, sans frais. Au-delà, la séance est due." },
              ].map((x, i) => (
                <div
                  key={i}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e8e4d4",
                    borderRadius: 18,
                    padding: "20px 24px",
                  }}
                >
                  <h3
                    style={{
                      fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                      fontWeight: 600,
                      fontSize: 18,
                      margin: 0,
                      color: "#1c2018",
                    }}
                  >
                    {x.t}
                  </h3>
                  <p
                    style={{
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 14.5,
                      lineHeight: 1.65,
                      color: "#4a4f3f",
                      margin: "6px 0 0",
                    }}
                  >
                    {x.d}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DOUBT BANNER */}
      <section className="sv-section sv-tall" style={{ padding: "110px 56px", background: "#fbfaf4" }}>
        <div
          className="sv-final"
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            background: "#f1ecdc",
            color: "#1c2018",
            borderRadius: 32,
            padding: "56px 64px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 56,
            alignItems: "center",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <PawPattern color="rgba(28,32,24,0.06)" density={0.6} />
          <div style={{ position: "relative" }}>
            <Eyebrow>Pas sûr·e ?</Eyebrow>
            <h2
              style={{
                fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 44,
                lineHeight: 1.02,
                margin: 0,
                letterSpacing: "-0.02em",
                color: "#1c2018",
              }}
            >
              Vous ne savez pas quelle
              <br />
              <span style={{ color: "#6b7a44" }}>prestation choisir&nbsp;?</span>
            </h2>
          </div>
          <div style={{ position: "relative" }}>
            <p
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 17,
                lineHeight: 1.65,
                margin: 0,
                color: "#4a4f3f",
              }}
            >
              Pas d&apos;inquiétude, c&apos;est{" "}
              <strong style={{ color: "#1c2018" }}>exactement le rôle du bilan comportemental</strong>. Contactez-moi, on en
              parle ensemble, et je vous oriente vers le bon format.
            </p>
            <Link
              href="/contact"
              style={{
                marginTop: 24,
                background: "#8f9e63",
                color: "#fbfaf4",
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 15,
                padding: "14px 22px",
                borderRadius: 999,
                display: "inline-flex",
                gap: 10,
                alignItems: "center",
                textDecoration: "none",
              }}
            >
              Me contacter
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 99,
                  background: "#fbfaf4",
                  color: "#1c2018",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                <ArrowIcon size={12} />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
