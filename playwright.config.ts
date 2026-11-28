import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./tests/load-env";

/*
 * Projet Supabase de test : NL_ENV_FILE=.env.test.local npm run test:e2e:isolated
 * Le serveur Next démarre alors sur le port 3101 avec ces variables (elles
 * priment sur .env.local), et les tests écrivent dans le projet de test.
 */
const isolated = Boolean(process.env.NL_ENV_FILE);
const testVars = isolated ? loadTestEnv(true) : {};
const port = isolated ? 3101 : 3000;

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
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${port}`,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  globalTeardown: "./tests/e2e/teardown.ts",
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: isolated ? `npx next dev -p ${port}` : "npm run dev",
        url: `http://localhost:${port}/connexion`,
        reuseExistingServer: !isolated,
        timeout: 120_000,
        env: isolated ? { ...testVars, NEXT_PUBLIC_APP_URL: `http://localhost:${port}` } : undefined,
      },
});
