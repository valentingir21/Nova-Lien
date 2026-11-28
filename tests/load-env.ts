/**
 * Charge les variables des tests : `.env.local` par défaut (projet lié),
 * ou le fichier désigné par NL_ENV_FILE (ex. `.env.test.local` pour le
 * projet Supabase dédié aux tests). Les valeurs ne sont jamais affichées.
 */
import { existsSync, readFileSync } from "node:fs";

export const ENV_FILE = process.env.NL_ENV_FILE || ".env.local";

export function loadTestEnv(override = Boolean(process.env.NL_ENV_FILE)) {
  if (!existsSync(ENV_FILE)) throw new Error(`Fichier d'environnement introuvable : ${ENV_FILE}`);
  const vars: Record<string, string> = {};
  for (const line of readFileSync(ENV_FILE, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) vars[m[1]] = m[2];
  }
  for (const [k, v] of Object.entries(vars)) if (override || !process.env[k]) process.env[k] = v;
  return vars;
}
