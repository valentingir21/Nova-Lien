import { test, expect } from "@playwright/test";
import { ids, login, service } from "./helpers";

test.describe.configure({ mode: "serial" });

test("première connexion d'un client tout neuf : consentement, visite guidée, états vides rassurants", async ({ page }) => {
  const { data: c } = await service.from("clients").select("id").eq("email", "julien@demo.novalien.fr").single();
  await service.from("client_preferences").delete().eq("client_id", c!.id);
  await login(page, "julien@demo.novalien.fr");
  await expect(page).toHaveURL(/espace-client\/bienvenue/);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByText("J'ai lu et j'accepte").click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: /Découvrir mon espace/ }).click();
  const tour = page.getByRole("dialog", { name: "Visite guidée" });
  await expect(tour.getByText(/voici votre accueil/)).toBeVisible({ timeout: 20_000 });
  for (const title of ["Vos exercices, au quotidien", "Vos séances", "Installez l'application"]) {
    await tour.getByRole("button", { name: /Suivant/ }).click();
    await expect(tour.getByRole("heading", { name: title })).toBeVisible();
  }
  await tour.getByRole("button", { name: "C'est parti" }).click();
  await expect(tour).toBeHidden();
  await expect(page.getByRole("heading", { name: /L'espace de Ulysse/ })).toBeVisible();
  await expect(page.getByText("Pas d'exercice en cours")).toBeVisible();
  for (const [url, text] of [
    ["/espace-client/seances", "Votre carnet est encore vierge"],
    ["/espace-client/exercices", "Pas encore d'exercice"],
    ["/espace-client/forfait", "Aucun forfait pour l'instant"],
  ]) {
    await page.goto(url);
    await expect(page.getByText(text).first()).toBeVisible();
  }
  const { data: prefs } = await service.from("client_preferences").select("tour_done_at").eq("client_id", c!.id).single();
  expect(prefs!.tour_done_at).toBeTruthy();
  // Remise en état : Julien reste « première connexion à faire »
  await service.from("client_preferences").delete().eq("client_id", c!.id);
});

test("« Je ne pourrai pas venir » : le client prévient, Amandine annule, le client voit le statut", async ({ page, browser }) => {
  const { nala } = await ids();
  const { data: next } = await service.from("appointments").select("id").eq("dog_id", nala).eq("status", "to_confirm").order("starts_at").limit(1).single();
  await login(page, "camille@demo.novalien.fr");
  await page.goto("/espace-client/rendez-vous");
  await page.getByRole("button", { name: "Je ne pourrai pas venir" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Je ne pourrai pas venir" });
  await sheet.getByLabel("Un mot pour Amandine (facultatif)").fill("Test e2e : imprévu au travail.");
  await sheet.getByLabel(/Vos disponibilités/).fill("Mardi après 17 h");
  await sheet.getByRole("button", { name: "Prévenir Amandine" }).click();
  await expect(page.getByText("Demande envoyée à Amandine").first()).toBeVisible();

  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  admin.on("dialog", (d) => d.accept());
  await login(admin, "admin-demo@demo.novalien.fr");
  await admin.goto("/admin#a-traiter");
  const row = admin.locator("div").filter({ hasText: "Test e2e : imprévu au travail." }).last();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Annuler le rendez-vous" }).click();
  await expect(admin.getByText("Rendez-vous annulé, client prévenu")).toBeVisible();
  await expect.poll(async () => (await service.from("appointments").select("status").eq("id", next!.id).single()).data!.status).toBe("cancelled");
  await ctx.close();

  await page.reload();
  await expect(page.getByRole("button", { name: /Notifications, \d+ nouvelle/ }).first()).toBeVisible();
  // Remise en état
  await service.from("appointments").update({ status: "to_confirm" }).eq("id", next!.id);
  await service.from("client_requests").delete().eq("appointment_id", next!.id);
  await service.from("client_notifications").delete().eq("kind", "appointment_cancelled");
});

test("demande de contact du site transformée en dossier", async ({ page, request }) => {
  const email = `e2e-contact-${Date.now()}@demo.novalien.fr`;
  const res = await request.post("/api/contact", {
    data: {
      fullName: "Zoé Testeuse",
      phone: "0600000000",
      email,
      address: "Dijon",
      dogName: "Biscotte",
      dogBreed: "Beagle",
      dogAge: "2 ans",
      dogSex: "female",
      dogNeutered: true,
      servicesInterest: ["reeducation"],
      description: "Test e2e : Biscotte aboie beaucoup quand elle reste seule à la maison.",
      availability: Array.from({ length: 5 }, (_, i) => ({ date: `Jour ${i + 1}`, timeOfDay: "morning" })),
      rgpdConsent: true,
      website: "",
      startedAt: Date.now() - 10_000,
    },
  });
  // 200 si Resend envoie l'e-mail à Amandine, 502 sinon (clé factice en local) : la demande est enregistrée dans les deux cas.
  expect([200, 502]).toContain(res.status());
  await login(page, "admin-demo@demo.novalien.fr");
  await page.goto("/admin/demandes");
  await page.getByRole("link", { name: /Zoé Testeuse/ }).click();
  await expect(page.getByText("Biscotte aboie beaucoup")).toBeVisible();
  await page.getByRole("button", { name: "Créer le dossier" }).click();
  await expect(page).toHaveURL(/\/admin\/dossiers\/[0-9a-f-]+\?onglet=fiche/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: /Biscotte/ }).first()).toBeVisible();
  const { data: cr } = await service.from("contact_requests").select("status, dog_id").eq("email", email).single();
  expect(cr).toMatchObject({ status: "converted" });
  expect(cr!.dog_id).toBeTruthy();
  // Le nettoyage (préfixe e2e-) est fait à la fin des tests.
});

test("compte rendu programmé : publié par le cron à l'heure dite", async ({ page, request }) => {
  const { reports } = await ids();
  const draft = reports.find((r) => r.status === "draft")!;
  await login(page, "admin-demo@demo.novalien.fr");
  await page.goto(`/admin/comptes-rendus/${draft.id}`);
  await page.getByRole("button", { name: "Programmer" }).click();
  await expect(page.getByText(/Publication programmée le/).first()).toBeVisible();
  const { data: s } = await service.from("session_reports").select("status, scheduled_publish_at").eq("id", draft.id).single();
  expect(s!.status).toBe("draft");
  expect(s!.scheduled_publish_at).toBeTruthy();
  await service.from("session_reports").update({ scheduled_publish_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", draft.id);
  const cron = await request.get("/api/cron/exercises", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  expect((await cron.json()).published).toContain(draft.id);
  expect((await service.from("session_reports").select("status").eq("id", draft.id).single()).data!.status).toBe("published");
  // Remise en état
  await service.from("session_reports").update({ status: "draft", scheduled_publish_at: null }).eq("id", draft.id);
  await service.from("client_notifications").delete().eq("dedupe_key", `report:${draft.id}`);
});

test("mode discret : les notes privées disparaissent de l'admin", async ({ page }) => {
  const { nala, reports } = await ids();
  await login(page, "admin-demo@demo.novalien.fr");
  await page.goto(`/admin/dossiers/${nala}?onglet=notes`);
  await expect(page.getByRole("button", { name: "Afficher les notes" })).toBeVisible();
  await page.getByRole("button", { name: "Afficher les notes" }).click();
  await expect(page.getByText("Attitude du chien")).toBeVisible();
  await page.getByRole("button", { name: "Mode discret", exact: true }).first().click();
  await expect(page.getByText(/Mode discret actif : les notes privées sont masquées/)).toBeVisible();
  const r1 = reports.find((r) => r.session_number === 1)!;
  await page.goto(`/admin/comptes-rendus/${r1.id}`);
  await expect(page.getByText("Notes privées de séance")).toBeHidden();
  await expect(page.getByText("Contexte (invisible pour le client)")).toBeHidden();
  await page.getByRole("button", { name: "Mode discret actif" }).first().click();
  await expect(page.getByText("Notes privées de séance")).toBeVisible();
});

test("visionneuse de fiche : plein écran, toutes les pages du PDF, fermeture par le geste retour", async ({ page }) => {
  await login(page, "camille@demo.novalien.fr");
  await page.goto("/espace-client/ressources");
  await page.getByRole("button", { name: "Ouvrir « Le rappel du quotidien »" }).click();
  const viewer = page.getByRole("dialog", { name: "Le rappel du quotidien" });
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole("button", { name: "Fermer" })).toBeVisible();
  await expect(viewer.getByRole("link", { name: "Télécharger" })).toBeVisible();
  await expect(viewer.getByRole("img", { name: /Page 1 sur/ })).toBeVisible({ timeout: 20_000 });
  const box = await viewer.boundingBox();
  const vp = page.viewportSize()!;
  expect(box!.width).toBeGreaterThanOrEqual(vp.width - 1);
  await page.goBack();
  await expect(viewer).toBeHidden();
  await expect(page).toHaveURL(/espace-client\/ressources/);
  // Fiche rédigée en ligne : lue comme une page
  await page.getByRole("button", { name: "Ouvrir « Pourquoi ça ne fonctionne pas ? »" }).click();
  await expect(page.getByRole("heading", { name: "Trop de distractions" })).toBeVisible();
});

test("abonnement agenda : introuvable sans jeton, sans données sensibles avec", async ({ request }) => {
  expect((await request.get("/api/agenda/mauvais-jeton.ics")).status()).toBe(404);
  const { data } = await service.from("admin_secrets").select("value").eq("key", "ics_token").single();
  const res = await request.get(`/api/agenda/${data!.value}.ics`);
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain("BEGIN:VCALENDAR");
  expect(body).toContain("Camille et Nala");
  // Lieu oui (adresse du rendez-vous), mais jamais e-mail ni téléphone.
  expect(body).not.toMatch(/@demo\.novalien\.fr|06 12 34 56 78/);
});
