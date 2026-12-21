/**
 * Aucun débordement horizontal, sur TOUTES les routes de l'espace client et de
 * l'admin, à 320, 375 et 414 px. Les routes sont découvertes dans `src/app/`
 * (pas de liste écrite à la main) ; les segments dynamiques reçoivent des
 * identifiants de démo. Une nouvelle route dynamique sans résolveur fait échouer
 * le test : il faut alors l'ajouter à RESOLVERS.
 */
import { test, expect, type Page } from "@playwright/test";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { login, service, ids } from "./helpers";

test.describe.configure({ mode: "serial" });
test.setTimeout(1_800_000);

const WIDTHS = [320, 375, 414];

/** Toutes les routes (page.tsx) sous un dossier de `src/app`, groupes de routes retirés. */
function discover(root: string): string[] {
  const base = path.join(process.cwd(), "src/app");
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name === "page.tsx") {
        const rel = path.relative(base, dir).split(path.sep).filter((seg) => !/^\(.*\)$/.test(seg));
        out.push("/" + rel.join("/"));
      }
    }
  };
  walk(path.join(base, root));
  return out.sort();
}

async function demoIds() {
  const { nala, reports } = await ids();
  const r2 = reports.find((r) => r.session_number === 2)!.id;
  const ex = (await service.from("duo_exercises").select("id").eq("dog_id", nala).eq("title", "Le rappel du quotidien").single()).data!.id;
  const tpl = (await service.from("exercise_templates").select("id").eq("is_example", true).order("position").limit(1).single()).data!.id;
  const contact = (await service.from("contact_requests").select("id").limit(1).maybeSingle()).data?.id ?? null;
  const appt = (await service.from("appointments").select("id").eq("dog_id", nala).order("starts_at", { ascending: false }).limit(1).single()).data?.id ?? null;
  const resource = (await service.from("resources").select("id").limit(1).maybeSingle()).data?.id ?? null;
  return { nala, r2, ex, tpl, contact, appt, resource };
}

type Ids = Awaited<ReturnType<typeof demoIds>>;
/** Remplacement des segments dynamiques, par motif de route. */
const RESOLVERS: Record<string, (i: Ids) => string | null> = {
  "/espace-client/exercices/[id]": (i) => `/espace-client/exercices/${i.ex}`,
  "/espace-client/exercices/[id]/entrainement": (i) => `/espace-client/exercices/${i.ex}/entrainement`,
  "/espace-client/seances/[id]": (i) => `/espace-client/seances/${i.r2}`,
  "/admin/comptes-rendus/[id]": (i) => `/admin/comptes-rendus/${i.r2}`,
  "/admin/comptes-rendus/[id]/apercu": (i) => `/admin/comptes-rendus/${i.r2}/apercu`,
  "/admin/dossiers/[dogId]": (i) => `/admin/dossiers/${i.nala}`,
  "/admin/dossiers/[dogId]/bilan": (i) => `/admin/dossiers/${i.nala}/bilan`,
  "/admin/modeles/exercices/[id]": (i) => `/admin/modeles/exercices/${i.tpl}`,
  "/admin/ressources/[id]": (i) => (i.resource ? `/admin/ressources/${i.resource}` : null),
  "/admin/demandes/[id]": (i) => (i.contact ? `/admin/demandes/${i.contact}` : null),
  "/admin/rendez-vous/[id]/preparer": (i) => (i.appt ? `/admin/rendez-vous/${i.appt}/preparer` : null),
};
const DOSSIER_TABS = ["vue", "fiche", "notes", "forfaits", "rendez-vous", "comptes-rendus", "exercices", "medias", "historique", "donnees"];

function resolve(routes: string[], i: Ids): string[] {
  const out: string[] = [];
  for (const r of routes) {
    if (!r.includes("[")) {
      out.push(r);
      continue;
    }
    const fn = RESOLVERS[r];
    if (!fn) throw new Error(`Route dynamique sans résolveur de démo : ${r} (ajoutez-la à RESOLVERS)`);
    const url = fn(i);
    if (url) out.push(url);
  }
  return out;
}

async function overflow(page: Page) {
  return page.evaluate(() => {
    const el = document.documentElement;
    const over = el.scrollWidth - el.clientWidth;
    if (over <= 0) return null;
    const culprits: string[] = [];
    const wide = (n: Element) => n.getBoundingClientRect().right > el.clientWidth + 1 && getComputedStyle(n).position !== "fixed";
    for (const n of document.querySelectorAll("body *")) {
      if (wide(n) && ![...n.children].some(wide)) culprits.push(`${n.tagName.toLowerCase()}.${String((n as HTMLElement).className).slice(0, 40)} « ${(n.textContent ?? "").trim().slice(0, 40)} »`);
      if (culprits.length >= 3) break;
    }
    return `${over} px (${culprits.join(" | ")})`;
  });
}

async function check(page: Page, url: string, problems: string[], width: number, after?: (p: Page) => Promise<void>) {
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 30_000 });
  // « networkidle » n'arrive jamais sur certaines pages (vidéo, flux) : on borne l'attente.
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  if (after) {
    try {
      await after(page);
    } catch (e) {
      problems.push(`${width} px  ${url} (modale) : ouverture impossible (${(e as Error).message.split("\n")[0]})`);
      return;
    }
  }
  await page.waitForTimeout(250);
  const o = await overflow(page);
  if (o) problems.push(`${width} px  ${url}${after ? " (modale)" : ""} : ${o}`);
  if (process.env.OVERFLOW_DEBUG) console.log(width, url, `${Date.now() - t0} ms`);
}

for (const who of ["client", "admin"] as const) {
  test(`aucun débordement horizontal, espace ${who}`, async ({ browser }) => {
    const i = await demoIds();
    const routes = resolve(discover(who === "client" ? "espace" : "admin"), i).filter((r) => r !== "/espace-client/bienvenue");
    if (who === "admin") for (const t of DOSSIER_TABS) routes.push(`/admin/dossiers/${i.nala}?onglet=${t}`);
    const problems: string[] = [];
    for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true, locale: "fr-FR", timezoneId: "Europe/Paris" });
      const page = await ctx.newPage();
      await login(page, who === "client" ? "camille@demo.novalien.fr" : "admin-demo@demo.novalien.fr");
      for (const r of routes) await check(page, r, problems, width);
      if (who === "client") {
        // Modales principales : mode « Je m'entraîne » et visionneuse de fiche.
        await check(page, `/espace-client/exercices/${i.ex}`, problems, width, async (p) => {
          await p.getByRole("button", { name: "Je m'entraîne" }).first().click({ timeout: 10_000 });
          await p.getByRole("dialog").waitFor({ timeout: 10_000 });
          await p.getByRole("button", { name: /Suivant/ }).click({ timeout: 10_000 });
        });
        await check(page, "/espace-client/ressources", problems, width, async (p) => {
          await p.getByRole("button", { name: /Ouvrir|Lire/ }).first().click({ timeout: 10_000 });
          await p.getByRole("dialog").waitFor({ timeout: 10_000 });
        });
      }
      await ctx.close();
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });
}
