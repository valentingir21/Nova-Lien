/**
 * Constantes du site, centralisées pour pouvoir changer le domaine ou
 * l'expéditeur en une seule ligne.
 */

/** URL publique de production (sans slash final). */
export const SITE_URL = "https://novalien.fr";

/** Nom de domaine affiché. */
export const SITE_DOMAIN = "novalien.fr";

/** Adresse d'expédition de tous les e-mails (domaine à vérifier dans Resend). Ne reçoit pas : jamais affichée. */
export const EMAIL_FROM_ADDRESS = "contact@novalien.fr";

/** Expéditeur de tous les e-mails. */
export const EMAIL_FROM = `Nova Lien <${EMAIL_FROM_ADDRESS}>`;

/**
 * Adresse de contact d'Amandine : réception des demandes, « Répondre à » des
 * e-mails, et seule adresse affichée sur le site. Variable NEXT_PUBLIC_CONTACT_EMAIL
 * (Vercel), avec repli sur la boîte actuelle.
 */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "amandine.novalien@gmail.com";

/** Téléphone affiché dans les e-mails. */
export const PHONE_DISPLAY = "06 13 31 21 47";
