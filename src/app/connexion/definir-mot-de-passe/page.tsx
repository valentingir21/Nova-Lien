import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setPassword } from "../actions";
import { SimpleForm } from "../SimpleForm";
import s from "../connexion.module.css";

export default async function SetPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/connexion?erreur=lien");
  return (
    <>
      <h1 className={s.title}>Choisissez votre mot de passe</h1>
      <p className={s.lead}>Il vous permettra de retrouver votre espace à tout moment, sur téléphone comme sur ordinateur.</p>
      <SimpleForm
        action={setPassword}
        submit="Enregistrer et continuer"
        fields={[
          { name: "password", label: "Nouveau mot de passe", type: "password", autoComplete: "new-password", hint: "10 caractères minimum, avec au moins une lettre et un chiffre." },
          { name: "confirm", label: "Confirmez le mot de passe", type: "password", autoComplete: "new-password" },
        ]}
      />
    </>
  );
}
