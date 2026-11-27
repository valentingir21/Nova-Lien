/**
 * Constantes du site, centralisées pour pouvoir changer le domaine ou
 * l'expéditeur en une seule ligne.
 */

/** URL publique de production (sans slash final). */
export const SITE_URL = "https://novalien.fr";

/** Nom de domaine affiché. */
export const SITE_DOMAIN = "novalien.fr";

/** Adresse d'expédition de tous les e-mails (domaine à vérifier dans Resend). */
export const EMAIL_FROM_ADDRESS = "contact@novalien.fr";

/** Expéditeur générique. */
export const EMAIL_FROM = `Nova Lien <${EMAIL_FROM_ADDRESS}>`;

/** Expéditeur « personnel » d'Amandine (accusés de réception, comptes rendus). */
export const EMAIL_FROM_AMANDINE = `Amandine · Nova Lien <${EMAIL_FROM_ADDRESS}>`;

/** Boîte de réception d'Amandine (demandes de contact, notifications admin). */
export const AMANDINE_INBOX = "amandine.novalien@gmail.com";

/** Téléphone affiché dans les e-mails. */
export const PHONE_DISPLAY = "06 13 31 21 47";
