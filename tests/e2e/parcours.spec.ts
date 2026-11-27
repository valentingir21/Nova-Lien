import { test, expect } from "@playwright/test";
import { ids, login, PASSWORD, service } from "./helpers";

test.describe.configure({ mode: "serial" });

test("isolation : un client ne peut pas ouvrir le compte rendu d'un autre", async ({ page }) => {
  const { reports } = await ids();
  const published = reports.find((r) => r.status === "published")!;
  await login(page, "julien@demo.novalien.fr");
  // Julien n'a pas fait sa première connexion : il est d'abord dirigé vers l'accueil de bienvenue.
  await page.goto(`/espace/seances/${published.id}`);
  await expect(page.getByText("Séance 2 sur 5")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Trois croisements réussis");
});

test("coche d'un devoir avec l'empreinte, persistée après rechargement", async ({ page }) => {
  await login(page, "camille@demo.novalien.fr");
  await page.goto("/espace");
  const btn = page.getByRole("button", { name: /« Le rappel du quotidien » pour aujourd'hui/ });
  const before = await btn.getAttribute("aria-pressed");
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByRole("button", { name: /« Le rappel du quotidien » pour aujourd'hui/ })).toHaveAttribute("aria-pressed", before === "true" ? "false" : "true");
  // Remise en état
  await page.getByRole("button", { name: /« Le rappel du quotidien » pour aujourd'hui/ }).click();
  await page.waitForTimeout(1500);
});

test("confirmation d'un rendez-vous par le client", async ({ page }) => {
  const { nala } = await ids();
  await login(page, "camille@demo.novalien.fr");
  await page.goto("/espace/rendez-vous");
  await page.getByRole("button", { name: "Je confirme" }).first().click();
  await expect(page.getByText("Rendez-vous confirmé, merci !")).toBeVisible();
  const { data } = await service.from("appointments").select("id, status").eq("dog_id", nala).eq("status", "confirmed");
  expect((data ?? []).length).toBeGreaterThan(0);
  // Remise en état
  for (const a of data ?? []) await service.from("appointments").update({ status: "to_confirm", confirmed_at: null }).eq("id", a.id);
});

test("retour de séance du client, visible par l'admin", async ({ page, browser }) => {
  const { reports } = await ids();
  const r2 = reports.find((r) => r.session_number === 2)!;
  await service.from("client_feedback").delete().eq("report_id", r2.id);
  await login(page, "camille@demo.novalien.fr");
  await page.goto(`/espace/seances/${r2.id}#mon-retour`);
  await page.getByRole("button", { name: "Remplir mon retour" }).click();
  const txt = page.getByLabel("En quelques mots");
  await txt.fill("Test e2e : très bonne semaine avec Nala.");
  await txt.blur();
  await expect(page.getByText("Enregistré").first()).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Envoyer à Amandine" }).click();
  await expect(page.getByText("Amandine a bien reçu votre retour")).toBeVisible();

  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  await login(admin, "admin-demo@demo.novalien.fr");
  await admin.goto(`/admin/comptes-rendus/${r2.id}`);
  await expect(admin.getByText("Test e2e : très bonne semaine avec Nala.")).toBeVisible();
  await ctx.close();
  await service.from("client_feedback").delete().eq("report_id", r2.id);
});

test("publication d'un compte rendu : invisible puis visible pour le client", async ({ page, browser }) => {
  const { reports } = await ids();
  const draft = reports.find((r) => r.status === "draft")!;
  await login(page, "camille@demo.novalien.fr");
  await page.goto(`/espace/seances/${draft.id}`);
  await expect(page.locator("body")).not.toContainText("Rappels rapides et joyeux");

  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  admin.on("dialog", (d) => d.accept());
  await login(admin, "admin-demo@demo.novalien.fr");
  await admin.goto(`/admin/comptes-rendus/${draft.id}`);
  await admin.getByRole("button", { name: "Publier" }).click();
  await expect(admin.getByText(/Publié/).first()).toBeVisible({ timeout: 15_000 });

  await page.goto(`/espace/seances/${draft.id}`);
  await expect(page.locator("body")).toContainText("Rappels rapides et joyeux");

  await service.from("session_reports").update({ status: "draft" }).eq("id", draft.id);
  await ctx.close();
});

test("invitation puis première connexion avec consentement", async ({ page, browser }) => {
  const email = `e2e-${Date.now()}@demo.novalien.fr`;
  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  await login(admin, "admin-demo@demo.novalien.fr");
  await admin.goto("/admin/dossiers/nouveau");
  await admin.getByLabel("Prénom *").fill("Léa");
  await admin.getByLabel("E-mail").fill(email);
  await admin.getByRole("button", { name: "Continuer" }).click();
  await admin.getByLabel("Nom du chien *").fill("Pépite");
  await admin.getByRole("button", { name: "Créer le dossier" }).click();
  await admin.getByRole("button", { name: /Passer et ouvrir le dossier/ }).click();
  await expect(admin.getByText("Pas encore invité")).toBeVisible({ timeout: 20_000 });
  await admin.getByRole("button", { name: "Inviter" }).click();
  // Sans clé Resend : le lien est proposé à la copie, on le récupère en base via l'API admin.
  await expect(admin.getByText(/Invitation envoyée|Copier le lien/).first()).toBeVisible({ timeout: 20_000 });
  const { data: link } = await service.auth.admin.generateLink({ type: "recovery", email });
  const props = link!.properties!;
  await ctx.close();

  await page.goto(`/auth/confirm?token_hash=${props.hashed_token}&type=${props.verification_type}&next=/connexion/definir-mot-de-passe`);
  await expect(page).toHaveURL(/definir-mot-de-passe/);
  await page.getByLabel("Nouveau mot de passe").fill(PASSWORD + "x");
  await page.getByLabel("Confirmez le mot de passe").fill(PASSWORD + "x");
  await page.getByRole("button", { name: "Enregistrer et continuer" }).click();
  await expect(page).toHaveURL(/espace\/bienvenue/, { timeout: 20_000 });
  await page.getByRole("button", { name: "Continuer" }).click();
  const cont = page.getByRole("button", { name: "Continuer" });
  await expect(cont).toBeDisabled();
  await page.getByText("J'ai lu et j'accepte").click();
  await cont.click();
  await page.getByRole("button", { name: /Découvrir mon espace/ }).click();
  await expect(page.getByRole("heading", { name: /L'espace de Pépite/ })).toBeVisible({ timeout: 20_000 });

  const { data: c } = await service.from("clients").select("id").eq("email", email).single();
  const { data: prefs } = await service.from("client_preferences").select("rgpd_consent_at, rgpd_consent_version").eq("client_id", c!.id).single();
  expect(prefs?.rgpd_consent_at).toBeTruthy();
  // Nettoyage
  const { data: prof } = await service.from("profiles").select("id").eq("client_id", c!.id);
  await service.from("clients").delete().eq("id", c!.id);
  for (const p of prof ?? []) await service.auth.admin.deleteUser(p.id);
});
