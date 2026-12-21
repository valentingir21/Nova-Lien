// Captures du rapport (données de démo uniquement, jamais de vraie donnée client) : node scripts/captures.mjs <baseUrl> <préfixe> (avant | apres)
import { chromium, devices } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const l of readFileSync(".env.local", "utf8").split("\n")) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const [base, tag] = process.argv.slice(2);
const out = "docs/espace-prive/captures";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: nala } = await db.from("dogs").select("id").eq("name", "Nala").single();
const { data: rep } = await db.from("session_reports").select("id").eq("dog_id", nala.id).eq("status", "published").order("session_date", { ascending: false }).limit(1).single();

async function shoot(ctxOpts, email, shots) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  await page.goto(base + "/connexion");
  await page.fill("#email", email);
  await page.fill("#password", "NovaLien-demo-2026");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"), { timeout: 60000 });
  for (const [name, url, opts] of shots) {
    try {
      await page.goto(base + url, { waitUntil: "load", timeout: 60000 });
      await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${out}/retouches-${name}-${tag}.png`, fullPage: !!opts?.full });
      console.log("ok", name);
    } catch (e) {
      console.log("échec", name, e.message.split("\n")[0]);
    }
  }
  await browser.close();
}

await shoot({ ...devices["Pixel 7"] }, "camille@demo.novalien.fr", [
  ["client-accueil", "/espace-client", { full: true }],
  ["client-duo", "/espace-client/duo", { full: true }],
  ["client-compte-rendu", `/espace-client/seances/${rep.id}`],
  ["client-agenda", "/espace-client/rendez-vous"],
  ["client-objectifs", "/espace-client/objectifs", { full: true }],
  ["client-forfait", "/espace-client/forfait"],
  ["client-ressources", "/espace-client/ressources"],
  ["client-compte", "/espace-client/compte"],
  ...(tag === "apres" ? [["client-plus", "/espace-client/plus"]] : []),
]);
if (tag === "apres") await shoot({ ...devices["Pixel 7"] }, "julien@demo.novalien.fr", [["julien-accueil", "/espace-client"]]);
await shoot({ viewport: { width: 1440, height: 900 } }, "admin-demo@demo.novalien.fr", [
  ["admin-tableau-de-bord", "/admin", { full: true }],
  ["admin-dossier", `/admin/dossiers/${nala.id}`],
  ["admin-fiche", `/admin/dossiers/${nala.id}?onglet=fiche`],
  ["admin-compte-rendu", `/admin/comptes-rendus/${rep.id}`],
  ["admin-agenda", "/admin/rendez-vous?vue=semaine"],
  ...(tag === "apres" ? [["admin-demandes", "/admin/demandes"], ["admin-activite", "/admin/activite"]] : []),
  ["admin-reglages", "/admin/reglages", { full: true }],
]);
