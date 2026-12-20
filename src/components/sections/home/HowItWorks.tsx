import Eyebrow from "@/components/ui/Eyebrow";
import Photo from "@/components/ui/Photo";
import bilanPhoto from "@/assets/photos/bilan.webp";
import seancePhoto from "@/assets/photos/seance.webp";

type Props = {
  /** Prix du catalogue (Admin > Réglages), en euros. */
  bilanPrice: number;
  sessionPrice: number;
  /** Sur la page Services, ce titre est le titre principal de la page (h1). */
  headingLevel?: "h1" | "h2";
};

const fmt = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0€`;

export default function HowItWorks({ bilanPrice, sessionPrice, headingLevel = "h2" }: Props) {
  const Heading = headingLevel;
  const CardHeading = headingLevel === "h1" ? "h2" : "h3";
  return (
    <section
      className="hw-section"
      style={{
        padding: "72px 56px 80px",
        background: "#f1ecdc",
      }}
    >
      <div style={{ maxWidth: 1240, margin: "0 auto", width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <Eyebrow>Le déroulé</Eyebrow>
          <Heading
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "clamp(44px, 6vw, 80px)",
              lineHeight: 1.02,
              margin: 0,
              letterSpacing: "-0.03em",
            }}
          >
            <span style={{ color: "#1c2018" }}>Comment se passe</span>
            <br />
            <span style={{ color: "#6b7a44" }}>un accompagnement&nbsp;?</span>
          </Heading>
          <style>{`
            @media (max-width: 768px) {
              .hw-section { padding: 48px 20px !important; }
              .hw-section h1, .hw-section h2 { font-size: clamp(27px, 8.4vw, 44px) !important; }
              .hw-grid { grid-template-columns: minmax(0, 1fr) !important; }
              .hw-grid > * { padding: 24px 20px !important; min-width: 0; }
            }
          `}</style>
          <p
            style={{
              fontFamily: "var(--font-manrope), system-ui, sans-serif",
              fontSize: 16,
              lineHeight: 1.6,
              color: "#4a4f3f",
              maxWidth: 600,
              margin: "16px auto 0",
            }}
          >
            Je me déplace chez vous, dans votre environnement de tous les jours. C&apos;est là que
            j&apos;analyse votre chien au plus proche de votre quotidien.
          </p>
        </div>

        <div className="hw-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Bilan */}
          <div
            style={{
              background: "#8f9e63",
              color: "#fbfaf4",
              borderRadius: 28,
              padding: "28px 28px 34px",
              position: "relative",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Photo
              src={bilanPhoto}
              alt="Amandine Pinto, souriante, prend des notes face à une cliente lors d'un bilan comportemental"
              sizes="(max-width: 768px) 100vw, 560px"
              aspect="16 / 10"
              position="30% 35%"
              radius={20}
              priority={headingLevel === "h1"}
              style={{ marginBottom: 24 }}
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.18)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 700,
                  fontSize: 16,
                  flexShrink: 0,
                }}
              >
                01
              </div>
              <div
                style={{
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 11,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  opacity: 0.85,
                }}
              >
                Point de départ obligatoire
              </div>
            </div>
            <CardHeading
              style={{
                fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 30,
                margin: 0,
                lineHeight: 1.05,
                letterSpacing: "-0.01em",
              }}
            >
              Bilan comportemental
            </CardHeading>
            <p
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 14,
                lineHeight: 1.6,
                opacity: 0.92,
                marginTop: 16,
                flex: 1,
              }}
            >
              Une rencontre d&apos;environ{" "}
              <strong>1h à votre domicile</strong>, sans jugement, pour échanger en profondeur sur
              votre chien, votre quotidien et vos objectifs. Je pose ensuite un programme entièrement
              personnalisé.
            </p>
            <div
              style={{
                marginTop: 28,
                padding: "16px 20px",
                background: "rgba(255,255,255,0.12)",
                borderRadius: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 13,
                  opacity: 0.9,
                }}
              >
                Tarif bilan
              </span>
              <span
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 700,
                  fontSize: 28,
                }}
              >
                {fmt(bilanPrice)}
              </span>
            </div>
            <div
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 12,
                opacity: 0.75,
                marginTop: 10,
              }}
            >
              Réglé le jour du rendez-vous.
            </div>
          </div>

          {/* Suivi */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e8e4d4",
              borderRadius: 28,
              padding: "28px 28px 34px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Photo
              src={seancePhoto}
              alt="Séance individuelle en extérieur : un homme et son rottweiler face à l'éducatrice, sur un terrain herbeux"
              sizes="(max-width: 768px) 100vw, 560px"
              aspect="16 / 10"
              position="50% 68%"
              radius={20}
              style={{ marginBottom: 24 }}
            />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "#dde2ce",
                  color: "#6b7a44",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 700,
                  fontSize: 16,
                  flexShrink: 0,
                }}
              >
                02
              </div>
              <div
                style={{
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 11,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  color: "#6b7a44",
                }}
              >
                Suivi personnalisé
              </div>
            </div>
            <CardHeading
              style={{
                fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                fontWeight: 600,
                fontSize: 30,
                margin: 0,
                lineHeight: 1.05,
                color: "#1c2018",
                letterSpacing: "-0.01em",
              }}
            >
              Séance individuelle
            </CardHeading>
            <p
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 14,
                lineHeight: 1.6,
                color: "#4a4f3f",
                marginTop: 16,
                flex: 1,
              }}
            >
              Chaque chien est unique, chaque séance l&apos;est aussi. Elle prolonge ce que révèle
              le bilan, et s&apos;ajuste à votre rythme.
            </p>
            <div
              style={{
                marginTop: 28,
                padding: "16px 20px",
                background: "#f7f2e3",
                borderRadius: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 13,
                  color: "#4a4f3f",
                }}
              >
                Tarif séance
              </span>
              <span
                style={{
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontWeight: 700,
                  fontSize: 28,
                  color: "#1c2018",
                }}
              >
                {fmt(sessionPrice)}{" "}
                <span
                  style={{
                    fontSize: 14,
                    color: "#7a7f6b",
                    fontWeight: 500,
                  }}
                >
                  / heure
                </span>
              </span>
            </div>
            <div
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 12,
                color: "#7a7f6b",
                marginTop: 10,
              }}
            >
              Forfaits disponibles.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
