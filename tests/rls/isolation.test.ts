/**
 * Tests d'intégration RLS sur le projet Supabase lié (données de démo requises :
 * `npm run seed:demo`). Lancement : `npm run test:rls`.
 *
 * Ils se connectent avec les VRAIS comptes de démo via la clé publique,
 * exactement comme le navigateur d'un client.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadTestEnv } from "../load-env";
import type { Database } from "@/lib/supabase/database.types";

// .env.local par défaut, ou NL_ENV_FILE (projet Supabase de test).
loadTestEnv();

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
  julien = await login("sophie@demo.novalien.fr"); // propriétaire d'Oslo (données « pièges »)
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
  it("les exercices d'un compte rendu en brouillon sont invisibles", async () => {
    const { data } = await camille.from("duo_exercises").select("title");
    const titles = data?.map((h) => h.title).sort();
    expect(titles).toEqual(["Gestion de la sonnette", "Le rappel du quotidien", "Le regard offert", "Marche en laisse détendue"]);
    expect(titles).not.toContain("Rappel avec distraction");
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
  it("le client ne coche pas les exercices d'un autre duo", async () => {
    const { data: ex } = await service.from("duo_exercises").select("id").eq("dog_id", nalaId).eq("status", "active").limit(1).single();
    const res = await julien.from("exercise_logs").insert({ exercise_id: ex!.id, dog_id: nalaId, day: new Date().toISOString().slice(0, 10) });
    expect(res.error).not.toBeNull();
  });
  it("le client ne coche pas un jour futur", async () => {
    const { data: ex } = await camille.from("duo_exercises").select("id").eq("title", "Le rappel du quotidien").single();
    const res = await camille.from("exercise_logs").insert({ exercise_id: ex!.id, dog_id: nalaId, day: "2099-01-01" });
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

describe("Mes exercices", () => {
  const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

  it("le client A ne voit rien des exercices du client B (exercices, coches, échanges, pauses, rappels)", async () => {
    for (const table of ["duo_exercises", "exercise_logs", "exercise_threads", "exercise_messages", "duo_pauses", "exercise_day_plans"] as const) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (camille.from(table) as any).select("*").eq("dog_id", osloId);
      expect(data, table).toEqual([]);
    }
    const { data: logs } = await camille.from("exercise_logs").select("note");
    expect(logs?.some((l) => l.note === "NOTE OSLO")).toBe(false);
    const { data: jEx } = await julien.from("duo_exercises").select("title");
    expect(jEx?.map((e) => e.title)).toEqual(["Tapis de relaxation"]);
    const { data: prefs } = await julien.from("reminder_preferences").select("*");
    expect(prefs).toEqual([]);
  });

  it("le client ne peut jamais changer un niveau, une consigne ou un statut", async () => {
    const { data: ex } = await camille.from("duo_exercises").select("id, current_level, instructions").eq("title", "Le rappel du quotidien").single();
    const { data } = await camille.from("duo_exercises").update({ current_level: 4, instructions: "Piraté", status: "done" }).eq("id", ex!.id).select();
    expect(data).toEqual([]);
    const { data: after } = await service.from("duo_exercises").select("current_level, instructions, status").eq("id", ex!.id).single();
    expect(after).toEqual({ current_level: ex!.current_level, instructions: ex!.instructions, status: "active" });
    const ins = await camille.from("duo_exercises").insert({ dog_id: nalaId, title: "Exercice pirate" }).select();
    expect(ins.error).not.toBeNull();
  });

  it("le client ne modifie pas un modèle et ne voit pas les brouillons", async () => {
    const { data: draft } = await service.from("exercise_templates").insert({ title: "BROUILLON MODELE RLS", status: "draft" }).select("id").single();
    // Même rattaché à un de ses exercices, un modèle en brouillon reste invisible.
    const { data: ex } = await service.from("duo_exercises").insert({ dog_id: nalaId, title: "Test brouillon RLS", template_id: draft!.id }).select("id").single();
    const { data: seen } = await camille.from("exercise_templates").select("title");
    expect(seen?.some((t) => t.title === "BROUILLON MODELE RLS")).toBe(false);
    expect((seen ?? []).length).toBeGreaterThan(0);
    const { data: upd } = await camille.from("exercise_templates").update({ title: "Piraté" }).neq("id", "00000000-0000-0000-0000-000000000000").select();
    expect(upd).toEqual([]);
    const lv = await camille.from("exercise_template_levels").insert({ template_id: draft!.id, name: "Pirate" }).select();
    expect(lv.error).not.toBeNull();
    await service.from("duo_exercises").delete().eq("id", ex!.id);
    await service.from("exercise_templates").delete().eq("id", draft!.id);
  });

  it("un modèle publié n'est visible que s'il est utilisé par un exercice du client", async () => {
    const { data } = await julien.from("exercise_templates").select("title");
    expect(data?.map((t) => t.title)).toEqual(["Tapis de relaxation"]);
  });

  it("la coche est idempotente (même op rejouée) et le créneau se met à jour", async () => {
    const { data: ex } = await camille.from("duo_exercises").select("id").eq("title", "Le rappel du quotidien").single();
    const op = crypto.randomUUID();
    const day = today();
    await service.from("exercise_logs").delete().eq("exercise_id", ex!.id).eq("day", day).eq("slot", 2);
    const a = await camille.rpc("log_exercise", { p_op: op, p_exercise: ex!.id, p_day: day, p_slot: 2, p_source: "check" });
    const b = await camille.rpc("log_exercise", { p_op: op, p_exercise: ex!.id, p_day: day, p_slot: 2, p_source: "check" });
    expect(a.error).toBeNull();
    expect(b.data).toBe(a.data);
    const c = await camille.rpc("log_exercise", { p_op: crypto.randomUUID(), p_exercise: ex!.id, p_day: day, p_slot: 2, p_source: "guided", p_feeling: "easy" });
    expect(c.data).toBe(a.data);
    const { data: rows } = await service.from("exercise_logs").select("id, feeling, source").eq("exercise_id", ex!.id).eq("day", day).eq("slot", 2);
    expect(rows).toHaveLength(1);
    expect(rows![0]).toMatchObject({ feeling: "easy", source: "guided" });
    await service.from("exercise_logs").delete().eq("id", a.data!);
  });

  it("une coche ne peut pas être déplacée sur un autre exercice ou un autre jour", async () => {
    const { data: log } = await camille.from("exercise_logs").select("id, day, exercise_id").eq("note", "Le livreur ! Elle est restée sur son tapis, je n'en revenais pas.").single();
    await camille.from("exercise_logs").update({ day: "2020-01-01", feeling: "mixed" }).eq("id", log!.id);
    const { data: after } = await service.from("exercise_logs").select("day, feeling").eq("id", log!.id).single();
    expect(after!.day).toBe(log!.day);
    expect(after!.feeling).toBe("mixed");
    await service.from("exercise_logs").update({ feeling: "easy" }).eq("id", log!.id);
  });

  it("un échange ouvert par le client reste « envoyé » : il ne peut ni le clore ni valider un niveau", async () => {
    const { data: ex } = await camille.from("duo_exercises").select("id").eq("title", "Le rappel du quotidien").single();
    const { data: th } = await camille.from("exercise_threads").insert({ exercise_id: ex!.id, dog_id: nalaId, kind: "blocked", status: "closed", decision: "approved", admin_read_at: new Date().toISOString() }).select().single();
    expect(th).toMatchObject({ status: "open", decision: null, admin_read_at: null });
    const msg = await camille.from("exercise_messages").insert({ thread_id: th!.id, dog_id: nalaId, author_role: "admin", body: "Je me fais passer pour Amandine" }).select().single();
    expect(msg.data?.author_role).toBe("client");
    await camille.from("exercise_threads").update({ status: "closed", decision: "approved" }).eq("id", th!.id);
    const { data: still } = await service.from("exercise_threads").select("status, decision").eq("id", th!.id).single();
    expect(still).toEqual({ status: "open", decision: null });
    const other = await julien.from("exercise_messages").insert({ thread_id: th!.id, dog_id: nalaId, body: "Intrus" });
    expect(other.error).not.toBeNull();
    await service.from("exercise_threads").delete().eq("id", th!.id);
  });

  it("l'historique des changements est réservé à l'admin", async () => {
    expect((await camille.from("duo_exercise_changes").select("*")).data).toEqual([]);
    expect(((await admin.from("duo_exercise_changes").select("id")).data ?? []).length).toBeGreaterThan(0);
  });

  it("le client ne lit pas les vidéos d'un autre duo et ne dépose rien chez lui", async () => {
    const { data: m } = await service.from("exercise_messages").select("media_path").not("media_path", "is", null).limit(1).single();
    const ko = await julien.storage.from("media").createSignedUrl(m!.media_path!, 60);
    expect(ko.error).not.toBeNull();
    const ok = await camille.storage.from("media").createSignedUrl(m!.media_path!, 60);
    expect(ok.error).toBeNull();
    const up = await julien.storage.from("media").upload(`${nalaId}/exercises/intrus.jpg`, new Blob(["x"], { type: "image/jpeg" }));
    expect(up.error).not.toBeNull();
  });
});

describe("retouches : notifications, demandes, contact, agenda, attitude", () => {
  it("les notifications d'un client sont invisibles pour un autre, et ne se modifient pas (sauf « lu »)", async () => {
    const { data: mine } = await camille.from("client_notifications").select("id, title");
    expect((mine ?? []).length).toBeGreaterThan(0);
    expect((await julien.from("client_notifications").select("id")).data).toEqual([]);
    const target = mine![0];
    await julien.from("client_notifications").update({ read_at: new Date().toISOString() }).eq("id", target.id);
    await camille.from("client_notifications").update({ title: "Piraté", read_at: new Date().toISOString() }).eq("id", target.id);
    const { data: after } = await service.from("client_notifications").select("title, read_at").eq("id", target.id).single();
    expect(after!.title).toBe(target.title);
    expect(after!.read_at).not.toBeNull();
    await service.from("client_notifications").update({ read_at: null }).eq("id", target.id);
    const ins = await camille.from("client_notifications").insert({ client_id: (await camille.from("clients").select("id").single()).data!.id, kind: "x", title: "Fausse notification" });
    expect(ins.error).not.toBeNull();
  });

  it("demandes d'annulation et de correction : invisibles pour un autre client, statut réservé à Amandine", async () => {
    const { data: sophieReq } = await service.from("client_requests").select("id").eq("dog_id", osloId).eq("kind", "cancellation").single();
    expect((await camille.from("client_requests").select("id").eq("id", sophieReq!.id)).data).toEqual([]);
    const { data: me } = await camille.from("clients").select("id").single();
    const { data: created } = await camille
      .from("client_requests")
      .insert({ client_id: me!.id, dog_id: nalaId, kind: "correction", body: "Test RLS", status: "done", admin_note: "piratage" })
      .select()
      .single();
    expect(created).toMatchObject({ status: "new", admin_note: null });
    const foreign = await camille.from("client_requests").insert({ client_id: me!.id, dog_id: osloId, kind: "correction", body: "Intrus" });
    expect(foreign.error).not.toBeNull();
    const fake = await camille.from("client_requests").insert({ client_id: me!.id, kind: "contact_update", body: "Faux changement" });
    expect(fake.error).not.toBeNull();
    await camille.from("client_requests").update({ status: "done" }).eq("id", created!.id);
    expect((await service.from("client_requests").select("status").eq("id", created!.id).single()).data!.status).toBe("new");
    await service.from("client_requests").delete().eq("id", created!.id);
  });

  it("les demandes de contact du site sont invisibles pour tout client (et pour un visiteur)", async () => {
    expect(((await service.from("contact_requests").select("id")).data ?? []).length).toBeGreaterThan(0);
    for (const c of [camille, julien, anon()]) expect((await c.from("contact_requests").select("*")).data ?? []).toEqual([]);
    const ins = await anon().from("contact_requests").insert({ full_name: "Spam" });
    expect(ins.error).not.toBeNull();
    expect(((await admin.from("contact_requests").select("id")).data ?? []).length).toBeGreaterThan(0);
  });

  it("« Attitude de l'humain » n'est jamais transmise au client quand elle est masquée", async () => {
    const { data } = await camille.from("duo_problem_private").select("human_attitude");
    expect(data).toEqual([]);
    const { data: p } = await service.from("duo_problem_private").select("problem_id").eq("dog_id", nalaId).limit(1).single();
    await service.from("duo_problem_private").update({ visible_to_client: true }).eq("problem_id", p!.problem_id);
    expect(((await camille.from("duo_problem_private").select("human_attitude")).data ?? []).length).toBe(1);
    await service.from("duo_problem_private").update({ visible_to_client: false }).eq("problem_id", p!.problem_id);
    const { data: cols } = await camille.from("duo_problems").select("*").limit(1).single();
    expect(cols).not.toHaveProperty("human_attitude");
  });

  it("réévaluation de la charge mentale : une par semaine, jamais sur le duo d'un autre", async () => {
    const { data: prob } = await service.from("duo_problems").select("id").eq("dog_id", nalaId).eq("problem", "Tire en laisse").single();
    const tooSoon = await camille.from("problem_checkins").insert({ problem_id: prob!.id, dog_id: nalaId, value: 3 });
    expect(tooSoon.error).not.toBeNull();
    const foreign = await julien.from("problem_checkins").insert({ problem_id: prob!.id, dog_id: nalaId, value: 3 });
    expect(foreign.error).not.toBeNull();
  });

  it("secrets admin (jeton de l'agenda) illisibles par un client ; catalogue réservé à Amandine", async () => {
    expect((await camille.from("admin_secrets").select("*")).data).toEqual([]);
    expect((await camille.from("service_catalog").select("*")).data).toEqual([]);
    expect(((await admin.from("admin_secrets").select("key")).data ?? []).length).toBe(1);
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
    for (const table of ["clients", "dogs", "session_reports", "private_notes", "testimonials", "settings", "resources", "duo_exercises", "exercise_logs", "exercise_templates", "exercise_threads"] as const) {
      const { data } = await c.from(table).select("*");
      expect(data ?? [], table).toEqual([]);
    }
  });
});
