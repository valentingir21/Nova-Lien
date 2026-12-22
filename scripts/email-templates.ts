/**
 * Génère, à partir de la base commune (src/lib/email/layout.ts) :
 *  - les modèles d'e-mails Supabase Auth (supabase/templates/*.html) ;
 *  - la page de signature Gmail d'Amandine (docs/signature/signature-gmail.html).
 *
 *   npx tsx scripts/email-templates.ts
 *
 * Les modèles Supabase ne sont envoyés au projet qu'avec `supabase config push`,
 * après un essai à blanc (`config diff`, puis `config push` sans --yes).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { emailLayout, para, signatureHtml } from "../src/lib/email/layout";

// RedirectTo (déjà muni de « ?next=… ») mène à /connexion/continuer pour l'invitation et le mot de passe
// oublié (jeton consommé au clic sur « Continuer »), à /auth/confirm pour le lien de connexion.
const link = (type: string) => `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=${type}`;

const templates: Record<string, { title: string; preheader: string; body: string[]; cta: string; type: string; footnote: string; url?: string }> = {
  invite: {
    title: "Votre espace NOVA LIEN est prêt",
    preheader: "Choisissez votre mot de passe pour accéder à votre espace.",
    body: [
      "Bonjour,",
      "J'ai préparé votre espace privé&nbsp;: vous y retrouverez après chaque séance le compte rendu, vos exercices à cocher au fil des jours et vos rendez-vous. Il vous suffit de choisir votre mot de passe.",
      "Ensuite, votre espace vous attend à tout moment à l'adresse <strong style=\"white-space:nowrap;\">novalien.fr/espace-client</strong>.",
    ],
    cta: "Créer mon mot de passe",
    type: "invite",
    footnote: "Ce lien est personnel et valable 24 heures. Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message.",
  },
  recovery: {
    title: "Choisir un nouveau mot de passe",
    preheader: "Le lien pour choisir un nouveau mot de passe, valable 24 heures.",
    body: ["Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le bouton ci-dessous pour en choisir un nouveau."],
    cta: "Choisir mon mot de passe",
    type: "recovery",
    footnote: "Ce lien est valable 24 heures. Si vous n'avez rien demandé, ignorez ce message&nbsp;: votre mot de passe actuel reste inchangé.",
  },
  magic_link: {
    title: "Votre lien de connexion",
    preheader: "Votre lien de connexion sécurisé, valable 24 heures.",
    body: ["Voici votre lien de connexion sécurisé à votre espace NOVA LIEN, sans mot de passe."],
    cta: "Me connecter",
    type: "email",
    footnote: "Ce lien est valable 24 heures et ne peut servir qu'une fois.",
  },
  // Changement d'adresse : aucune adresse de retour n'est fournie par le site, le lien part donc de l'adresse du site.
  email_change: {
    title: "Confirmez votre nouvelle adresse e-mail",
    preheader: "Confirmez le changement d'adresse de votre espace NOVA LIEN.",
    body: ["Vous avez demandé à changer l'adresse e&#8209;mail de votre espace NOVA LIEN pour <strong>{{ .NewEmail }}</strong>. Cliquez sur le bouton ci-dessous pour confirmer ce changement."],
    cta: "Confirmer ma nouvelle adresse",
    type: "email_change",
    url: "{{ .SiteURL }}/auth/confirm?next=/espace-client/compte&token_hash={{ .TokenHash }}&type=email_change",
    footnote: "Ce lien est valable 24 heures. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message&nbsp;: votre adresse reste inchangée.",
  },
  confirmation: {
    title: "Confirmez votre adresse e-mail",
    preheader: "Confirmez votre adresse pour activer votre espace NOVA LIEN.",
    body: ["Merci de confirmer votre adresse pour activer votre espace NOVA LIEN."],
    cta: "Confirmer mon adresse",
    type: "email",
    footnote: "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.",
  },
};

for (const [name, t] of Object.entries(templates)) {
  const html = emailLayout({ preheader: t.preheader, title: t.title, body: t.body.map((p) => para(p)).join("\n"), cta: { label: t.cta, url: t.url ?? link(t.type) }, footnote: t.footnote });
  writeFileSync(`supabase/templates/${name}.html`, html);
  console.log(`supabase/templates/${name}.html`, html.length, "caractères");
}

// ---------------------------------------------------------------- Signature Gmail
const signature = signatureHtml({ logoSize: 64, withRule: true });
if (signature.length > 10_000) throw new Error("Signature trop longue pour Gmail");
mkdirSync("docs/signature", { recursive: true });
writeFileSync(
  "docs/signature/signature-gmail.html",
  `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Signature Gmail Nova Lien</title>
<style>
  body { margin:0; background:#f1ecdc; font-family:'Helvetica Neue',Helvetica,Arial,sans-serif; color:#1c2018; }
  main { max-width:640px; margin:48px auto; padding:0 20px; }
  h1 { font-size:22px; margin:0 0 8px; }
  p { color:#4a4f3f; line-height:1.6; margin:0 0 16px; }
  .card { background:#ffffff; border:1px solid #e8e4d4; border-radius:18px; padding:28px; margin:24px 0; }
  button { background:#8f9e63; color:#fbfaf4; border:0; border-radius:999px; font-size:16px; font-weight:700; padding:14px 28px; cursor:pointer; }
  button:focus-visible { outline:3px solid #6b7a44; outline-offset:3px; }
  #etat { margin-top:12px; font-size:14px; color:#6b7a44; min-height:20px; }
</style>
</head>
<body>
<main>
  <h1>Signature e-mail Nova Lien</h1>
  <p>Cliquez sur « Copier la signature », puis collez-la dans Gmail (Paramètres, Voir tous les paramètres, Général, Signature). Le guide pas à pas est dans INSTALLATION.md.</p>
  <div class="card"><div id="signature">${signature}</div></div>
  <button type="button" id="copier">Copier la signature</button>
  <div id="etat" role="status" aria-live="polite"></div>
</main>
<script>
  document.getElementById("copier").addEventListener("click", async function () {
    var el = document.getElementById("signature");
    var etat = document.getElementById("etat");
    var ok = false;
    // 1. Sélection de la signature affichée : Gmail garde la mise en forme, le logo et le lien.
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      ok = document.execCommand("copy");
      sel.removeAllRanges();
    } catch (e) { ok = false; }
    // 2. Repli : presse-papiers moderne, en HTML et en texte.
    if (!ok && navigator.clipboard && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([el.innerHTML], { type: "text/html" }),
          "text/plain": new Blob([el.innerText], { type: "text/plain" })
        })]);
        ok = true;
      } catch (e) { ok = false; }
    }
    etat.textContent = ok ? "Signature copiée. Collez-la dans Gmail." : "La copie automatique n'a pas fonctionné : sélectionnez la signature à la souris, puis Cmd + C (ou Ctrl + C).";
  });
</script>
</body>
</html>
`,
);
console.log("docs/signature/signature-gmail.html, signature :", signature.length, "caractères");
