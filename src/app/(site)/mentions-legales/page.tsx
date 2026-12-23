import type { Metadata } from "next";
import { JsonLd, breadcrumb, pageMeta } from "@/lib/seo";
import { LEGAL } from "@/lib/legal";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Mentions légales",
  description: "Mentions légales du site Nova Lien : éditrice, hébergement, propriété intellectuelle et médiation.",
  path: "/mentions-legales",
});

const sectionStyle = {
  marginBottom: 40,
};

const h2Style = {
  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
  fontWeight: 600,
  fontSize: 22,
  color: "#1c2018",
  margin: "0 0 12px",
};

const linkStyle = { color: "#1c2018", textDecoration: "underline", textDecorationColor: "#8f9e63", textUnderlineOffset: 3 };

const pStyle = {
  fontFamily: "var(--font-manrope), system-ui, sans-serif",
  fontSize: 15,
  lineHeight: 1.75,
  color: "#4a4f3f",
  margin: "0 0 8px",
};

export default function MentionsLegalesPage() {
  const m = LEGAL.mediator;
  return (
    <section className="legal-section" style={{ padding: "80px 56px 120px", background: "#fbfaf4" }}>
      <JsonLd data={breadcrumb([{ name: "Mentions légales", path: "/mentions-legales" }])} />
      <style>{`@media (max-width: 768px) { .legal-section { padding: 48px 20px 72px !important; } }`}</style>
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <div
          style={{
            display: "inline-flex",
            gap: 10,
            alignItems: "center",
            padding: "8px 16px",
            borderRadius: 999,
            background: "#dde2ce",
            fontFamily: "var(--font-manrope), system-ui, sans-serif",
            fontSize: 13,
            fontWeight: 500,
            color: "#4a4f3f",
            marginBottom: 24,
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: 99, background: "#8f9e63", flexShrink: 0 }} />
          Informations légales
        </div>
        <h1
          style={{
            fontFamily: "var(--font-quicksand), system-ui, sans-serif",
            fontWeight: 600,
            fontSize: "clamp(36px, 5vw, 56px)",
            lineHeight: 1.05,
            color: "#1c2018",
            margin: "0 0 48px",
            letterSpacing: "-0.02em",
          }}
        >
          Mentions légales
        </h1>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Éditrice du site</h2>
          <p style={pStyle}><strong>{LEGAL.editor}</strong>, nom commercial {LEGAL.tradeName}</p>
          <p style={pStyle}>{LEGAL.activity}. {LEGAL.editorStatus}.</p>
          <p style={pStyle}>Adresse&nbsp;: {LEGAL.address || LEGAL.city}</p>
          <p style={pStyle}>Téléphone&nbsp;: {LEGAL.phone}</p>
          <p style={pStyle}>E-mail&nbsp;: <a href={`mailto:${CONTACT_EMAIL}`} style={linkStyle}>{CONTACT_EMAIL}</a></p>
          <p style={pStyle}>SIRET&nbsp;: {LEGAL.siret}</p>
          {LEGAL.registration && <p style={pStyle}>{LEGAL.registration}</p>}
          {LEGAL.vat && <p style={pStyle}>{LEGAL.vat}</p>}
          <p style={pStyle}>Directrice de la publication&nbsp;: {LEGAL.publicationDirector}</p>
        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Hébergement</h2>
          <p style={pStyle}>Ce site est hébergé par {LEGAL.host.name}</p>
          <p style={pStyle}>{LEGAL.host.address}</p>
          <p style={pStyle}>Téléphone&nbsp;: {LEGAL.host.phone}</p>
          <p style={pStyle}>
            <a href={LEGAL.host.website} style={linkStyle}>vercel.com</a>
          </p>
          <p style={pStyle}>
            Base de données, comptes et fichiers de l&apos;espace client&nbsp;: Supabase (serveurs en Irlande, Union européenne). Envoi des e-mails&nbsp;: Resend (États-Unis). Le détail figure dans la{" "}
            <a href="/confidentialite" style={linkStyle}>politique de confidentialité</a>.
          </p>
        </div>

        {m.name && (
          <div style={sectionStyle}>
            <h2 style={h2Style}>Médiation de la consommation</h2>
            <p style={pStyle}>
              En cas de litige, le client adresse d&apos;abord une réclamation écrite à {LEGAL.tradeName}, à{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} style={linkStyle}>{CONTACT_EMAIL}</a>. Si la réponse ne le satisfait pas
              ou en l&apos;absence de réponse, il peut saisir gratuitement, dans l&apos;année suivant sa réclamation, le
              médiateur de la consommation&nbsp;: {m.name}
              {m.address && <>, {m.address}</>}
              {m.website && (
                <>
                  ,{" "}
                  <a href={m.website} target="_blank" rel="noopener noreferrer" style={linkStyle}>
                    {m.website}
                  </a>
                </>
              )}
              .
            </p>
          </div>
        )}

        <div style={sectionStyle}>
          <h2 style={h2Style}>Propriété intellectuelle</h2>
          <p style={pStyle}>
            L&apos;ensemble du contenu de ce site (textes, images, logo, structure) est la propriété
            de {LEGAL.editor}, sauf mention contraire.
          </p>
          <p style={pStyle}>
            Toute reproduction, distribution ou utilisation sans autorisation préalable est interdite.
          </p>
          {LEGAL.photoCredits.length > 0 && (
            <>
              <p style={pStyle}>Crédits photos&nbsp;:</p>
              <ul style={{ ...pStyle, paddingLeft: 20 }}>
                {LEGAL.photoCredits.map((c) => (
                  <li key={c.photo}>{c.photo}&nbsp;: {c.credit}</li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Limitation de responsabilité</h2>
          <p style={pStyle}>
            Les informations publiées sur ce site sont données à titre indicatif et ne remplacent pas un
            bilan comportemental ni l&apos;avis d&apos;un vétérinaire. {LEGAL.tradeName} s&apos;efforce de
            les maintenir à jour sans pouvoir garantir leur exhaustivité.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Droit applicable</h2>
          <p style={pStyle}>
            Le présent site et ses mentions légales sont soumis au droit français. Si vous êtes un
            consommateur, vous pouvez saisir la juridiction de votre domicile ou toute autre juridiction
            compétente selon la loi.
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Contact</h2>
          <p style={pStyle}>
            Pour toute question relative aux présentes mentions légales, vous pouvez écrire
            à l&apos;adresse&nbsp;: <a href={`mailto:${CONTACT_EMAIL}`} style={linkStyle}>{CONTACT_EMAIL}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
