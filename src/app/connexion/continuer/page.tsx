import { redirect } from "next/navigation";
import { isOtpType, linkErrorReason } from "@/lib/email-link";
import { confirmEmailLink } from "../actions";
import { SimpleForm } from "../SimpleForm";
import s from "../connexion.module.css";

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * Arrivée des liens d'invitation et de mot de passe oublié. Rien n'est vérifié
 * à l'ouverture : le lien n'est consommé qu'au clic sur « Continuer ».
 */
export default async function ContinuePage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const tokenHash = one(q.token_hash);
  const type = one(q.type);
  const invitation = one(q.invitation) === "1";
  if (!tokenHash || !isOtpType(type)) redirect(`/connexion?erreur=${linkErrorReason(type, invitation)}`);

  const kind = invitation || type === "invite" ? "invitation" : type === "recovery" ? "recovery" : "login";
  const text = {
    invitation: {
      title: "Bienvenue dans votre espace",
      lead: "Cliquez sur « Continuer » pour choisir votre mot de passe et ouvrir votre espace NOVA LIEN.",
    },
    recovery: { title: "Nouveau mot de passe", lead: "Cliquez sur « Continuer » pour choisir votre nouveau mot de passe." },
    login: { title: "Connexion à votre espace", lead: "Cliquez sur « Continuer » pour ouvrir votre espace NOVA LIEN." },
  }[kind];

  const action = confirmEmailLink.bind(null, { tokenHash, type, next: one(q.next), invitation });
  return (
    <>
      <h1 className={s.title}>{text.title}</h1>
      <p className={s.lead}>{text.lead}</p>
      <SimpleForm action={action} fields={[]} submit="Continuer" />
    </>
  );
}
