import { ALL_TOWNS } from "@/lib/zone";
import type { Metadata } from "next";
import { CONTACT_EMAIL, PHONE_DISPLAY, SITE_URL } from "@/lib/site";

/** Image de partage (Open Graph / Twitter), 1200 × 630. */
export const OG_IMAGE = { url: "/og-nova-lien.jpg", width: 1200, height: 630, alt: "Nova Lien, Amandine Pinto, éducatrice canine comportementaliste à Dijon" };

/** Métadonnées d'une page publique : titre, description, URL canonique sur novalien.fr, partage. */
export function pageMeta({ title, description, path, absoluteTitle }: { title: string; description: string; path: string; absoluteTitle?: boolean }): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "fr_FR", siteName: "Nova Lien", url: path, title, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

/** Bloc JSON-LD (données structurées). Seules des informations affichées sur le site y figurent. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const PHONE_INTL = `+33${PHONE_DISPLAY.replace(/\s/g, "").slice(1)}`;
export const INSTAGRAM_URL = "https://www.instagram.com/nova.lien_/";
export const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61574337772678";
/** Fiche Google (Maps) d'Amandine, lien pour laisser un avis, et profil Zouaf. */
export const GOOGLE_MAPS_URL = "https://maps.google.com/?cid=14260784862944000415";
export const GOOGLE_REVIEW_URL = "https://g.page/r/CZ95C6ZGfOjFEBM/review";
export const ZOUAF_URL = "https://zouaf.com/profil-professionnel/nova-lien-educatrice-et-comportementaliste-canin";

export const PERSON = {
  "@type": "Person",
  "@id": `${SITE_URL}/a-propos#amandine`,
  name: "Amandine Pinto",
  jobTitle: "Éducatrice canine comportementaliste",
  worksFor: { "@id": `${SITE_URL}/#nova-lien` },
  url: `${SITE_URL}/a-propos`,
};

/** Entreprise locale : zone desservie Dijon + 30 km, sans adresse de rue (le terrain d'Ahuy est celui de Valérie). */
export const BUSINESS = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE_URL}/#nova-lien`,
  name: "Nova Lien",
  description: "Éducation et comportement canin à Dijon et dans un rayon de 30 km : bilan comportemental, éducation chiot, conseils pré-adoption, rééducation comportementale, renforcement du lien humain-chien. Méthodes positives.",
  url: SITE_URL,
  logo: `${SITE_URL}/icons/icon-512.png`,
  image: `${SITE_URL}${OG_IMAGE.url}`,
  telephone: PHONE_INTL,
  email: CONTACT_EMAIL,
  founder: PERSON,
  address: { "@type": "PostalAddress", addressLocality: "Dijon", postalCode: "21000", addressRegion: "Côte-d'Or", addressCountry: "FR" },
  areaServed: [
    // Toutes les communes affichées sur le site (carte et listes), dont Saint-Julien (21490).
    ...ALL_TOWNS.map((name) => ({ "@type": "City", name, containedInPlace: { "@type": "AdministrativeArea", name: "Côte-d'Or" } })),
    { "@type": "GeoCircle", geoMidpoint: { "@type": "GeoCoordinates", latitude: 47.322, longitude: 5.0415 }, geoRadius: 30000 },
  ],
  hasMap: GOOGLE_MAPS_URL,
  sameAs: [GOOGLE_MAPS_URL, INSTAGRAM_URL, FACEBOOK_URL, ZOUAF_URL],
};

export function breadcrumb(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Accueil", path: "/" }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path === "/" ? "/" : it.path}`,
    })),
  };
}
