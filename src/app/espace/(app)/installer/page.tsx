import { PageHeader } from "@/components/private/ui";
import { InstallGuide } from "@/components/private/espace/InstallGuide";

export const metadata = { title: "Installer l'application" };

export default function InstallerPage() {
  return (
    <>
      <PageHeader eyebrow="Sur votre téléphone" title="Installer l'application" lead="Votre espace à portée de pouce, comme une vraie application." />
      <InstallGuide />
    </>
  );
}
