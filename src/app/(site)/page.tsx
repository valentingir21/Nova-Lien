import type { Metadata } from "next";
import Hero from "@/components/sections/home/Hero";
import Vision from "@/components/sections/home/Vision";
import Emotional from "@/components/sections/home/Emotional";
import Method from "@/components/sections/home/Method";
import ServicesHome from "@/components/sections/home/ServicesHome";
import ContactHome from "@/components/sections/home/ContactHome";
import Testimonials from "@/components/sections/home/Testimonials";

export const metadata: Metadata = {
  title: "Nova Lien, éducatrice canine comportementaliste à Dijon",
  description:
    "Comprendre votre chien, renforcer votre lien. Amandine Pinto, éducatrice canine comportementaliste à Dijon. Méthodes positives, accompagnement personnalisé.",
};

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
