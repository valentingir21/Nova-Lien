import { test, expect } from "@playwright/test";
import { ids, login, service } from "./helpers";

test.describe.configure({ mode: "serial" });

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
async function exerciseId(title: string) {
  const { nala } = await ids();
  const { data } = await service.from("duo_exercises").select("id, current_level").eq("dog_id", nala).eq("title", title).single();
  return data!;
}

test("cocher un exercice dans « Mes exercices » (anneau du jour mis à jour)", async ({ page }) => {
  const ex = await exerciseId("Le rappel du quotidien");
  await service.from("exercise_logs").delete().eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2);
  await login(page, "camille@demo.novalien.fr");
  await page.goto("/espace-client/exercices");
  const ring = page.getByRole("img", { name: /moments? sur \d+ aujourd'hui/ });
  const before = await ring.getAttribute("aria-label");
  await page.getByRole("button", { name: "Le rappel du quotidien, 2 sur 2 : cocher" }).click();
  // Tout est fait pour cet exercice : la carte se replie avec une coche, l'anneau avance.
  await expect(page.getByRole("button", { name: "Le rappel du quotidien, 2 sur 2 : cocher" })).toHaveCount(0);
  await expect(ring).not.toHaveAttribute("aria-label", before!);
  await expect.poll(async () => (await service.from("exercise_logs").select("id").eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2)).data?.length, { timeout: 15_000 }).toBe(1);
  await service.from("exercise_logs").delete().eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2);
});

test("mode guidé jusqu'au ressenti", async ({ page }) => {
  const ex = await exerciseId("Marche en laisse détendue");
  await service.from("exercise_logs").delete().eq("exercise_id", ex.id).eq("day", today());
  await login(page, "camille@demo.novalien.fr");
  await page.goto(`/espace-client/exercices/${ex.id}`);
  await page.getByRole("button", { name: "Je m'entraîne" }).click();
  const dialog = page.getByRole("dialog", { name: /Je m'entraîne/ });
  await expect(dialog.getByText("L'objectif")).toBeVisible();
  for (let i = 0; i < 12; i++) {
    const done = dialog.getByRole("button", { name: /J'ai terminé/ });
    if (await done.isVisible()) break;
    await dialog.getByRole("button", { name: /Suivant/ }).click();
  }
  await expect(dialog.getByText(/Étape/).first()).toBeHidden();
  await dialog.getByRole("button", { name: /J'ai terminé/ }).click();
  await expect(dialog.getByText("C'est coché.")).toBeVisible();
  await dialog.getByRole("radio", { name: "Facile" }).click();
  await dialog.getByRole("button", { name: /Enregistrer/ }).click();
  await expect(dialog.getByText("Bravo à vous deux")).toBeVisible();
  await expect
    .poll(async () => (await service.from("exercise_logs").select("feeling, source").eq("exercise_id", ex.id).eq("day", today())).data, { timeout: 15_000 })
    .toEqual([{ feeling: "easy", source: "guided" }]);
  await dialog.getByRole("button", { name: "Terminer" }).click();
  await service.from("exercise_logs").delete().eq("exercise_id", ex.id).eq("day", today());
});

test("signaler un blocage : fiche « Pourquoi ça ne fonctionne pas ? » d'abord, puis message", async ({ page }) => {
  const ex = await exerciseId("Le rappel du quotidien");
  await login(page, "camille@demo.novalien.fr");
  await page.goto(`/espace-client/exercices/${ex.id}#echanges`);
  await page.getByRole("button", { name: /Ça bloque/ }).click();
  const sheet = page.getByRole("dialog", { name: "Ça bloque" });
  await expect(sheet.getByText("Pourquoi ça ne fonctionne pas ?")).toBeVisible();
  await sheet.getByRole("button", { name: "J'ai lu, je décris ce qui se passe" }).click();
  await sheet.getByLabel("Décrivez ce qui se passe").fill("Test e2e : elle ne revient plus quand le voisin est dans son jardin.");
  await sheet.getByRole("button", { name: "Envoyer à Amandine" }).click();
  await expect(page.getByText("Message envoyé à Amandine")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Test e2e : elle ne revient plus")).toBeVisible();
  const { data } = await service.from("exercise_threads").select("id, status").eq("exercise_id", ex.id).eq("kind", "blocked");
  expect(data?.some((t) => t.status === "open")).toBe(true);
  for (const t of data ?? []) if (t.status === "open") await service.from("exercise_threads").delete().eq("id", t.id);
});

test("Amandine valide la demande de niveau, le jalon apparaît chez le client", async ({ browser }) => {
  const ex = await exerciseId("Marche en laisse détendue");
  const { nala } = await ids();
  const adminCtx = await browser.newContext();
  const admin = await adminCtx.newPage();
  await login(admin, "admin-demo@demo.novalien.fr");
  await admin.goto(`/admin/dossiers/${nala}?onglet=exercices`);
  await admin.getByRole("button", { name: /Valider le niveau 2/ }).click();
  await expect(admin.getByText("Niveau validé").first()).toBeVisible();
  const { data: after } = await service.from("duo_exercises").select("current_level").eq("id", ex.id).single();
  expect(after!.current_level).toBe(2);

  const clientCtx = await browser.newContext();
  const client = await clientCtx.newPage();
  await login(client, "camille@demo.novalien.fr");
  await client.goto(`/espace-client/exercices/${ex.id}#historique`);
  await expect(client.getByText("Nouveau niveau : Marche en laisse détendue")).toBeVisible();
  await client.getByRole("tab", { name: "Échanger avec Amandine" }).click();
  await expect(client.getByText("Niveau validé par Amandine")).toBeVisible();
  await client.getByRole("tab", { name: "Comment faire" }).click();
  await expect(client.getByText("Niveau 2 : Quartier animé (en cours)")).toBeVisible();

  // Remise en état
  await service.from("duo_exercises").update({ current_level: 1 }).eq("id", ex.id);
  await service.from("milestones").delete().eq("exercise_id", ex.id).eq("kind", "level");
  const { data: th } = await service.from("exercise_threads").select("id").eq("exercise_id", ex.id).eq("kind", "level_request").single();
  await service.from("exercise_messages").delete().eq("thread_id", th!.id).eq("author_role", "admin");
  await service.from("exercise_threads").update({ status: "open", decision: null, admin_read_at: null, resolved_at: null, client_read_at: null }).eq("id", th!.id);
});

test("Amandine répond à un échange, la réponse est visible dans la fiche", async ({ browser }) => {
  const ex = await exerciseId("Marche en laisse détendue");
  const { nala } = await ids();
  const adminCtx = await browser.newContext();
  const admin = await adminCtx.newPage();
  await login(admin, "admin-demo@demo.novalien.fr");
  await admin.goto(`/admin/dossiers/${nala}?onglet=exercices`);
  const box = admin.getByLabel("Réponse").first();
  await box.fill("Test e2e : oui, le timing est bon, continuez comme ça.");
  await admin.getByRole("button", { name: "Répondre", exact: true }).first().click();
  await expect(admin.getByText("Réponse envoyée")).toBeVisible();
  const clientCtx = await browser.newContext();
  const client = await clientCtx.newPage();
  await login(client, "camille@demo.novalien.fr");
  await client.goto(`/espace-client/exercices/${ex.id}#echanges`);
  await expect(client.getByText("Test e2e : oui, le timing est bon")).toBeVisible();
  await expect(client.getByText("Réponse d'Amandine").first()).toBeVisible();
  // Remise en état
  const { data: msgs } = await service.from("exercise_messages").select("id, thread_id").eq("dog_id", nala).like("body", "Test e2e : oui%");
  for (const m of msgs ?? []) {
    await service.from("exercise_messages").delete().eq("id", m.id);
    await service.from("exercise_threads").update({ status: "open", admin_read_at: null, client_read_at: null }).eq("id", m.thread_id);
  }
});

test("plus aucune case à cocher dans le compte rendu", async ({ page }) => {
  const { reports } = await ids();
  const r2 = reports.find((r) => r.session_number === 2)!;
  await login(page, "camille@demo.novalien.fr");
  await page.goto(`/espace-client/seances/${r2.id}`);
  await expect(page.getByRole("heading", { name: "La prochaine étape" }).first()).toBeVisible();
  await expect(page.locator("article button[aria-pressed]")).toHaveCount(0);
  await page.getByRole("link", { name: "Les faire dans Mes exercices" }).click();
  await expect(page).toHaveURL(/\/espace-client\/exercices$/);
});

test("hors connexion : la coche attend le réseau puis se synchronise", async ({ page, context }) => {
  const ex = await exerciseId("Le rappel du quotidien");
  await service.from("exercise_logs").delete().eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2);
  await login(page, "camille@demo.novalien.fr");
  await page.goto("/espace-client/exercices");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Le rappel du quotidien, 2 sur 2 : cocher" }).click();
  await expect(page.getByText(/En attente de synchronisation \(1\)/)).toBeVisible();
  await page.waitForTimeout(1500);
  expect((await service.from("exercise_logs").select("id").eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2)).data).toHaveLength(0);
  await context.setOffline(false);
  await expect.poll(async () => (await service.from("exercise_logs").select("id").eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2)).data?.length, { timeout: 20_000 }).toBe(1);
  await expect(page.getByText(/En attente de synchronisation/)).toBeHidden({ timeout: 15_000 });
  await service.from("exercise_logs").delete().eq("exercise_id", ex.id).eq("day", today()).eq("slot", 2);
});
