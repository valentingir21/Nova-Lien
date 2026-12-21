import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { landingFor } from "@/lib/safe-next";
import { LoginForm } from "./LoginForm";
import s from "./connexion.module.css";

const NOTICES: Record<string, string> = {
  lien: "Ce lien n'est plus valide (il a peut-être déjà servi ou a expiré). Connectez-vous ou demandez un nouveau lien.",
  invitation: "Ce lien a expiré, demandez à Amandine de vous renvoyer une invitation. Si vous avez déjà choisi votre mot de passe, connectez-vous simplement ci-dessous.",
  "mot-de-passe": "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau avec « Mot de passe oublié ».",
  compte: "Votre compte n'est pas encore relié à un dossier. Contactez Amandine.",
  dossier: "Votre dossier est en cours de préparation. Amandine vous préviendra dès qu'il sera prêt.",
};

export default async function ConnexionPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const viewer = await getViewer();
  if (viewer && !sp.erreur) redirect(landingFor(viewer.role, sp.next));
  const notice = sp.erreur ? NOTICES[sp.erreur] : sp["au-revoir"] ? "Vous êtes bien déconnecté(e). À bientôt !" : undefined;
  return (
    <>
      <h1 className={s.title}>Bon retour parmi nous</h1>
      <p className={s.lead}>Connectez-vous pour retrouver vos comptes rendus, vos exercices et vos rendez-vous.</p>
      <LoginForm next={sp.next} notice={notice} />
    </>
  );
}
