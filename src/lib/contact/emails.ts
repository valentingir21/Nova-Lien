import { SITE_URL } from "@/lib/site";
import { EMAIL_COLORS as C, EMAIL_FONT, box, emailLayout, emailText, esc, label, para } from "@/lib/email/layout";
import { formatSlot, type Slot } from "@/lib/contact/format";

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
  availability: Slot[];
};

export const SERVICE_LABELS: Record<string, string> = {
  chiot: "Éducation chiot",
  "pre-adoption": "Conseils pré-adoption",
  reeducation: "Rééducation comportementale",
  "renforcement-lien": "Renforcement du lien",
  autre: "Autre",
};

export { esc };
const service = (s: string) => SERVICE_LABELS[s] ?? s;

/** Ligne « libellé / valeur ». */
const row = (k: string, v: string) =>
  `<tr><td class="nl-muted" style="padding:7px 12px 7px 0;width:120px;vertical-align:top;font-family:${EMAIL_FONT};font-size:14px;color:${C.muted};">${k}</td><td class="nl-ink" style="padding:7px 0;vertical-align:top;font-family:${EMAIL_FONT};font-size:15px;color:${C.ink};">${v}</td></tr>`;
const table = (rows: string) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">${rows}</table>`;
const list = (items: string[]) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${items
    .map((i) => `<tr><td class="nl-ink" style="padding:5px 0;font-family:${EMAIL_FONT};font-size:15px;line-height:1.5;color:${C.ink};"><span style="color:${C.sage};">●</span>&nbsp;&nbsp;${i}</td></tr>`)
    .join("")}</table>`;
const sub = (t: string) => `<h2 class="nl-ink" style="margin:4px 0 8px;font-family:${EMAIL_FONT};font-size:17px;font-weight:700;color:${C.ink};">${t}</h2>`;

/* ----------------------------------------------------------------- Amandine */

export function requestEmail(r: ContactRequest) {
  const tel = r.phone.replace(/[^\d+]/g, "");
  const html = emailLayout({
    preheader: `${r.fullName} et ${r.dogName} (${r.address}) : ${r.servicesInterest.map(service).join(", ")}.`,
    title: "Nouvelle demande de contact",
    body: [
      para(`Répondez directement à cet e-mail pour écrire à ${esc(r.fullName)}.`, `font-size:15px;color:${C.muted};`),
      sub("Coordonnées"),
      table(
        row("Nom", `<strong>${esc(r.fullName)}</strong>`) +
          row("Téléphone", `<a href="tel:${esc(tel)}" class="nl-accent" style="color:${C.sageDark};font-weight:700;">${esc(r.phone)}</a>`) +
          row("E-mail", `<a href="mailto:${esc(r.email)}" class="nl-accent" style="color:${C.sageDark};font-weight:700;">${esc(r.email)}</a>`) +
          row("Adresse", esc(r.address)),
      ),
      sub("Le chien"),
      table(
        row("Nom", esc(r.dogName)) +
          row("Race", esc(r.dogBreed)) +
          row("Âge", esc(r.dogAge)) +
          row("Sexe", r.dogSex === "male" ? "Mâle" : "Femelle") +
          row("Stérilisé(e) / castré", r.dogNeutered ? "Oui" : "Non"),
      ),
      sub("La demande"),
      `<div style="margin:0 0 12px;">${list(r.servicesInterest.map((s) => esc(service(s))))}</div>`,
      box(esc(r.description).replace(/\n/g, "<br>")),
      sub("Disponibilités"),
      `<div style="margin:0 0 10px;">${list(r.availability.map((a) => esc(formatSlot(a))))}</div>`,
    ].join("\n"),
  });

  const text = emailText([
    "Nouvelle demande de contact (répondez à cet e-mail pour écrire au visiteur)",
    ["COORDONNÉES", `Nom : ${r.fullName}`, `Téléphone : ${r.phone}`, `E-mail : ${r.email}`, `Adresse : ${r.address}`].join("\n"),
    [
      "LE CHIEN",
      `Nom : ${r.dogName}`,
      `Race : ${r.dogBreed}`,
      `Âge : ${r.dogAge}`,
      `Sexe : ${r.dogSex === "male" ? "Mâle" : "Femelle"}`,
      `Stérilisé(e) / castré : ${r.dogNeutered ? "Oui" : "Non"}`,
    ].join("\n"),
    ["LA DEMANDE", ...r.servicesInterest.map((s) => `- ${service(s)}`), "", r.description].join("\n"),
    ["DISPONIBILITÉS", ...r.availability.map((a) => `- ${formatSlot(a)}`)].join("\n"),
  ]);

  return { subject: `Nouvelle demande : ${r.fullName}`, html, text };
}

/* ------------------------------------------------------------------ Visiteur */

export const CONFIRMATION_SUBJECT = "Votre demande a bien été reçue";

export function confirmationEmail(r: ContactRequest) {
  const recap =
    label("Votre demande") +
    `<div class="nl-ink" style="margin:0 0 16px;font-family:${EMAIL_FONT};font-size:15px;line-height:1.6;color:${C.ink};">Pour <strong>${esc(r.dogName)}</strong> · ${r.servicesInterest
      .map((s) => esc(service(s)))
      .join(", ")}</div>` +
    label("Vos disponibilités") +
    list(r.availability.map((a) => esc(formatSlot(a))));

  const html = emailLayout({
    preheader: "Je vous recontacterai dans les meilleurs délais, généralement sous 48 heures.",
    title: CONFIRMATION_SUBJECT,
    body: [
      para(`<strong class="nl-ink" style="color:${C.ink};">Merci, ${esc(r.fullName)}&nbsp;!</strong>`),
      para("Je vous recontacterai dans les meilleurs délais, généralement sous 48&nbsp;heures, pour convenir d'un premier échange."),
      box(recap),
      para("En attendant, n'hésitez pas à consulter mes questions fréquentes."),
    ].join("\n"),
    cta: { label: "Questions fréquentes", url: `${SITE_URL}/faq` },
  });

  const text = emailText([
    `Merci, ${r.fullName} !`,
    "Je vous recontacterai dans les meilleurs délais, généralement sous 48 heures, pour convenir d'un premier échange.",
    ["VOTRE DEMANDE", `Pour ${r.dogName} · ${r.servicesInterest.map(service).join(", ")}`, "", "VOS DISPONIBILITÉS", ...r.availability.map((a) => `- ${formatSlot(a)}`)].join("\n"),
    `En attendant, n'hésitez pas à consulter mes questions fréquentes : ${SITE_URL}/faq`,
  ]);

  return { subject: CONFIRMATION_SUBJECT, html, text };
}
