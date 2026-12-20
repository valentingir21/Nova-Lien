import type { Metadata } from "next";
import { Quicksand, Manrope, Lora } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { OG_IMAGE } from "@/lib/seo";

const quicksand = Quicksand({
  subsets: ["latin"],
  variable: "--font-quicksand",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  // Citations en italique, jamais en haut de page : pas de préchargement (LCP mobile plus rapide).
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Éducatrice canine comportementaliste à Dijon | Nova Lien",
    template: "%s | Nova Lien",
  },
  description:
    "Amandine Pinto, éducatrice canine comportementaliste à Dijon et jusqu'à 30 km en Côte-d'Or. Méthodes positives, accompagnement personnalisé.",
  applicationName: "Nova Lien",
  authors: [{ name: "Amandine Pinto" }],
  openGraph: { type: "website", locale: "fr_FR", siteName: "Nova Lien", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${quicksand.variable} ${manrope.variable} ${lora.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
