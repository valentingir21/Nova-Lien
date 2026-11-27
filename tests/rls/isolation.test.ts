/**
 * Tests d'intégration RLS sur le projet Supabase lié (données de démo requises :
 * `npm run seed:demo`). Lancement : `npm run test:rls`.
 *
 * Ils se connectent avec les VRAIS comptes de démo via la clé publique,
 * exactement comme le navigateur d'un client.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import type { Database } from "@/lib/supabase/database.types";

// Charge .env.local sans dépendance.
try {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {
  /* variables déjà présentes */
}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SECRET = process.env.SUPABASE_SECRET_KEY!;
const PASSWORD = "NovaLien-demo-2026";

type DB = SupabaseClient<Database>;
const anon = (): DB => createClient<Database>(URL, PUB, { auth: { persistSession: false } });
async function login(email: string): Promise<DB> {
  const c = anon();
  const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`Connexion ${email} impossible : ${error.message}`);
  return c;
}

let camille: DB;
let julien: DB;
let admin: DB;
const service = createClient<Database>(URL, SECRET, { auth: { persistSession: false } });
let nalaId: string;
let osloId: string;
let osloPhoto: string;
let osloAppt: string;
let osloHomeworkOrReport: string;

beforeAll(async () => {
  camille = await login("camille@demo.novalien.fr");
  julien = await login("julien@demo.novalien.fr");
  admin = await login("admin-demo@demo.novalien.fr");
  const { data: dogs } = await service.from("dogs").select("id, name, photo_path").in("name", ["Nala", "Oslo"]);
  nalaId = dogs!.find((d) => d.name === "Nala")!.id;
  const oslo = dogs!.find((d) => d.name === "Oslo")!;
  osloId = oslo.id;
  osloPhoto = oslo.photo_path!;
  const { data: a } = await service.from("appointments").select("id").eq("dog_id", osloId).eq("status", "confirmed").limit(1).single();
  osloAppt = a!.id;
  const { data: r } = await service.from("session_reports").select("id").eq("dog_id", osloId).eq("status", "published").limit(1).single();
  osloHomeworkOrReport = r!.id;
});

describe("isolation entre clients", () => {
  it("Camille ne voit que sa fiche et son chien", async () => {
    const { data: clients } = await camille.from("clients").select("first_name");
    expect(clients?.map((c) => c.first_name)).toEqual(["Camille"]);
    const { data: dogs } = await camille.from("dogs").select("name");
    expect(dogs?.map((d) => d.name)).toEqual(["Nala"]);
  });

  it("Camille ne peut pas lire le dossier de Julien, même en ciblant son id", async () => {
    for (const table of ["dogs", "duo_problems", "packages", "appointments", "session_reports", "media", "milestones"] as const) {
      const col = table === "dogs" ? "id" : "dog_id";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (camille.from(table) as any).select("*").eq(col, osloId);
      expect(data, table).toEqual([]);
    }
  });

  it("Julien ne voit pas Nala", async () => {
    const { data } = await julien.from("dogs").select("name");
    expect(data?.map((d) => d.name)).toEqual(["Oslo"]);
    const { data: reports } = await julien.from("session_reports").select("id").eq("dog_id", nalaId);
    expect(reports).toEqual([]);
  });
});

describe("notes privées et tables réservées", () => {
  it("aucune note privée n'est lisible par un client", async () => {
    for (const c of [camille, julien]) {
      expect((await c.from("private_notes").select("*")).data).toEqual([]);
      expect((await c.from("report_private_notes").select("*")).data).toEqual([]);
    }
  });
  it("tables admin vides pour un client", async () => {
    for (const table of ["audit_log", "notification_log", "templates", "places"] as const) {
      expect((await camille.from(table).select("*")).data, table).toEqual([]);
    }
  });
  it("l'admin, elle, lit les notes privées", async () => {
    const { data } = await admin.from("private_notes").select("dog_id");
    expect((data ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

describe("brouillons", () => {
  it("les comptes rendus en brouillon sont invisibles au niveau RLS", async () => {
    const { data } = await camille.from("session_reports").select("status");
    expect(data?.length).toBe(2);
    expect(data?.every((r) => r.status === "published")).toBe(true);
    const { data: j } = await julien.from("session_reports").select("goal");
    expect(j?.some((r) => r.goal === "BROUILLON OSLO")).toBe(false);
  });
  it("les devoirs d'un brouillon sont invisibles", async () => {
    const { data } = await camille.from("homework").select("title");
    expect(data?.map((h) => h.title).sort()).toEqual(["Le rappel du quotidien", "Le regard offert", "Marche en laisse détendue"]);
  });
  it("l'admin voit les brouillons", async () => {
    const { data } = await admin.from("session_reports").select("status").eq("status", "draft");
    expect((data ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

describe("écritures", () => {
  it("le client ne peut pas modifier sa fiche ni celle de son chien", async () => {
    const { data: d } = await camille.from("dogs").update({ name: "Piratée" }).eq("id", nalaId).select();
    expect(d).toEqual([]);
    const { data: c } = await camille.from("clients").update({ first_name: "Piratée" }).neq("id", "00000000-0000-0000-0000-000000000000").select();
    expect(c).toEqual([]);
  });
  it("le client modifie ses objectifs, pas ceux d'un autre", async () => {
    const mine = await camille.from("duo_objectives").update({ three_words: "Joyeuse, câline, curieuse" }).eq("dog_id", nalaId).select();
    expect(mine.data?.length).toBe(1);
    const other = await camille.from("duo_objectives").upsert({ dog_id: osloId, three_words: "Piratage" }).select();
    expect(other.error).not.toBeNull();
  });
  it("le client ne coche pas les devoirs d'un autre duo", async () => {
    const { data: hw } = await service.from("homework").select("id").eq("dog_id", nalaId).limit(1).single();
    const res = await julien.from("homework_checks").insert({ homework_id: hw!.id, dog_id: nalaId, day: "2026-01-01" });
    expect(res.error).not.toBeNull();
  });
  it("le client ne coche pas un jour futur", async () => {
    const { data: hw } = await camille.from("homework").select("id").eq("title", "Le rappel du quotidien").single();
    const res = await camille.from("homework_checks").insert({ homework_id: hw!.id, dog_id: nalaId, day: "2099-01-01" });
    expect(res.error).not.toBeNull();
  });
  it("un client ne confirme pas le rendez-vous d'un autre", async () => {
    const res = await camille.rpc("confirm_appointment", { appointment: osloAppt });
    expect(res.error).not.toBeNull();
  });
  it("un client ne peut pas publier son propre témoignage", async () => {
    const { data: me } = await camille.from("clients").select("id").single();
    const { data } = await camille
      .from("testimonials")
      .insert({ client_id: me!.id, author_name: "Test RLS", content: "Test", status: "published" })
      .select()
      .single();
    expect(data?.status).toBe("pending");
    await service.from("testimonials").delete().eq("author_name", "Test RLS");
  });
  it("un client ne peut pas déposer un retour sur le compte rendu d'un autre", async () => {
    const res = await camille.from("client_feedback").insert({ report_id: osloHomeworkOrReport, dog_id: osloId, rating: 5 });
    expect(res.error).not.toBeNull();
  });
});

describe("storage", () => {
  it("le client lit la photo de son chien, pas celle des autres", async () => {
    const { data: nala } = await service.from("dogs").select("photo_path").eq("id", nalaId).single();
    const ok = await camille.storage.from("dog-photos").createSignedUrl(nala!.photo_path!, 60);
    expect(ok.error).toBeNull();
    const ko = await camille.storage.from("dog-photos").createSignedUrl(osloPhoto, 60);
    expect(ko.error).not.toBeNull();
  });
  it("le client ne peut pas déposer de fichier dans le dossier d'un autre duo", async () => {
    const res = await camille.storage.from("media").upload(`${osloId}/feedback/intrus.jpg`, new Blob(["x"], { type: "image/jpeg" }));
    expect(res.error).not.toBeNull();
  });
});

describe("visiteur non connecté", () => {
  it("n'a accès à rien", async () => {
    const c = anon();
    for (const table of ["clients", "dogs", "session_reports", "private_notes", "testimonials", "settings", "resources"] as const) {
      const { data } = await c.from(table).select("*");
      expect(data ?? [], table).toEqual([]);
    }
  });
});
