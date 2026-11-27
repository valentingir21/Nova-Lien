import { defineConfig, devices } from "@playwright/test";

/**
 * Tests e2e des parcours clés, sur les données de démo (`npm run seed:demo`).
 * Lancer `npm run dev` puis `npm run test:e2e` (ou laisser Playwright démarrer le serveur).
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run dev", url: "http://localhost:3000/connexion", reuseExistingServer: true, timeout: 120_000 },
});
