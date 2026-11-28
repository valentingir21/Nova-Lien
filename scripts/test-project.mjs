// Applique les migrations au projet Supabase DÉDIÉ AUX TESTS (jamais au projet réel).
// Usage : npm run db:push:test   (lit SUPABASE_TEST_DB_URL dans .env.test.local)
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const file = ".env.test.local";
if (!existsSync(file)) {
  console.error("Créez d'abord .env.test.local à partir de .env.test.example (voir RAPPORT_RETOUCHES.md).");
  process.exit(1);
}
const vars = Object.fromEntries(readFileSync(file, "utf8").split("\n").map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!vars.SUPABASE_TEST_DB_URL) {
  console.error("SUPABASE_TEST_DB_URL manquant dans .env.test.local.");
  process.exit(1);
}
execFileSync("npx", ["supabase", "db", "push", "--db-url", vars.SUPABASE_TEST_DB_URL], { stdio: "inherit" });
