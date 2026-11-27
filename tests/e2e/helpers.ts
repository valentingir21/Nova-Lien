import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
export const PASSWORD = "NovaLien-demo-2026";
export const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/connexion");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page).not.toHaveURL(/\/connexion/, { timeout: 30_000 });
}

export async function ids() {
  const { data: dogs } = await service.from("dogs").select("id, name").in("name", ["Nala", "Oslo"]);
  const nala = dogs!.find((d) => d.name === "Nala")!.id;
  const oslo = dogs!.find((d) => d.name === "Oslo")!.id;
  const { data: reports } = await service.from("session_reports").select("id, status, session_number").eq("dog_id", nala).order("session_number");
  return { nala, oslo, reports: reports! };
}
