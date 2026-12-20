/**
 * En-tête mobile, FAQ ouverte et formulaire de contact (réponse simulée : aucun envoi, aucune écriture en base).
 */
import { test, expect, type Page } from "@playwright/test";

const PHONES = [320, 375, 390, 430, 768, 1024];

const rect = (page: Page, sel: string) =>
  page.locator(sel).first().evaluate((e) => {
    const b = e.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  });

for (const width of PHONES) {
  test.describe(`${width} px`, () => {
    test.use({ viewport: { width, height: 760 } });

    test("menu : logo et nom immobiles, baseline sur une ligne", async ({ page }) => {
      await page.goto("/services", { waitUntil: "networkidle" });
      await page.evaluate(() => window.scrollTo(0, 900));
      const before = { logo: await rect(page, ".sitenav-logo"), name: await rect(page, ".sitenav-name"), tag: await rect(page, ".sitenav-tagline"), btn: await rect(page, ".sitenav-hamburger") };
      // Baseline visible, sur une seule ligne, sans toucher le bouton du menu.
      const tagLines = await page.locator(".sitenav-tagline").evaluate((e) => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || "14"));
      expect(before.tag.w).toBeGreaterThan(0);
      expect(tagLines).toBeLessThan(1.6);
      // Texte entier, ni coupé ni masqué.
      const clipped = await page.locator(".sitenav-tagline").evaluate((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        const t = r.getBoundingClientRect();
        let a: HTMLElement | null = e.parentElement;
        let right = Infinity;
        while (a && a.tagName !== "NAV") {
          if (getComputedStyle(a).overflow !== "visible") right = Math.min(right, a.getBoundingClientRect().right);
          a = a.parentElement;
        }
        return e.scrollWidth > e.clientWidth + 1 || t.right > right + 0.5;
      });
      expect(clipped).toBe(false);
      const textRight = await page.locator(".sitenav-tagline").evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; });
      expect(textRight).toBeLessThanOrEqual(before.btn.x - 4);
      const fs = await page.locator(".sitenav-tagline").evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(fs).toBeGreaterThanOrEqual(9.5);

      await page.getByRole("button", { name: "Ouvrir le menu" }).click();
      await expect(page.locator("#menu-mobile")).toBeVisible();
      const open = { logo: await rect(page, ".sitenav-logo"), name: await rect(page, ".sitenav-name"), tag: await rect(page, ".sitenav-tagline"), btn: await rect(page, ".sitenav-hamburger") };
      expect(open).toEqual(before);
      // Le menu commence sous l'en-tête.
      const nav = await rect(page, ".sitenav");
      const menu = await rect(page, "#menu-mobile");
      expect(Math.abs(menu.y - (nav.y + nav.h))).toBeLessThanOrEqual(1);
      await page.keyboard.press("Escape");
      await expect(page.locator("#menu-mobile")).toBeHidden();
      expect({ logo: await rect(page, ".sitenav-logo"), name: await rect(page, ".sitenav-name") }).toEqual({ logo: before.logo, name: before.name });
    });

    test("FAQ ouverte : aucun débordement", async ({ page }) => {
      await page.goto("/faq", { waitUntil: "networkidle" });
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

async function fillForm(page: Page) {
  await page.fill("#cf-fullName", "Test Automatique");
  await page.fill("#cf-phone", "0612345678");
  await page.fill("#cf-email", "test@example.com");
  await page.fill("#cf-address", "Saint-Julien");
  await page.fill("#cf-dogName", "Rex");
  await page.fill("#cf-dogBreed", "Beagle");
  await page.fill("#cf-dogAge", "2 ans");
  await page.selectOption("#cf-dogSex", "male");
  await page.getByRole("button", { name: "Éducation chiot" }).click();
  await page.fill("#cf-description", "Description suffisamment longue pour passer la validation du formulaire.");
  const dates = page.locator('input[type="date"]');
  for (let i = 0; i < 5; i++) await dates.nth(i).fill(`2027-01-0${i + 1}`);
  await page.locator('input[type="checkbox"]').last().check();
  await page.waitForTimeout(3200);
}

for (const vp of [{ width: 390, height: 760 }, { width: 1440, height: 900 }]) {
  test.describe(`formulaire ${vp.width} px`, () => {
    test.use({ viewport: vp });

    test("succès : bloc visible sous l'en-tête et focus", async ({ page }) => {
      await page.route("**/api/contact", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
      await page.goto("/contact", { waitUntil: "networkidle" });
      await fillForm(page);
      await page.getByRole("button", { name: /Envoyer ma demande/ }).click();
      const box = page.getByRole("status").filter({ hasText: "Message envoyé !" });
      await expect(box).toBeVisible();
      await expect(box).toContainText("Je vous répondrai dans");
      await expect(box).toBeFocused();
      await page.waitForTimeout(1200);
      const header = await rect(page, ".sitenav");
      const b = await box.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
      expect(b.top).toBeGreaterThanOrEqual(header.y + header.h);
      expect(b.bottom).toBeLessThanOrEqual(vp.height);
      await page.screenshot({ path: `test-results/formulaire-succes-${vp.width}.png` });
    });

    test("erreur : message visible, champs conservés", async ({ page }) => {
      await page.route("**/api/contact", (r) => r.fulfill({ status: 502, contentType: "application/json", body: '{"error":"x"}' }));
      await page.goto("/contact", { waitUntil: "networkidle" });
      await fillForm(page);
      await page.getByRole("button", { name: /Envoyer ma demande/ }).click();
      const alert = page.getByRole("alert").filter({ hasText: "Une erreur est survenue" });
      await expect(alert).toBeVisible();
      await expect(alert).toBeFocused();
      await page.waitForTimeout(1200);
      const header = await rect(page, ".sitenav");
      const b = await alert.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
      expect(b.top).toBeGreaterThanOrEqual(header.y + header.h);
      expect(b.bottom).toBeLessThanOrEqual(vp.height);
      await expect(page.locator("#cf-address")).toHaveValue("Saint-Julien");
      await expect(page.locator("#cf-fullName")).toHaveValue("Test Automatique");
    });
  });
}
