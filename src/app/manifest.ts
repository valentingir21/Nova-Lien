import type { MetadataRoute } from "next";

/** Manifest PWA : l'espace client s'installe comme une application. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NOVA LIEN, mon espace",
    short_name: "NOVA LIEN",
    description: "Votre accompagnement avec Amandine : comptes rendus, exercices, rendez-vous.",
    start_url: "/espace",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbfaf4",
    theme_color: "#8f9e63",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
