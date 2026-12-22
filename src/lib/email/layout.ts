/**
 * Base commune de tous les e-mails NOVA LIEN (formulaire de contact, espace client,
 * modèles Supabase générés par scripts/email-templates.ts, signature Gmail).
 *
 * Règles : 600 px de large au plus, tableaux et styles en ligne (Gmail, Apple Mail,
 * Outlook), texte d'aperçu, un seul bouton principal, polices système (aucun appel
 * à un service tiers), logo PNG carré et rond sur https://novalien.fr.
 *
 * Toujours en clair (« light only ») : les couleurs du site, même si le téléphone est en
 * mode sombre. Chaque fond est posé deux fois (attribut bgcolor et style) sur les tableaux
 * et les cellules. Les messageries qui inversent malgré tout (Gmail mobile, Outlook)
 * inversent fonds et textes ensemble : le texte reste lisible, et le logo garde son rond
 * crème (fond en dégradé uni, que ces messageries n'inversent pas).
 * Pour changer une couleur ou la signature : uniquement ici.
 */
import { SITE_URL } from "@/lib/site";

export const EMAIL_COLORS = {
  page: "#f1ecdc",
  card: "#fbfaf4",
  sage: "#8f9e63",
  sageDark: "#6b7a44",
  ink: "#1c2018",
  body: "#4a4f3f",
  muted: "#7a7f6b",
  border: "#e8e4d4",
  soft: "#f1ecdc",
};
const C = EMAIL_COLORS;
export const EMAIL_FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/** Adresse publique et stable du logo (PNG carré 192 × 192, coins transparents). */
export const EMAIL_LOGO_URL = `${SITE_URL}/email/logo-nova-lien.png`;

/**
 * Logo : taille fixe, et si l'image est bloquée, un rond vert clair avec « Nova Lien »
 * en vert foncé et gras (texte alternatif stylé) au lieu d'une icône d'image cassée.
 */
const logoStyle = (s: number) =>
  `display:block;width:${s}px;height:${s}px;border:0;border-radius:50%;background-color:#dde2ce;color:${C.sageDark};font-family:${EMAIL_FONT};font-size:${Math.round(s * 0.21)}px;font-weight:700;line-height:${Math.floor(s / 2) - 1}px;text-align:center;`;

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/** Évite un mot seul en fin de titre : espace insécable avant le dernier mot. */
const noOrphan = (t: string) => t.replace(/ (\S+)$/, "&nbsp;$1");

/** Paragraphe standard. Le contenu doit déjà être échappé. */
export const para = (html: string, extra = "") =>
  `<p class="nl-text" style="margin:0 0 18px;font-family:${EMAIL_FONT};font-size:16px;line-height:1.7;color:${C.body};${extra}">${html}</p>`;

/** Encadré beige (récapitulatif, citation). */
export const box = (html: string) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:6px 0 24px;"><tr><td class="nl-box" bgcolor="${C.soft}" style="background-color:${C.soft};border-radius:16px;padding:20px 22px;font-family:${EMAIL_FONT};font-size:15px;line-height:1.65;color:${C.ink};">${html}</td></tr></table>`;

/** Petit titre de rubrique (majuscules espacées). */
export const label = (t: string) =>
  `<div class="nl-label" style="font-family:${EMAIL_FONT};font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${C.sageDark};margin:0 0 8px;">${t}</div>`;

/**
 * Bouton principal « bulletproof » (VML pour Outlook sur Windows). Fond doublé d'un dégradé uni :
 * les applis Gmail en mode sombre n'inversent pas les images de fond, le vert reste celui du site.
 */
export function button(labelText: string, url: string) {
  const u = esc(url);
  const l = esc(labelText);
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:6px 0 26px;"><tr><td bgcolor="${C.sage}" style="border-radius:999px;background-color:${C.sage};">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${u}" style="height:50px;v-text-anchor:middle;width:280px;" arcsize="50%" stroke="f" fillcolor="${C.sage}"><w:anchorlock/><center style="color:#fbfaf4;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${l}</center></v:roundrect><![endif]-->
<!--[if !mso]><!-- --><a href="${u}" class="nl-button" style="display:inline-block;background-color:${C.sage};background-image:linear-gradient(${C.sage},${C.sage});color:#fbfaf4;font-family:${EMAIL_FONT};font-size:16px;font-weight:700;line-height:50px;padding:0 30px;border-radius:999px;text-decoration:none;">${l}</a><!--<![endif]-->
</td></tr></table>`;
}

/**
 * Signature commune : logo rond à gauche ; nom, métier, lieu, baseline et site à droite.
 * Tableau simple et styles en ligne : réutilisée telle quelle pour la signature Gmail.
 */
export function signatureHtml(opts: { logoSize?: number; withRule?: boolean; cremeRing?: boolean } = {}) {
  const s = opts.logoSize ?? 56;
  const img = `<a href="${SITE_URL}" style="text-decoration:none;"><img src="${EMAIL_LOGO_URL}" width="${s}" height="${s}" alt="Nova Lien" style="${logoStyle(s)}"></a>`;
  // Rond crème autour du logo : invisible sur la carte crème, il reste crème si la messagerie inverse les couleurs.
  const logo = opts.cremeRing
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="${C.card}" style="padding:4px;border-radius:50%;background-color:${C.card};background-image:linear-gradient(${C.card},${C.card});">${img}</td></tr></table>`
    : img;
  const rule = opts.withRule ? `<div style="border-top:1px solid ${C.sage};margin:0 0 14px;line-height:0;font-size:0;width:320px;max-width:100%;">&nbsp;</div>` : "";
  return `${rule}<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
<tr>
<td valign="middle" style="padding:0 14px 0 0;width:${opts.cremeRing ? s + 8 : s}px;">${logo}</td>
<td valign="middle" style="padding:0;font-family:${EMAIL_FONT};">
<div class="nl-ink" style="font-size:15px;line-height:1.35;font-weight:700;color:${C.ink};">Amandine Pinto</div>
<div class="nl-text" style="font-size:13px;line-height:1.5;color:${C.body};">Éducatrice canine comportementaliste</div>
<div class="nl-text" style="font-size:13px;line-height:1.5;color:${C.body};">Nova Lien · Dijon et alentours</div>
<div class="nl-accent" style="font-size:13px;line-height:1.5;color:${C.sageDark};font-style:italic;">Comprendre votre chien, renforcer&nbsp;votre&nbsp;lien</div>
<div style="font-size:13px;line-height:1.5;"><a href="${SITE_URL}" class="nl-accent" style="color:${C.sageDark};text-decoration:none;font-weight:700;">novalien.fr</a></div>
</td>
</tr>
</table>`;
}

export const SIGNATURE_TEXT = [
  "Amandine Pinto",
  "Éducatrice canine comportementaliste",
  "Nova Lien · Dijon et alentours",
  "Comprendre votre chien, renforcer votre lien",
  "https://novalien.fr",
].join("\n");

export type LayoutOptions = {
  /** Texte d'aperçu affiché par la messagerie à côté de l'objet. */
  preheader: string;
  /** Titre principal (texte brut). */
  title: string;
  /** Corps déjà mis en forme (para, box, label…). */
  body: string;
  cta?: { label: string; url: string };
  /** Petite note sous le bouton (déjà échappée). */
  footnote?: string;
  /** Mention de bas de page pour les clients de l'espace (gestion des notifications). */
  manageNotifications?: boolean;
};

export function emailLayout(o: LayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(o.title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  :root { color-scheme: light only; supported-color-schemes: light only; }
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  a { color:${C.sageDark}; }
  @media (max-width: 600px) {
    .nl-outer { padding:16px 10px !important; }
    .nl-inner { padding:28px 20px 8px !important; }
    .nl-sign { padding:18px 20px 24px !important; }
    .nl-title { font-size:23px !important; }
    .nl-button { display:block !important; text-align:center !important; }
  }
</style>
</head>
<body class="nl-page" bgcolor="${C.page}" style="margin:0;padding:0;background-color:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(o.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="nl-page nl-outer" bgcolor="${C.page}" style="background-color:${C.page};padding:32px 12px;">
<tr><td align="center" bgcolor="${C.page}" style="background-color:${C.page};">
<!--[if mso]><table role="presentation" width="600" cellspacing="0" cellpadding="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="nl-card" bgcolor="${C.card}" style="max-width:600px;background-color:${C.card};border-radius:24px;">
<tr><td bgcolor="${C.sage}" style="height:8px;line-height:8px;font-size:0;background-color:${C.sage};border-radius:24px 24px 0 0;">&nbsp;</td></tr>
<tr><td class="nl-inner" bgcolor="${C.card}" style="padding:36px 40px 8px;background-color:${C.card};">
<h1 class="nl-title" style="margin:0 0 22px;font-family:${EMAIL_FONT};font-size:26px;line-height:1.25;font-weight:700;color:${C.ink};">${noOrphan(esc(o.title))}</h1>
${o.body}
${o.cta ? button(o.cta.label, o.cta.url) : ""}
${o.footnote ? `<p class="nl-muted" style="margin:0 0 20px;font-family:${EMAIL_FONT};font-size:13px;line-height:1.6;color:${C.muted};">${o.footnote}</p>` : ""}
</td></tr>
<tr><td class="nl-sign" bgcolor="${C.card}" style="padding:22px 40px 30px;background-color:${C.card};border-radius:0 0 24px 24px;">
<div class="nl-rule" style="border-top:1px solid ${C.sage};margin:0 0 20px;line-height:0;font-size:0;">&nbsp;</div>
${signatureHtml({ cremeRing: true })}
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
${
  o.manageNotifications
    ? `<p class="nl-muted" style="margin:16px 0 0;font-family:${EMAIL_FONT};font-size:12px;line-height:1.6;color:${C.muted};">Vous recevez cet e-mail pour votre accompagnement NOVA LIEN. <a href="${SITE_URL}/espace-client/compte#notifications" style="color:${C.sageDark};">Gérer ou couper mes notifications</a></p>`
    : ""
}
</td></tr>
</table>
</body>
</html>`;
}

/** Version texte : lignes séparées par une ligne vide, puis la signature. */
export const emailText = (lines: (string | false | null | undefined)[]) =>
  lines.filter(Boolean).join("\n\n") + `\n\n--\n${SIGNATURE_TEXT}`;
