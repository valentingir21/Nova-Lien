import { PageHeader } from "@/components/private/ui";
import { Wizard } from "./Wizard";

export const metadata = { title: "Nouveau dossier" };

export default function NouveauDossierPage() {
  return (
    <>
      <PageHeader
        eyebrow="Dossiers"
        title="Nouveau dossier"
        lead="Le client n'aura accès à son espace qu'après votre invitation : prenez le temps de compléter la fiche."
      />
      <Wizard />
    </>
  );
}
