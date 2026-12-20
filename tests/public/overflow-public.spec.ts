/**
 * Pages publiques : aucun défilement horizontal, aucune image déformée, un seul h1,
 * aux largeurs d'écran courantes (téléphone, tablette, ordinateur) et en paysage.
 * Aucun accès à la base : `npm run test:public` (serveur lancé sur E2E_BASE_URL ou localhost:3000).
 */
import { test, expect, type Page } from "@playwright/test";

const PAGES = ["/", "/a-propos", "/services", "/faq", "/contact", "/zone-intervention", "/merci", "/mentions-legales", "/confidentialite", "/connexion", "/page-inexistante"];
const SIZES = [
  ...[320, 375, 390, 430].map((w) => ({ width: w, height: 844 })),
  ...[768, 820, 1024].map((w) => ({ width: w, height: 1100 })),
  ...[1280, 1440, 1920].map((w) => ({ width: w, height: 900 })),
  { width: 844, height: 390 }, // téléphone en paysage
];

async function loadAll(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
}

for (const size of SIZES) {
  test.describe(`${size.width}×${size.height}`, () => {
    test.use({ viewport: size });
    for (const path of PAGES) {
      test(path, async ({ page }) => {
        await page.goto(path, { waitUntil: "networkidle" });
        await loadAll(page);
        const r = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const distorted = [...document.images]
            .filter((img) => img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 4)
            .filter((img) => {
              const fit = getComputedStyle(img).objectFit;
              if (fit === "cover" || fit === "contain") return false;
              const b = img.getBoundingClientRect();
              return Math.abs(b.width / b.height - img.naturalWidth / img.naturalHeight) > 0.03 * (img.naturalWidth / img.naturalHeight);
            })
            .map((img) => img.currentSrc.split("/").pop());
          return { overflow: document.documentElement.scrollWidth - vw, h1: document.querySelectorAll("h1").length, distorted };
        });
        expect(r.overflow, "défilement horizontal (px)").toBeLessThanOrEqual(0);
        expect(r.distorted, "images déformées").toEqual([]);
        expect(r.h1, "nombre de h1").toBe(1);
      });
    }
  });
}
