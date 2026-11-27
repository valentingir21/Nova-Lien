/**
 * Crée (ou promeut) un compte administratrice.
 *   npm run admin:create -- amandine@exemple.fr
 * Si le compte n'existe pas, une invitation est envoyée par Supabase Auth
 * (lien vers /connexion/definir-mot-de-passe). Pensez aussi à ajouter l'e-mail
 * dans la variable ADMIN_EMAILS.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

const email = (process.argv[2] ?? "").trim().toLowerCase();
const name = process.argv[3] ?? "Amandine";
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage : npm run admin:create -- email@exemple.fr [\"Nom affiché\"]");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SECRET_KEY!;
const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const db = createClient<Database>(url, key, { auth: { persistSession: false } });

async function findUser(e: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === e);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
}

(async () => {
  let user = await findUser(email);
  if (!user) {
    const { data, error } = await db.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${appUrl}/auth/confirm?next=/connexion/definir-mot-de-passe`,
      data: { display_name: name },
    });
    if (error) throw error;
    user = data.user;
    console.log(`Invitation envoyée à ${email}.`);
  }
  const { error } = await db.from("profiles").upsert({ id: user.id, role: "admin", display_name: name }, { onConflict: "id" });
  if (error) throw error;
  console.log(`${email} est administratrice.`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
