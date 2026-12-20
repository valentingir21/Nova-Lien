import Link from "next/link";
import ZoneMap from "@/components/ZoneMap";
import { CONTACT_EMAIL } from "@/lib/site";

const coords = [
  {
    l: "Téléphone",
    v: "06 13 31 21 47",
    href: "tel:+33613312147",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.5 19.79 19.79 0 0 1 1.61 4.9 2 2 0 0 1 3.6 2.72h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 10.3a16 16 0 0 0 6 6l.92-.92a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 17.92z" />
      </svg>
    ),
  },
  {
    l: "Email",
    v: CONTACT_EMAIL,
    href: `mailto:${CONTACT_EMAIL}`,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    l: "Instagram",
    v: "@nova.lien_",
    href: "https://www.instagram.com/nova.lien_/",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    l: "Facebook",
    v: "Nova Lien",
    href: "https://www.facebook.com/profile.php?id=61574337772678",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
];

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

export default function ContactHome() {
  return (
    <section className="contact-section" style={{ padding: "120px 56px", background: "#f1ecdc" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div
          className="contact-card"
          style={{
            background: "#ffffff",
            borderRadius: 36,
            padding: "56px 48px",
            border: "1px solid #e8e4d4",
            boxShadow: "0 24px 60px rgba(28,32,24,0.06)",
            display: "grid",
            gridTemplateColumns: "1fr 1.1fr",
            gap: 56,
            alignItems: "stretch",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div>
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
              Demande de{" "}
              <span style={{ color: "#6b7a44" }}>premier contact.</span>
            </h2>
            <p
              style={{
                fontFamily: "var(--font-manrope), system-ui, sans-serif",
                fontSize: 14,
                color: "#7a7f6b",
                marginTop: 14,
              }}
            >
              Réponse sous 48h.
            </p>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                marginTop: 28,
              }}
            >
              {coords.map((x, i) => (
                <a
                  key={i}
                  href={x.href}
                  target={x.href.startsWith("http") ? "_blank" : undefined}
                  rel={x.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 16px",
                    borderRadius: 12,
                    background: "#f7f2e3",
                    textDecoration: "none",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-manrope), system-ui, sans-serif",
                      fontSize: 11,
                      color: "#7a7f6b",
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                    }}
                  >
                    {x.l}
                  </span>
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                      fontWeight: 600,
                      fontSize: 14,
                      color: "#1c2018",
                    }}
                  >
                    {breakEmail(x.v)}
                    <span style={{ color: "#6b7a44", display: "flex" }}>{x.icon}</span>
                  </span>
                </a>
              ))}
            </div>
            </div>

          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20, minHeight: 0, overflow: "hidden" }}>
            <style>{`
              .contact-cta { transition: background 0.2s; }
              .contact-cta:hover { background: #7a8d54 !important; }
              .contact-cta:hover .contact-cta-icon { transform: rotate(-15deg) scale(1.15); }
              .contact-cta-icon { transition: transform 0.25s cubic-bezier(.34,1.56,.64,1); }
            `}</style>
            <Link
              href="/contact"
              className="contact-cta"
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
              <span>Remplir le formulaire de contact</span>
              <span
                className="contact-cta-icon"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 99,
                  background: "#fbfaf4",
                  color: "#6b7a44",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  <path d="m15 5 4 4" />
                </svg>
              </span>
            </Link>

            {/* Map */}
            <div className="contact-map-wrapper" style={{ flex: 1, minHeight: 0, position: "relative" }}>
            <ZoneMap radius={16} />
            </div>
            <Link href="/zone-intervention" className="zone-link">
              Voir la zone d&apos;intervention et les communes
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
