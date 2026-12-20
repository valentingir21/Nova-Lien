import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Politique de confidentialité et traitement des données personnelles, Nova Lien.",
  robots: { index: false },
};

const sectionStyle = { marginBottom: 40 };

const h2Style = {
  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
  fontWeight: 600,
  fontSize: 22,
  color: "#1c2018",
  margin: "0 0 12px",
};

const pStyle = {
  fontFamily: "var(--font-manrope), system-ui, sans-serif",
  fontSize: 15,
  lineHeight: 1.75,
  color: "#4a4f3f",
  margin: "0 0 8px",
};

const liStyle = {
  fontFamily: "var(--font-manrope), system-ui, sans-serif",
  fontSize: 15,
  lineHeight: 1.75,
  color: "#4a4f3f",
  marginBottom: 4,
};

export default function ConfidentialitePage() {
  return (
    <section style={{ padding: "80px 56px 120px", background: "#fbfaf4" }}>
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
          Données personnelles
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
          Politique de
          <br />
          <span style={{ color: "#6b7a44" }}>
            confidentialité
          </span>
        </h1>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Responsable du traitement</h2>
          <p style={pStyle}>Amandine Pinto, Nova Lien, Dijon (21000), France.<br />
            Contact : <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#6b7a44" }}>{CONTACT_EMAIL}</a></p>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Deux usages, deux situations</h2>
          <p style={pStyle}>Ce site traite des données dans deux cas : lorsque vous remplissez le formulaire de premier contact, et lorsque vous bénéficiez d&apos;un accompagnement avec accès à votre espace privé (comptes rendus, exercices, rendez-vous).</p>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Données collectées</h2>
          <p style={pStyle}>Formulaire de contact :</p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Nom, prénom, téléphone, adresse e-mail, commune</li>
            <li style={liStyle}>Informations sur votre chien (nom, race, âge, sexe, stérilisation)</li>
            <li style={liStyle}>Description de votre situation, disponibilités</li>
          </ul>
          <p style={{ ...pStyle, marginTop: 12 }}>Espace privé (accompagnement) :</p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Coordonnées et composition du foyer</li>
            <li style={liStyle}>Informations sur votre chien : identité, santé déclarée, habitudes, comportements</li>
            <li style={liStyle}>Observations de séance, comptes rendus, exercices et leur suivi jour par jour (coches, ressentis, notes, membres du foyer qui s&apos;entraînent, périodes de pause)</li>
            <li style={liStyle}>Vos échanges avec Amandine entre les séances (blocages signalés, vidéos envoyées, demandes de passage de niveau)</li>
            <li style={liStyle}>Vos préférences de rappel et, si vous les activez, l&apos;identifiant technique de notification de votre appareil</li>
            <li style={liStyle}>Vos objectifs, vos retours de séance et vos éventuels avis</li>
            <li style={liStyle}>Photos et vidéos prises pendant les séances ou envoyées par vous</li>
            <li style={liStyle}>Forfaits, rendez-vous et modes de paiement (aucune donnée bancaire n&apos;est stockée)</li>
            <li style={liStyle}>Données de connexion (adresse e-mail, date de dernière connexion)</li>
          </ul>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Finalités</h2>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Répondre à votre demande de contact</li>
            <li style={liStyle}>Assurer le suivi de votre accompagnement : comptes rendus, exercices, progression</li>
            <li style={liStyle}>Organiser les rendez-vous (propositions, confirmations, rappels)</li>
            <li style={liStyle}>Communiquer avec vous par e-mail selon vos préférences, et vous envoyer les rappels d&apos;entraînement que vous avez choisis (e-mail ou notification sur votre téléphone)</li>
            <li style={liStyle}>Publier, avec votre accord et après relecture, l&apos;avis que vous choisissez de laisser</li>
          </ul>
          <p style={pStyle}>Aucune donnée n&apos;est exploitée à des fins publicitaires, ni revendue.</p>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Bases légales</h2>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Exécution du contrat d&apos;accompagnement (article 6.1.b du RGPD) pour le suivi, les comptes rendus et les rendez-vous</li>
            <li style={liStyle}>Consentement (article 6.1.a) pour le formulaire de contact, les notifications par e-mail et la publication d&apos;un avis. Ce consentement est recueilli lors de votre première connexion, horodaté, et peut être retiré à tout moment</li>
            <li style={liStyle}>Intérêt légitime (article 6.1.f) pour la sécurité du service et la prévention des abus</li>
          </ul>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Destinataires et sous-traitants</h2>
          <p style={pStyle}>Vos données sont accessibles uniquement à Amandine Pinto. Vous seul(e) accédez à votre dossier, protégé par un mot de passe personnel. Les prestataires techniques suivants interviennent, dans le respect du RGPD :</p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Supabase (base de données, authentification, stockage des fichiers) : hébergement dans l&apos;Union européenne (Irlande)</li>
            <li style={liStyle}>Vercel (hébergement du site) : fonctions exécutées en Europe (Paris) lorsque c&apos;est possible</li>
            <li style={liStyle}>Resend (envoi des e-mails) : prestataire encadré par des clauses contractuelles types</li>
            <li style={liStyle}>Services de notification de votre navigateur ou de votre téléphone (Apple, Google, Mozilla), uniquement si vous activez les rappels sur votre appareil : ils acheminent un court message chiffré (sans contenu de votre dossier), que vous pouvez couper à tout moment</li>
          </ul>
          <p style={pStyle}>Les photos et vidéos sont stockées dans des espaces privés et ne sont accessibles que par des liens temporaires.</p>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Durées de conservation</h2>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Demande de contact sans suite : 3 ans après le dernier échange. Elle est enregistrée dans l&apos;espace d&apos;administration sécurisé d&apos;Amandine (en plus de l&apos;e-mail), pour ne jamais être perdue, puis supprimée à l&apos;issue de ce délai</li>
            <li style={liStyle}>Dossier d&apos;accompagnement : pendant l&apos;accompagnement, puis 3 ans après sa fin, avant suppression ou anonymisation</li>
            <li style={liStyle}>Données de facturation : durée légale applicable (10 ans pour les pièces comptables)</li>
            <li style={liStyle}>Journal technique des e-mails envoyés : 3 ans</li>
          </ul>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Vos droits</h2>
          <p style={pStyle}>Conformément au RGPD, vous disposez des droits suivants :</p>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li style={liStyle}>Droit d&apos;accès à vos données, y compris les observations rédigées à votre sujet</li>
            <li style={liStyle}>Droit de rectification</li>
            <li style={liStyle}>Droit à l&apos;effacement (« droit à l&apos;oubli »)</li>
            <li style={liStyle}>Droit à la portabilité : depuis votre espace (« Mon compte »), vous pouvez télécharger vos données</li>
            <li style={liStyle}>Droit d&apos;opposition et de limitation</li>
            <li style={liStyle}>Droit de retirer votre consentement à tout moment</li>
          </ul>
          <p style={{ ...pStyle, marginTop: 12 }}>
            Pour exercer ces droits, utilisez « Mon compte » dans votre espace ou écrivez à <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "#6b7a44" }}>{CONTACT_EMAIL}</a>. Une réponse vous sera apportée dans un délai d&apos;un mois. Vous pouvez également introduire une réclamation auprès de la{" "}
            <a href="https://www.cnil.fr" style={{ color: "#6b7a44" }} target="_blank" rel="noopener noreferrer">
              CNIL
            </a>
            .
          </p>

        </div>

        <div style={sectionStyle}>
          <h2 style={h2Style}>Cookies</h2>
          <p style={pStyle}>Ce site n&apos;utilise aucun cookie de traçage ou publicitaire. Seuls des cookies techniques strictement nécessaires sont déposés, notamment pour maintenir votre connexion à l&apos;espace privé.</p>

        </div>

        <p
          style={{
            ...pStyle,
            color: "#7a7f6b",
            fontSize: 13,
            marginTop: 32,
            borderTop: "1px solid #e8e4d4",
            paddingTop: 20,
          }}
        >
          Dernière mise à jour : novembre 2026
        </p>
      </div>
    </section>
  );
}
