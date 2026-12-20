import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Hero from "@/components/sections/home/Hero";
import Vision from "@/components/sections/home/Vision";
import Emotional from "@/components/sections/home/Emotional";
import Method from "@/components/sections/home/Method";
import ServicesHome from "@/components/sections/home/ServicesHome";
import ContactHome from "@/components/sections/home/ContactHome";
import Testimonials from "@/components/sections/home/Testimonials";

export const metadata: Metadata = pageMeta({
  title: "Éducatrice canine comportementaliste à Dijon | Nova Lien",
  absoluteTitle: true,
  description:
    "Amandine Pinto, éducatrice canine comportementaliste à Dijon et jusqu'à 30 km en Côte-d'Or. Éducation du chiot, rééducation comportementale, méthodes positives. Bilan à domicile.",
  path: "/",
});

// Les avis publiés sont relus au plus toutes les heures (et immédiatement à la publication).
export const revalidate = 3600;

export default function HomePage() {
  return (
    <>
      <Hero />
      <Vision />
      <Emotional />
      <Method />
      <ServicesHome />
      <Testimonials />
      <ContactHome />
    </>
  );
}
