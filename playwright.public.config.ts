import { defineConfig } from "@playwright/test";

/** Tests des pages publiques uniquement : aucun compte, aucune écriture en base. */
export default defineConfig({
  testDir: "tests/public",
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  retries: 0,
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", locale: "fr-FR" },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
