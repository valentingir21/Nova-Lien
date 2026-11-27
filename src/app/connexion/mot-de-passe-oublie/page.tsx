import Link from "next/link";
import { sendReset } from "../actions";
import { SimpleForm } from "../SimpleForm";
import s from "../connexion.module.css";

export default function ForgotPage() {
  return (
    <>
      <h1 className={s.title}>Mot de passe oublié</h1>
      <p className={s.lead}>Indiquez votre adresse e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
      <SimpleForm action={sendReset} submit="Recevoir le lien" fields={[{ name: "email", label: "Adresse e-mail", type: "email", autoComplete: "email" }]} />
      <div className={s.links}>
        <Link href="/connexion">Retour à la connexion</Link>
      </div>
    </>
  );
}
