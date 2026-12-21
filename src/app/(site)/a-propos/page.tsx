import type { Metadata } from "next";
import { JsonLd, PERSON, breadcrumb, pageMeta } from "@/lib/seo";
import Link from "next/link";
import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import Photo from "@/components/ui/Photo";
import fondatrice from "@/assets/photos/fondatrice.webp";
import accompagnement from "@/assets/photos/accompagnement.webp";
import objectif from "@/assets/photos/objectif.webp";
import tango from "@/assets/photos/tango.webp";
import mila from "@/assets/photos/mila.webp";
import hasko from "@/assets/photos/hasko.webp";
import laska from "@/assets/photos/laska.webp";
import type { StaticImageData } from "next/image";
import PawPattern from "@/components/ui/PawPattern";
import Meaning from "@/components/sections/home/Meaning";
import ParcoursSticky from "@/components/sections/about/ParcoursSticky";
import ArrowIcon from "@/components/ui/ArrowIcon";

export const metadata: Metadata = pageMeta({
  title: "Amandine Pinto, éducatrice canine à Dijon",
  description:
    "Le parcours d'Amandine Pinto, éducatrice canine comportementaliste à Dijon : formation Nature de Chien, ACACED, méthodes positives et respect du chien comme de l'humain.",
  path: "/a-propos",
});

type Story = {
  name: string;
  yr: string;
  breed: string;
  tone: "sage" | "cream";
  photo: StaticImageData;
  alt: string;
  /** Photo détourée (fond transparent) : posée sur la carte, sans cadre ni recadrage. */
  cutout?: boolean;
  summary: string;
  body: string;
  body2?: string;
  callout?: string;
  callout_label?: string;
};

const STORIES: Story[] = [
    {
      name: "Tango",
      yr: "Enfance",
      breed: "Labrador",
      tone: "sage" as const,
      photo: tango,
      alt: "Amandine enfant, assise sur Tango, un labrador blond",
      cutout: true,
      summary: "Le compagnon des premières années.",
      body: "Enfant, j'ai grandi avec Tango, un labrador adorable. Une présence douce, qui a planté quelque chose de discret mais durable : l'idée que la vie avec un chien, c'est précieux.",
    },
    {
      name: "Hasko",
      yr: "Collège",
      breed: "Westie",
      tone: "cream" as const,
      photo: hasko,
      alt: "Hasko, un westie blanc",
      cutout: true,
      summary: "Le premier déclic.",
      body: "Adolescente, Hasko, un westie m'a fait réaliser quelque chose que beaucoup de familles vivent sans oser en parler : se sentir dépassé par son chien.",
      body2: "Et puis, pour arrêter ces aboiements, l'éducateur avait conseillé à mes parents un collier électrique. « Ça ne fait rien, c'est pour lui rappeler d'arrêter », disait-il. Ils lui ont fait confiance. Comme on le ferait avec n'importe quel professionnel.",
      callout: "Respecter la sensibilité du chien, lui offrir un apprentissage bienveillant : ce n'était pas juste un choix, c'est une nécessité. Apprendre sans violence physique et psychologique.",
      callout_label: "Ma certitude",
    },
    {
      name: "Laska",
      yr: "À 21 ans",
      breed: "Croisée labrador × border collie × husky",
      tone: "sage" as const,
      photo: laska,
      alt: "Laska, chienne croisée labrador, border collie et husky",
      cutout: true,
      summary: "L'empathie pour celles et ceux qui vivent avec un chien",
      body: "À l'âge de 21 ans, Laska entrait dans ma vie. Elle avait 6 ans, lumineuse, et exceptionnelle… Avec elle, j'ai vécu la réalité des problèmes du quotidien.",
      body2: "Le rappel qui échoue, les interactions compliquées avec d'autres chiens, les moments où l'on veut sincèrement bien faire… sans savoir comment.",
      callout: "Mon manque de connaissances sur le comportement canin a entraîné de la maladresse, et malgré ça, elle m'a aimée avec toutes mes imperfections. Elle m'a apporté autant qu'appris.",
      callout_label: "La réalité",
    },
    {
      name: "Mila",
      yr: "Après la création de NOVA LIEN",
      breed: "Croisée staffy de la SPA",
      tone: "cream" as const,
      photo: mila,
      alt: "Amandine Pinto à genoux dans les feuilles rouges, avec Mila, croisée staffy marron et blanche",
      summary: "Le choix qui a du sens.",
      body: "Le hasard m'a menée devant son box, à la SPA. Puis, jour après jour à venir passer du temps avec elle, son comportement et sa personnalité ont fait sens en moi. L'envie de la chérir, avec enfin les bons outils en main.",
      callout: "On avance ensemble, tout simplement. Chaque jour avec elle est un cadeau.",
      callout_label: "L'aboutissement",
    },
];

function OriginCard({ s, i }: { s: Story; i: number }) {
  return (
    <article
      className="ap-origines-card"
      style={{
        background: s.tone === "sage" ? "#8f9e63" : "#f1ecdc",
        color: s.tone === "sage" ? "#fbfaf4" : "#1c2018",
        borderRadius: 32,
        padding: "32px 40px",
        display: "grid",
        gridTemplateColumns: i % 2 === 1 ? "1.45fr 0.55fr" : "0.55fr 1.45fr",
        gap: 40,
        alignItems: "center",
      }}
    >
      <div className="ap-origines-photo" style={{ order: i % 2 === 0 ? 0 : 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {s.cutout ? (
          <div className="ap-origines-frame" style={{ width: "100%", maxWidth: 340, display: "flex", justifyContent: "center" }}>
            <Image
              src={s.photo}
              alt={s.alt}
              sizes="(max-width: 1024px) 340px, 340px"
              style={{ width: "100%", height: "auto", maxHeight: 420, objectFit: "contain", display: "block", filter: "drop-shadow(0 18px 28px rgba(28,32,24,0.18))" }}
            />
          </div>
        ) : (
          <Photo
            className="ap-origines-frame"
            src={s.photo}
            alt={s.alt}
            sizes="(max-width: 1024px) 340px, 360px"
            aspect="4 / 5"
            position="50% 40%"
            style={{ width: 360 }}
          />
        )}
      </div>
      <div>
        <div
          style={{
            display: "inline-flex",
            gap: 8,
            alignItems: "center",
            fontFamily: "var(--font-manrope), system-ui, sans-serif",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            opacity: 0.85,
            marginBottom: 14,
          }}
        >
          <span>{s.yr}</span>
          <span style={{ opacity: 0.5 }}>·</span>
          <span>{s.breed}</span>
        </div>
        <h3
          style={{
            fontFamily: "var(--font-quicksand), system-ui, sans-serif",
            fontWeight: 700,
            fontSize: "clamp(36px, 4vw, 60px)",
            margin: 0,
            lineHeight: 0.95,
            letterSpacing: "-0.02em",
          }}
        >
          {s.name}
        </h3>
        <p
          style={{
            fontFamily: "var(--font-lora), Georgia, serif",
            fontStyle: "italic",
            fontSize: 19,
            lineHeight: 1.4,
            fontWeight: 500,
            margin: "8px 0 0",
            color: s.tone === "sage" ? "#ebe2c8" : "#6b7a44",
          }}
        >
          {s.summary}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
          <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 16, lineHeight: 1.65, margin: 0, opacity: s.tone === "sage" ? 0.95 : 1 }}>{s.body}</p>
          {s.body2 && <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 16, lineHeight: 1.65, margin: 0, opacity: s.tone === "sage" ? 0.9 : 1 }}>{s.body2}</p>}
        </div>
        {s.callout && (
          <div
            style={{
              marginTop: 16,
              padding: "14px 18px",
              background: s.tone === "sage" ? "rgba(255,255,255,0.12)" : "#ffffff",
              border: s.tone === "sage" ? "1px solid rgba(255,255,255,0.2)" : "1px solid #e8e4d4",
              borderRadius: 18,
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                opacity: 0.8,
                marginBottom: 10,
                color: s.tone === "sage" ? "#ebe2c8" : "#6b7a44",
              }}
            >
              {s.callout_label}
            </div>
            <div
              style={{
                fontFamily: "var(--font-lora), Georgia, serif",
                fontStyle: "italic",
                fontSize: 19,
                lineHeight: 1.5,
                fontWeight: 500,
              }}
            >
              {s.callout}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function AProposPage() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", ...PERSON }} />
      <JsonLd data={breadcrumb([{ name: "À propos", path: "/a-propos" }])} />
      <style>{`
        .ap-cta-eyebrow { white-space: nowrap; }
        @media (max-width: 1024px) {
          .ap-section { padding-left: 40px !important; padding-right: 40px !important; }
          .ap-principes-grid { grid-template-columns: minmax(0, 1fr) !important; }
          .ap-principes-photo { max-width: 560px; }
          .ap-origines-card { grid-template-columns: minmax(0, 1fr) !important; gap: 28px !important; }
          .ap-origines-photo { order: 0 !important; }
          .ap-origines-frame { width: 100% !important; max-width: 340px !important; }
          .ap-pivot-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 40px !important; }
          .ap-pivot-grid > div:last-child { max-width: 640px; }
          .ap-pivot-grid > div:first-child { max-width: 640px; }
        }
        @media (max-width: 768px) {
          .ap-section { padding-left: 20px !important; padding-right: 20px !important; padding-top: 56px !important; padding-bottom: 56px !important; }
          .ap-hero { padding-top: 32px !important; }

          /* Hero : la photo reste visible, sous le titre */
          .ap-hero-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 28px !important; }
          .ap-hero-photo { max-width: 420px; width: 100%; }

          /* Principes */
          .ap-principes-cards { grid-template-columns: minmax(0, 1fr) !important; }

          /* Vision */
          .ap-vision-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 28px !important; }

          /* Autonomie */
          .ap-autonomie-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 32px !important; }

          /* Transparence */
          .ap-transparence-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 28px !important; }
          .ap-transparence p { font-size: 18px !important; }

          /* Origines */
          .ap-origines-card { padding: 24px 20px !important; border-radius: 26px !important; }
          .ap-origines-card > * { min-width: 0; }
          .ap-origines-head { margin-bottom: 40px !important; }

          /* CTA : la question tient sur une ligne */
          .ap-cta-card { grid-template-columns: minmax(0, 1fr) !important; padding: 36px 20px !important; gap: 28px !important; border-radius: 28px !important; }
          .ap-cta-eyebrow { font-size: clamp(10px, 3.05vw, 16px) !important; letter-spacing: 0.02em !important; }
        }
      `}</style>

      {/* HERO */}
      <section className="ap-section ap-hero" style={{ padding: "72px 56px 88px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div className="ap-hero-grid" style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: 72, alignItems: "center" }}>
            <div>
              <h1
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 600,
                  fontSize: "clamp(48px, 5.5vw, 80px)",
                  lineHeight: 1.0,
                  margin: "0 0 0",
                  color: "#1c2018",
                  letterSpacing: "-0.03em",
                }}
              >
                Fondatrice,
                <br />
                <span style={{ color: "#6b7a44" }}>Amandine Pinto.</span>
              </h1>
              <p
                style={{
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 19,
                  lineHeight: 1.6,
                  color: "#4a4f3f",
                  marginTop: 28,
                  maxWidth: 520,
                }}
              >
                Éducatrice canine comportementaliste, secteur Dijon et ses alentours.
              </p>
            </div>
            <div className="ap-hero-photo" style={{ position: "relative" }}>
              <Photo
                src={fondatrice}
                alt="Amandine Pinto, souriante, en séance avec un chien dans un parc en automne"
                sizes="(max-width: 768px) 100vw, 480px"
                aspect="17 / 18"
                position="40% 30%"
                priority
                radius={28}
                style={{ boxShadow: "0 30px 80px rgba(28,32,24,0.18)" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* PRINCIPES */}
      <section className="ap-section" style={{ padding: "64px 56px", background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div className="ap-principes-grid" style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 48, alignItems: "center" }}>

            {/* Gauche : eyebrow + titre + 4 cartes */}
            <div>
              <Eyebrow>Ce qui guide mon accompagnement</Eyebrow>
              <h2
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 700,
                  fontSize: "clamp(28px, 3vw, 42px)",
                  lineHeight: 1.05,
                  color: "#1c2018",
                  margin: "0 0 24px",
                  letterSpacing: "-0.02em",
                }}
              >
                Quatre principes,{" "}
                <span style={{ color: "#6b7a44" }}>non négociables.</span>
              </h2>
              <div className="ap-principes-cards" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                {[
                  { t: "Méthodes positives et respectueuses", d: "Aucune coercition, aucune violence physique ou psychologique. Le respect du chien est non négociable." },
                  { t: "Prise en compte des émotions et besoins", d: "Ceux de votre chien… et de vous. On travaille à deux, pas l'un contre l'autre." },
                  { t: "Approche basée sur le comportement canin", d: "Sciences du comportement, lecture du langage canin. Ce qui guide mes décisions, c'est la réalité de votre chien." },
                  { t: "Accompagnement personnalisé", d: "Chaque duo est unique. Chaque programme l'est aussi, pas de recette toute faite." },
                ].map((x, i) => (
                  <div
                    key={i}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e8e4d4",
                      borderRadius: 18,
                      padding: "20px 20px",
                      display: "grid",
                      gridTemplateColumns: "40px 1fr",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 11,
                        background: "#dde2ce",
                        color: "#6b7a44",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                        fontWeight: 700,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div>
                      <h3
                        style={{
                          fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                          fontWeight: 600,
                          fontSize: 17,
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
                          fontSize: 15,
                          lineHeight: 1.6,
                          color: "#4a4f3f",
                          margin: "7px 0 0",
                        }}
                      >
                        {x.d}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Droite : photo (sous les cartes sur tablette et téléphone) */}
            <Photo
              className="ap-principes-photo"
              src={accompagnement}
              alt="Amandine Pinto et une cliente en séance avec un petit chien en harnais dans un parc"
              sizes="(max-width: 1024px) 100vw, 480px"
              aspect="1 / 1"
              mobileAspect="11 / 10"
              position="50% 55%"
              shadow
            />
          </div>
        </div>
      </section>

      {/* VISION ÉDUCATION */}
      <section className="ap-section" style={{ padding: "104px 56px", background: "#fbfaf4" }}>
        <div className="ap-vision-grid" style={{ maxWidth: 1240, margin: "0 auto", width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 64, alignItems: "center" }}>
          <div>
          <Eyebrow>Ma vision de l&apos;éducation</Eyebrow>
          <h2
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "clamp(38px, 4.6vw, 64px)",
              lineHeight: 1,
              color: "#1c2018",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Éduquer bien au-delà
            <br />
            <span style={{ color: "#6b7a44" }}>des ordres basiques.</span>
          </h2>
          </div>
          <div>
            <div
              style={{
                background: "#8f9e63",
                color: "#fbfaf4",
                borderRadius: 24,
                padding: "32px 36px",
                fontFamily: "var(--font-lora), Georgia, serif",
                fontStyle: "italic",
                fontSize: "clamp(19px, 1.9vw, 24px)",
                lineHeight: 1.5,
                fontWeight: 500,
              }}
            >
              « Supprimer un comportement sans en comprendre l&apos;origine, c&apos;est traiter le
              symptôme sans soigner le mal.{" "}
              <strong style={{ fontStyle: "normal", fontWeight: 700, color: "#ebe2c8" }}>
                Mon approche va à la racine.
              </strong>{" "}
              »
            </div>
          </div>
        </div>
      </section>

      {/* AUTONOMIE */}
      <section className="ap-section" style={{ padding: "96px 56px", background: "#f1ecdc" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", width: "100%" }}>
          <div className="ap-autonomie-grid" style={{ display: "grid", gridTemplateColumns: "0.85fr 1.15fr", gap: 56, alignItems: "center" }}>
            <div>
              <Eyebrow>Mon objectif</Eyebrow>
              <h2
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 600,
                  fontSize: "clamp(32px, 3.5vw, 50px)",
                  lineHeight: 1.05,
                  color: "#1c2018",
                  margin: "0 0 20px",
                  letterSpacing: "-0.02em",
                }}
              >
                Une compréhension
                <br />
                <span style={{ color: "#6b7a44" }}>mutuelle.</span>
              </h2>
              <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, lineHeight: 1.65, color: "#4a4f3f", margin: "0 0 14px", maxWidth: 380 }}>
                Qu&apos;il ait confiance en lui, en vous, et en son environnement.
              </p>
              <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, lineHeight: 1.65, color: "#4a4f3f", margin: "0 0 14px", maxWidth: 380 }}>
                Et pour vous, je vous accompagne dans l&apos;acquisition des connaissances
                essentielles pour mieux comprendre votre chien, et ne plus jamais vous sentir
                seul(e) face aux situations.
              </p>
              <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, lineHeight: 1.65, color: "#4a4f3f", margin: 0, maxWidth: 380, fontWeight: 600 }}>
                L&apos;autonomie pour chacun. Un lien entre vous encore plus solide.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <Photo
                src={objectif}
                alt="Amandine Pinto et une cliente travaillent avec un petit chien dans une prairie ensoleillée"
                sizes="(max-width: 768px) 100vw, 640px"
                aspect="3 / 2"
                position="50% 60%"
                shadow
              />
              <div style={{ background: "#8f9e63", color: "#fbfaf4", borderRadius: 18, padding: "24px 28px" }}>
                <div style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 18, lineHeight: 1.6, fontStyle: "italic" }}>
                  Parce que votre bien-être et celui de votre chien sont liés, avançons ensemble vers une relation plus sereine.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PARCOURS */}
      <ParcoursSticky />

      {/* TRANSPARENCE */}
      <section
        className="ap-section ap-transparence"
        style={{
          padding: "160px 56px",
          background: "#8f9e63",
          color: "#fbfaf4",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <PawPattern color="rgba(255,255,255,0.10)" density={0.6} />
        <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative" }}>
          <div className="ap-transparence-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 72, alignItems: "center" }}>
            <div>
              <Eyebrow light>En toute transparence</Eyebrow>
              <h2
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 600,
                  fontSize: "clamp(36px, 4vw, 56px)",
                  lineHeight: 1,
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                Une profession
                <br />
                <span style={{ color: "#ebe2c8" }}>non réglementée.</span>
              </h2>
            </div>
            <div>
              <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 21, lineHeight: 1.7, margin: 0, opacity: 0.95 }}>
                En France, le métier d&apos;éducateur canin est une{" "}
                <strong>profession non réglementée</strong>. N&apos;importe qui peut s&apos;en
                proclamer, sans formation ni diplôme, mais juste avec l&apos;acquisition de
                l&apos;ACACED qui n&apos;apprend pas notre cœur de métier, mais autorise le droit
                d&apos;exercer.
              </p>
              <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 21, lineHeight: 1.7, margin: "24px 0 0", opacity: 0.88 }}>
                C&apos;est une réalité que je trouve importante d&apos;aborder en toute transparence,
                parce que <strong>vous méritez de savoir à qui vous confiez votre chien</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ORIGINES */}
      <section className="ap-section" style={{ padding: "120px 56px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 72, maxWidth: 800, marginLeft: "auto", marginRight: "auto" }}>
            <Eyebrow>Les origines de ma passion</Eyebrow>
            <h2
              style={{
                fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: "clamp(44px, 5vw, 64px)",
                lineHeight: 1,
                color: "#1c2018",
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              Trois chiens.
              <br />
              <span style={{ color: "#6b7a44" }}>Trois graines plantées.</span>
            </h2>
            <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, lineHeight: 1.65, color: "#4a4f3f", marginTop: 24 }}>
              Ce métier n&apos;est pas tombé du ciel. Il s&apos;est construit, à travers trois
              compagnons qui ont chacun planté quelque chose en moi.
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {STORIES.slice(0, 3).map((s, i) => (
              <OriginCard key={s.name} s={s} i={i} />
            ))}
          </div>
        </div>
      </section>

      {/* PIVOT */}
      <section className="ap-section" style={{ background: "#f1ecdc", padding: "104px 56px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", width: "100%" }}>
          <div className="ap-pivot-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)", gap: 72, alignItems: "center" }}>
          <div>
          <Eyebrow>Le passage à l&apos;acte</Eyebrow>
          <h2
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "clamp(44px, 5.5vw, 72px)",
              lineHeight: 1,
              color: "#1c2018",
              margin: 0,
              letterSpacing: "-0.02em",
              maxWidth: 900,
            }}
          >
            Après le commerce,
            <br />
            <span style={{ color: "#6b7a44" }}>l&apos;évidence.</span>
          </h2>
          </div>
          <div>
            <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 18, lineHeight: 1.75, margin: 0, color: "#4a4f3f" }}>
              Après quelques années dans le commerce, une évidence s&apos;est imposée : je
              passais à côté de l&apos;essentiel. Travailler sans sens, sans impact réel…{" "}
              <strong>J&apos;avais besoin de me sentir profondément utile.</strong>
            </p>
            <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, lineHeight: 1.75, margin: "20px 0 0", color: "#4a4f3f" }}>
              Chaque année en France, des milliers de chiens sont abandonnés. Des personnes se
              sont senties seules, dépassées, sans clés pour comprendre et agir. Un comportement mal
              compris, une situation qui s&apos;emballe, et tout un lien qui se fragilise…
            </p>
            <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 17, lineHeight: 1.75, margin: "20px 0 0", color: "#4a4f3f" }}>
              C&apos;est exactement là que je voulais être. Il ne manquait plus qu&apos;un nom
              pour tout ça… C&apos;est ainsi qu&apos;est née{" "}
              <strong style={{ fontWeight: 700, color: "#6b7a44" }}>Nova Lien</strong>.
            </p>
          </div>
          </div>
        </div>
      </section>


      {/* MILA : après le passage à l'acte, avant « Pourquoi Nova Lien ? » */}
      <section className="ap-section" style={{ padding: "96px 56px", background: "#fbfaf4" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <OriginCard s={STORIES[3]} i={3} />
        </div>
      </section>

      {/* POURQUOI NOVA LIEN */}
      <Meaning />

      {/* CTA */}
      <section className="ap-section" style={{ padding: "110px 56px", background: "#fbfaf4" }}>
        <div
          className="ap-cta-card"
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            background: "#f1ecdc",
            color: "#1c2018",
            borderRadius: 36,
            padding: "72px 64px",
            display: "grid",
            gridTemplateColumns: "1.2fr 1fr",
            gap: 56,
            alignItems: "center",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "relative" }}>
            <Eyebrow className="ap-cta-eyebrow">Vous vous reconnaissez dans tout ça&nbsp;?</Eyebrow>
            <h2
              style={{
                fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: "clamp(36px, 4vw, 56px)",
                lineHeight: 1,
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              On en parle ?
              <br />
              <span style={{ color: "#6b7a44" }}>
                Sans engagement.
              </span>
            </h2>
            <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 16, lineHeight: 1.65, margin: "24px 0 0", color: "#4a4f3f", maxWidth: 420 }}>
              Une question, un doute, l&apos;envie d&apos;en savoir plus ? Remplissez le formulaire
              de premier contact, je vous réponds sous 48&nbsp;h.
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, position: "relative" }}>
            <Link
              href="/contact"
              style={{
                background: "#8f9e63",
                color: "#fbfaf4",
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 15,
                padding: "18px 28px",
                borderRadius: 999,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                textDecoration: "none",
              }}
            >
              <span>Demande de premier contact</span>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 99,
                  background: "#fbfaf4",
                  color: "#6b7a44",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 14,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                <ArrowIcon size={15} />
              </span>
            </Link>
            <Link
              href="/services"
              style={{
                background: "rgba(143,158,99,0.12)",
                color: "#1c2018",
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 15,
                padding: "18px 28px",
                borderRadius: 999,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                textDecoration: "none",
                border: "1px solid rgba(143,158,99,0.25)",
              }}
            >
              <span>Voir mes prestations</span>
              <span style={{ fontSize: 18, color: "#6b7a44" }}>→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
