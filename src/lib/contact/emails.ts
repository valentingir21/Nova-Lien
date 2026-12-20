import { CONTACT_EMAIL, PHONE_DISPLAY, SITE_DOMAIN, SITE_URL } from "@/lib/site";

/** Demande telle que validée par la route /api/contact (texte brut, non échappé). */
export type ContactRequest = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  dogName: string;
  dogBreed: string;
  dogAge: string;
  dogSex: "male" | "female";
  dogNeutered: boolean;
  servicesInterest: string[];
  description: string;
  availability: { date: string; timeOfDay: string }[];
};

export const SERVICE_LABELS: Record<string, string> = {
  chiot: "Éducation chiot",
  "pre-adoption": "Pré-adoption",
  reeducation: "Rééducation comportementale",
  "renforcement-lien": "Renforcement du lien",
  autre: "Autre",
};

const TIME_LABELS: Record<string, string> = { morning: "Matin", afternoon: "Après-midi", evening: "Soir" };

/** Échappement HTML de toute saisie du visiteur avant injection dans un e-mail. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const service = (s: string) => SERVICE_LABELS[s] ?? s;
const slot = (a: { date: string; timeOfDay: string }) => `${a.date} · ${TIME_LABELS[a.timeOfDay] ?? a.timeOfDay}`;

// Palette et polices du site (les clients mail sans Quicksand/Manrope retombent sur Arial).
const C = { bg: "#fbfaf4", cream: "#f1ecdc", sage: "#8f9e63", sageDark: "#6b7a44", ink: "#1c2018", muted: "#4a4f3f", subtle: "#7a7f6b", border: "#e8e4d4", white: "#ffffff" };
const TITLE = "'Quicksand', 'Trebuchet MS', Arial, sans-serif";
const BODY = "'Manrope', 'Helvetica Neue', Arial, sans-serif";
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600&family=Quicksand:wght@600&display=swap" rel="stylesheet"/>`;

function shell(title: string, inner: string) {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${title}</title>${FONTS}</head>
<body style="margin:0; padding:0; background:${C.bg};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}; padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px; background:${C.white}; border:1px solid ${C.border}; border-radius:24px; overflow:hidden;">
        ${inner}
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/* ----------------------------------------------------------------- Amandine */

export function requestEmail(r: ContactRequest) {
  const d = {
    fullName: esc(r.fullName),
    phone: esc(r.phone),
    email: esc(r.email),
    address: esc(r.address),
    dogName: esc(r.dogName),
    dogBreed: esc(r.dogBreed),
    dogAge: esc(r.dogAge),
    description: esc(r.description).replace(/\n/g, "<br/>"),
  };
  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0; color:${C.subtle}; width:140px; font-family:${BODY}; font-size:14px; vertical-align:top;">${label}</td><td style="padding:6px 0; color:${C.ink}; font-family:${BODY}; font-size:14px;">${value}</td></tr>`;
  const h2 = (t: string) => `<h2 style="font-family:${TITLE}; font-size:17px; font-weight:600; color:${C.ink}; margin:24px 0 8px;">${t}</h2>`;
  const list = (items: string[]) =>
    `<ul style="margin:0; padding-left:20px; font-family:${BODY}; font-size:14px; color:${C.ink}; line-height:1.7;">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;

  const html = shell(
    "Nouvelle demande de contact",
    `<tr><td style="background:${C.sage}; padding:20px 28px;">
        <div style="font-family:${TITLE}; font-size:19px; font-weight:600; color:${C.bg};">Nouvelle demande de contact</div>
        <div style="font-family:${BODY}; font-size:13px; color:${C.cream}; margin-top:4px;">Répondez directement à cet e-mail pour écrire à ${d.fullName}.</div>
      </td></tr>
      <tr><td style="padding:8px 28px 28px;">
        ${h2("Coordonnées")}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${row("Nom", `<strong>${d.fullName}</strong>`)}
          ${row("Téléphone", `<a href="tel:${d.phone.replace(/\s/g, "")}" style="color:${C.sageDark};">${d.phone}</a>`)}
          ${row("E-mail", `<a href="mailto:${d.email}" style="color:${C.sageDark};">${d.email}</a>`)}
          ${row("Commune", d.address)}
        </table>
        ${h2("Le chien")}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${row("Nom", d.dogName)}
          ${row("Race", d.dogBreed)}
          ${row("Âge", d.dogAge)}
          ${row("Sexe", r.dogSex === "male" ? "Mâle" : "Femelle")}
          ${row("Stérilisé(e) / castré", r.dogNeutered ? "Oui" : "Non")}
        </table>
        ${h2("Services demandés")}
        ${list(r.servicesInterest.map((s) => esc(service(s))))}
        ${h2("Description")}
        <div style="background:${C.cream}; padding:16px; border-radius:12px; font-family:${BODY}; font-size:14px; line-height:1.65; color:${C.ink};">${d.description}</div>
        ${h2("Disponibilités")}
        ${list(r.availability.map((a) => esc(slot(a))))}
        <p style="font-family:${BODY}; font-size:12px; color:${C.subtle}; margin:28px 0 0;">Envoyé depuis le formulaire de ${SITE_DOMAIN}</p>
      </td></tr>`,
  );

  const text = [
    "Nouvelle demande de contact (répondez à cet e-mail pour écrire au visiteur)",
    "",
    "COORDONNÉES",
    `Nom : ${r.fullName}`,
    `Téléphone : ${r.phone}`,
    `E-mail : ${r.email}`,
    `Commune : ${r.address}`,
    "",
    "LE CHIEN",
    `Nom : ${r.dogName}`,
    `Race : ${r.dogBreed}`,
    `Âge : ${r.dogAge}`,
    `Sexe : ${r.dogSex === "male" ? "Mâle" : "Femelle"}`,
    `Stérilisé(e) / castré : ${r.dogNeutered ? "Oui" : "Non"}`,
    "",
    "SERVICES DEMANDÉS",
    ...r.servicesInterest.map((s) => `- ${service(s)}`),
    "",
    "DESCRIPTION",
    r.description,
    "",
    "DISPONIBILITÉS",
    ...r.availability.map((a) => `- ${slot(a)}`),
  ].join("\n");

  return { subject: `Nouvelle demande de ${r.fullName} (${r.address})`, html, text };
}

/* ------------------------------------------------------------------ Visiteur */

export function confirmationEmail(r: ContactRequest) {
  const name = esc(r.fullName);
  const dog = esc(r.dogName);
  const services = r.servicesInterest.map((s) => esc(service(s))).join(", ");
  const p = (inner: string, extra = "") =>
    `<p style="font-family:${BODY}; font-size:16px; line-height:1.65; color:${C.muted}; margin:0 0 16px;${extra}">${inner}</p>`;

  const html = shell(
    "Votre demande a bien été reçue",
    `<tr><td align="center" style="background:${C.sage}; padding:32px 28px 28px;">
        <img src="${SITE_URL}/logo-novalien.png" width="72" height="72" alt="Nova Lien" style="display:block; width:72px; height:72px; border-radius:50%; margin:0 auto 16px;"/>
        <div style="font-family:${TITLE}; font-size:24px; font-weight:600; color:${C.bg};">Merci, ${name} !</div>
        <div style="font-family:${BODY}; font-size:15px; color:${C.cream}; margin-top:6px;">Votre message a bien été reçu.</div>
      </td></tr>
      <tr><td style="padding:32px 28px 8px;">
        ${p(`Je vous recontacterai dans les meilleurs délais, généralement <strong style="color:${C.ink};">sous 48h</strong>, pour convenir d'un premier échange.`)}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream}; border-radius:16px; margin:8px 0 24px;">
          <tr><td style="padding:16px 20px; font-family:${BODY}; font-size:14px; line-height:1.6; color:${C.ink};">
            <div style="font-size:11px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:${C.sageDark}; margin-bottom:6px;">Votre demande</div>
            Pour <strong>${dog}</strong> · ${services}
          </td></tr>
        </table>
        ${p(`En attendant, n'hésitez pas à consulter mes questions fréquentes ou à me contacter directement au <a href="tel:${PHONE_DISPLAY.replace(/\s/g, "")}" style="color:${C.sageDark}; font-weight:600; text-decoration:none;">${PHONE_DISPLAY}</a>.`)}
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="background:${C.sage}; border-radius:999px;">
          <a href="${SITE_URL}/faq" style="display:inline-block; padding:12px 24px; font-family:${BODY}; font-size:15px; font-weight:600; color:${C.bg}; text-decoration:none;">Questions fréquentes</a>
        </td></tr></table>
        ${p(`Vous pouvez aussi répondre directement à cet e-mail.`, ` font-size:14px; color:${C.subtle};`)}
      </td></tr>
      <tr><td style="padding:20px 28px 28px; border-top:1px solid ${C.border};">
        <div style="font-family:${TITLE}; font-size:15px; font-weight:600; color:${C.ink};">Amandine Pinto</div>
        <div style="font-family:${BODY}; font-size:13px; line-height:1.6; color:${C.subtle};">Éducatrice canine comportementaliste<br/>Nova Lien · Dijon &amp; alentours<br/><a href="${SITE_URL}" style="color:${C.sageDark}; text-decoration:none;">${SITE_DOMAIN}</a></div>
      </td></tr>`,
  );

  const text = [
    `Merci, ${r.fullName} !`,
    "Votre message a bien été reçu.",
    "",
    "Je vous recontacterai dans les meilleurs délais, généralement sous 48h, pour convenir d'un premier échange.",
    "",
    `Votre demande : pour ${r.dogName} · ${r.servicesInterest.map(service).join(", ")}`,
    "",
    `En attendant, n'hésitez pas à consulter mes questions fréquentes (${SITE_URL}/faq) ou à me contacter directement au ${PHONE_DISPLAY}.`,
    "Vous pouvez aussi répondre directement à cet e-mail.",
    "",
    "Amandine Pinto",
    "Éducatrice canine comportementaliste",
    "Nova Lien · Dijon & alentours",
    `${SITE_DOMAIN} · ${CONTACT_EMAIL}`,
  ].join("\n");

  return { subject: "Votre demande a bien été reçue · Nova Lien", html, text };
}
