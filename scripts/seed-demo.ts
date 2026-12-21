/**
 * Seed de DÉMO (jamais en production réelle) :
 *   npm run seed:demo        crée / recrée les données de démo
 *   npm run seed:purge       supprime TOUTES les données de démo (à lancer avant la mise en prod)
 *
 * Comptes créés (mot de passe commun : DEMO_PASSWORD ci-dessous) :
 *   admin-demo@demo.novalien.fr  administratrice de démo
 *   camille@demo.novalien.fr     cliente « Camille » et sa chienne « Nala » (espace déjà activé)
 *   sophie@demo.novalien.fr      cliente « Sophie » et « Oslo » (données « pièges » des tests d'isolation)
 *   julien@demo.novalien.fr      client tout neuf « Julien » et « Ulysse » : première connexion à faire, seulement un bilan réalisé
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import React from "react";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import type { Database } from "../src/lib/supabase/database.types";
import { addDays, parisToUtc, parisYmd } from "../src/lib/domain/dates";
import { exerciseMilestones, isoWeekday } from "../src/lib/domain/exercises";
import { EXAMPLE_IDS, seedExampleTemplates } from "./seed-exercises";
import { cleanupE2E } from "./e2e-cleanup";
import { GOOGLE_REVIEW_URL } from "../src/lib/seo";

export const DEMO_DOMAIN = "demo.novalien.fr";
export const DEMO_PASSWORD = "NovaLien-demo-2026";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis (.env.local).");
  process.exit(1);
}
const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function must<R extends { data: unknown; error: unknown }>(res: R, what: string): NonNullable<R["data"]> {
  if (res.error) {
    console.error(`Erreur (${what}) :`, res.error);
    process.exit(1);
  }
  return res.data as NonNullable<R["data"]>;
}

// ---------------------------------------------------------------------------
// PURGE
// ---------------------------------------------------------------------------
async function purge() {
  console.log("Purge des données de démo…");
  const { data: demoClients } = await db.from("clients").select("id").eq("is_demo", true);
  const clientIds = (demoClients ?? []).map((c) => c.id);
  const { data: demoDogs } = clientIds.length
    ? await db.from("dogs").select("id").in("client_id", clientIds)
    : { data: [] as { id: string }[] };
  const dogIds = (demoDogs ?? []).map((d) => d.id);

  // Fichiers du Storage des duos de démo
  for (const bucket of ["dog-photos", "media"] as const) {
    for (const dogId of dogIds) {
      const paths: string[] = [];
      const walk = async (prefix: string) => {
        const { data } = await db.storage.from(bucket).list(prefix, { limit: 1000 });
        for (const f of data ?? []) {
          const p = `${prefix}/${f.name}`;
          if (f.id === null) await walk(p);
          else paths.push(p);
        }
      };
      await walk(dogId);
      if (paths.length) await db.storage.from(bucket).remove(paths);
    }
  }
  const { data: demoRes } = await db.from("resources").select("id, storage_path").eq("is_demo", true);
  const resPaths = (demoRes ?? []).map((r) => r.storage_path).filter(Boolean) as string[];
  if (resPaths.length) await db.storage.from("resources").remove(resPaths);

  if (clientIds.length) {
    must(await db.from("notification_log").delete().in("recipient", clientIds.map((c) => `client:${c}`)), "journal push");
    must(await db.from("clients").delete().in("id", clientIds), "clients");
  }
  must(await db.from("resources").delete().eq("is_demo", true), "resources");
  must(await db.from("templates").delete().eq("is_demo", true), "templates");
  must(await db.from("exercise_templates").delete().eq("is_demo", true), "modèles d'exercices de démo");
  if (process.argv.includes("--examples")) {
    must(await db.from("exercise_templates").delete().in("id", Object.values(EXAMPLE_IDS)), "modèles d'exemple");
    console.log("Modèles « exemple à adapter » supprimés.");
  }
  must(await db.from("places").delete().eq("is_demo", true), "places");
  must(await db.from("notification_log").delete().like("recipient", `%@${DEMO_DOMAIN}`), "notification_log");

  // Comptes Auth de démo
  let page = 1;
  for (;;) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 200 });
    const users = data?.users ?? [];
    for (const u of users) {
      if (u.email?.endsWith(`@${DEMO_DOMAIN}`)) await db.auth.admin.deleteUser(u.id);
    }
    if (users.length < 200) break;
    page++;
  }
  const e2e = await cleanupE2E(db);
  must(await db.from("contact_requests").delete().eq("is_demo", true), "demandes de contact de démo");
  console.log(`Purge terminée (${clientIds.length} client(s), ${dogIds.length} duo(s), ${e2e.clients} reste(s) de tests e2e).`);
}

// ---------------------------------------------------------------------------
// SEED
// ---------------------------------------------------------------------------
async function createUser(email: string, name: string) {
  const res = await db.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  return must(res, `auth ${email}`).user!;
}

function resizedPhoto(src: string): Buffer {
  const dir = mkdtempSync(path.join(tmpdir(), "nl-seed-"));
  const out = path.join(dir, "photo.jpg");
  try {
    execFileSync("sips", ["-Z", "1200", src, "--out", out], { stdio: "ignore" });
    return readFileSync(out);
  } catch {
    return readFileSync(src);
  }
}

async function demoPdf(title: string, lines: string[]): Promise<Buffer> {
  const s = StyleSheet.create({
    page: { padding: 48, backgroundColor: "#fbfaf4", fontSize: 12, color: "#1c2018" },
    brand: { fontSize: 10, color: "#6b7a44", letterSpacing: 2, marginBottom: 24 },
    h1: { fontSize: 24, marginBottom: 16 },
    card: { backgroundColor: "#f1ecdc", borderRadius: 12, padding: 16, marginBottom: 10 },
    p: { lineHeight: 1.6 },
  });
  const doc = React.createElement(
    Document,
    { title },
    React.createElement(
      Page,
      { size: "A4", style: s.page },
      React.createElement(Text, { style: s.brand }, "NOVA LIEN · FICHE EXERCICE"),
      React.createElement(Text, { style: s.h1 }, title),
      ...lines.map((l, i) => React.createElement(View, { key: i, style: s.card }, React.createElement(Text, { style: s.p }, l))),
    ),
  );
  return renderToBuffer(doc);
}

/** Petite vidéo de démonstration (4 s) fabriquée à partir d'une photo, si ffmpeg est installé. */
function makeDemoVideo(src: string): Buffer | null {
  const dir = mkdtempSync(path.join(tmpdir(), "nl-seed-video-"));
  const out = path.join(dir, "demo.mp4");
  try {
    execFileSync(
      "ffmpeg",
      ["-y", "-loop", "1", "-i", src, "-t", "4", "-vf", "scale=960:-2,zoompan=z='min(zoom+0.0015,1.2)':d=100:s=960x640,format=yuv420p", "-r", "25", "-c:v", "libx264", "-preset", "veryfast", "-crf", "30", "-movflags", "+faststart", out],
      { stdio: "ignore" },
    );
    return readFileSync(out);
  } catch {
    console.warn("ffmpeg indisponible : pas de vidéo de démonstration (les photos suffisent).");
    return null;
  }
}

/** Petit générateur pseudo-aléatoire déterministe (données de démo reproductibles). */
function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

type LogRow = Database["public"]["Tables"]["exercise_logs"]["Insert"];

/**
 * Nala : 3 exercices actifs de types différents (2 fois par jour, 3 fois par semaine,
 * en situation), 3 semaines d'historique avec ressentis, une pause de 2 jours,
 * un blocage avec réponse d'Amandine, une demande de niveau en attente, une vidéo
 * envoyée par la cliente, un exercice terminé, des jalons (dont des passages de niveau).
 */
async function seedNalaExercises(p: { dogId: string; userId: string; adminId: string; r1: string; r2: string; r3: string; today: string; at: (o: number, hm: string) => string; resRappel: string; resLaisse: string }) {
  const { dogId, userId, today, at } = p;
  const d = (o: number) => addDays(today, o);
  const rand = rng(42);
  const pause = { start: d(-11), end: d(-10) };
  const inPause = (day: string) => day >= pause.start && day <= pause.end;

  const rows = must(
    await db
      .from("duo_exercises")
      .insert([
        {
          dog_id: dogId, template_id: EXAMPLE_IDS.focus, title: "Le regard offert", category: "Focus", frequency_type: "daily", frequency_target: 3, duration_minutes: 3,
          current_level: 2, status: "done", start_date: d(-21), end_date: d(-12), closed_at: at(-12, "20:00"),
          instructions: "Récompensez chaque regard spontané de Nala vers vous, sans l'appeler.", created_at: at(-21, "19:00"),
        },
        {
          dog_id: dogId, template_id: EXAMPLE_IDS.rappel, title: "Le rappel du quotidien", category: "Rappel", frequency_type: "daily", frequency_target: 2, duration_minutes: 5,
          current_level: 2, status: "active", start_date: d(-21), resource_id: p.resRappel,
          instructions: "Au jardin pour l'instant. Gardez le fromage pour cet exercice uniquement.", created_at: at(-21, "19:05"),
        },
        {
          dog_id: dogId, template_id: EXAMPLE_IDS.laisse, report_id: p.r1, title: "Marche en laisse détendue", category: "Marche en laisse", frequency_type: "weekly", frequency_target: 3, duration_minutes: 10,
          current_level: 1, status: "active", start_date: d(-14), resource_id: p.resLaisse,
          instructions: "Rue des Godrans, le matin avant 9 h, quand il y a peu de monde.", position: 1,
        },
        {
          dog_id: dogId, template_id: EXAMPLE_IDS.sonnette, report_id: p.r2, title: "Gestion de la sonnette", category: "Gestion du stress", frequency_type: "situation", frequency_target: 1,
          current_level: 1, status: "active", start_date: d(-7),
          instructions: "Commencez avec la sonnette enregistrée sur votre téléphone, volume bas.", position: 1,
        },
        { dog_id: dogId, report_id: p.r3, title: "Rappel avec distraction", instructions: "BROUILLON : à préciser avant publication.", frequency_type: "daily", frequency_target: 1, position: 1, start_date: d(-1) },
      ], { defaultToNull: false })
      .select("id, title"),
    "exercices Nala",
  );
  const id = (t: string) => rows.find((r) => r.title === t)!.id;
  const [regard, rappel, laisse, sonnette] = ["Le regard offert", "Le rappel du quotidien", "Marche en laisse détendue", "Gestion de la sonnette"].map(id);
  const who = () => (rand() < 0.6 ? "Camille" : rand() < 0.75 ? "Thomas" : "Léo");
  const logs: LogRow[] = [];
  const push = (exercise_id: string, day: string, slot: number, extra: Partial<LogRow> = {}) =>
    logs.push({ exercise_id, dog_id: dogId, day, slot, created_by: userId, created_at: parisToUtc(day, slot === 1 ? "08:30" : "18:45").toISOString(), ...extra });

  // Regard : J-21 à J-12 (terminé), 2 à 3 fois par jour.
  for (let o = -21; o <= -12; o++) {
    const day = d(o);
    if (o === -17 || inPause(day)) continue;
    const n = o < -18 ? 2 : 3;
    for (let sl = 1; sl <= n; sl++) push(regard, day, sl, { feeling: sl === 1 ? (o < -18 ? "mixed" : "easy") : null, done_by: sl === 1 ? "Camille" : who() });
  }
  // Rappel : 2 fois par jour, de difficile à facile ; pause J-11 / J-10 ; aujourd'hui 1 sur 2.
  const notesRappel: Record<number, string> = {
    [-20]: "Le chat est passé au milieu, elle a quand même tourné la tête.",
    [-16]: "Thomas a réussi trois rappels d'affilée au jardin, elle était ravie.",
    [-9]: "Premier rappel parfait malgré le voisin dans son jardin !",
    [-4]: "Elle revient même quand elle renifle la haie.",
  };
  for (let o = -21; o <= 0; o++) {
    const day = d(o);
    if (inPause(day) || o === -15) continue;
    const feeling = o < -16 ? "hard" : o < -9 ? "mixed" : "easy";
    push(rappel, day, 1, { feeling, note: notesRappel[o] ?? null, done_by: o === -16 ? "Thomas" : who(), source: o % 5 === 0 ? "guided" : "check" });
    if (o < 0 && o !== -18 && o !== -13) push(rappel, day, 2, { feeling: o < -12 ? "mixed" : "easy", done_by: rand() < 0.5 ? "Thomas" : "Camille" });
  }
  // Marche en laisse : 3 fois par semaine sur des jours choisis.
  for (const o of [-13, -12, -8, -6, -4, -2]) {
    push(laisse, d(o), 1, { feeling: o < -7 ? "mixed" : "easy", source: "walk", done_by: o === -6 ? "Léo" : "Camille", note: o === -2 ? "Toute la rue sans tirer, même devant la boulangerie." : null });
  }
  // Sonnette : en situation, plusieurs fois certains jours.
  const sit: [number, string, string | null][] = [
    [-6, "hard", "Aboiements pendant une bonne minute avant de pouvoir aller sur le tapis."],
    [-5, "hard", null],
    [-3, "mixed", "Elle est allée sur le tapis mais s'est relevée à l'ouverture."],
    [-2, "mixed", null],
    [-2, "easy", null],
    [-1, "easy", "Le livreur ! Elle est restée sur son tapis, je n'en revenais pas."],
  ];
  const slotCount: Record<string, number> = {};
  for (const [o, feeling, note] of sit) {
    const day = d(o);
    slotCount[day] = (slotCount[day] ?? 0) + 1;
    push(sonnette, day, slotCount[day], { feeling, note, source: "situation", done_by: "Camille" });
  }
  must(await db.from("exercise_logs").insert(logs, { defaultToNull: false }), "journal Nala");

  // Jours choisis pour la marche : aujourd'hui, J+2, J+4 (la démo montre toujours l'exercice du jour).
  const wd = isoWeekday(today);
  must(await db.from("exercise_day_plans").insert({ exercise_id: laisse, dog_id: dogId, weekdays: [wd, ((wd + 1) % 7) + 1, ((wd + 3) % 7) + 1].sort() }), "jours marche");

  // Pause de 2 jours (chienne malade)
  must(await db.from("duo_pauses").insert({ dog_id: dogId, start_date: pause.start, end_date: pause.end, reason: "Chien malade", created_by: userId, created_at: at(-12, "21:00") }), "pause");

  // Blocage avec réponse d'Amandine (sonnette)
  const blocked = must(
    await db.from("exercise_threads").insert({ exercise_id: sonnette, dog_id: dogId, kind: "blocked", status: "answered", admin_read_at: at(-4, "08:10"), client_read_at: at(-4, "12:00"), created_by: userId, created_at: at(-5, "19:30") }).select("id").single(),
    "blocage",
  );
  must(
    await db.from("exercise_messages").insert([
      { thread_id: blocked.id, dog_id: dogId, author_role: "client", author_id: userId, body: "Dès que la sonnette retentit, elle file à la porte en aboyant et ne regarde même plus les friandises.", created_at: at(-5, "19:30") },
      { thread_id: blocked.id, dog_id: dogId, author_role: "admin", author_id: p.adminId, body: "Merci Camille, c'est très clair. On baisse le volume : sonnette enregistrée tout bas, depuis le salon, et vous récompensez dès qu'elle tourne la tête vers le tapis. On en reparle à la séance.", created_at: at(-4, "08:12") },
    ]),
    "messages blocage",
  );

  // Vidéo envoyée par la cliente (« Montrer à Amandine ») sur la marche en laisse
  const clip = makeDemoVideo(path.join(process.cwd(), "public/puppy-training.jpg"));
  const clipPath = `${dogId}/exercises/demo-marche.${clip ? "mp4" : "jpg"}`;
  must(
    await db.storage.from("media").upload(clipPath, clip ?? resizedPhoto(path.join(process.cwd(), "public/puppy-training.jpg")), { contentType: clip ? "video/mp4" : "image/jpeg", upsert: true }),
    "vidéo cliente",
  );
  const show = must(
    await db.from("exercise_threads").insert({ exercise_id: laisse, dog_id: dogId, kind: "show", status: "open", created_by: userId, created_at: at(-2, "09:20") }).select("id").single(),
    "vidéo à montrer",
  );
  must(
    await db.from("exercise_messages").insert({ thread_id: show.id, dog_id: dogId, author_role: "client", author_id: userId, body: "Ce matin dans notre rue : est-ce que je récompense au bon moment ?", media_path: clipPath, media_kind: clip ? "video" : "image", created_at: at(-2, "09:20") }),
    "message vidéo",
  );

  // Demande de passage de niveau en attente (marche en laisse)
  const req = must(
    await db.from("exercise_threads").insert({ exercise_id: laisse, dog_id: dogId, kind: "level_request", status: "open", created_by: userId, created_at: at(-1, "20:15") }).select("id").single(),
    "demande de niveau",
  );
  must(
    await db.from("exercise_messages").insert({ thread_id: req.id, dog_id: dogId, author_role: "client", author_id: userId, body: "Elle marche sans tirer sur tout le trajet du matin depuis une semaine. On peut essayer le quartier plus animé ?", created_at: at(-1, "20:15") }),
    "message demande",
  );

  // Jalons : passages de niveau validés par Amandine + jalons automatiques
  must(
    await db.from("milestones").insert([
      { dog_id: dogId, exercise_id: regard, day: d(-14), kind: "level", title: "Nouveau niveau : Le regard offert", description: "Niveau 2 : extérieur calme, validé par Amandine." },
      { dog_id: dogId, exercise_id: rappel, day: d(-7), kind: "level", title: "Nouveau niveau : Le rappel du quotidien", description: "Niveau 2 : au jardin, validé par Amandine." },
    ]),
    "jalons de niveau",
  );
  const titles = Object.fromEntries(rows.map((r) => [r.id, r.title]));
  const auto = exerciseMilestones({ logs: logs.map((l) => ({ exercise_id: l.exercise_id, day: l.day, slot: l.slot ?? 1, feeling: l.feeling ?? null, created_at: l.created_at ?? undefined })), titles, pauses: [{ start_date: pause.start, end_date: pause.end }] });
  must(
    await db.from("milestones").upsert(
      auto.map((m) => ({ dog_id: dogId, day: m.day, title: m.title, description: m.description, kind: "auto", auto_key: m.key, exercise_id: m.exerciseId ?? null })),
      { onConflict: "dog_id,auto_key", ignoreDuplicates: true },
    ),
    "jalons automatiques",
  );

  // Historique des changements (niveau du rappel validé à la séance 2)
  must(
    await db.from("duo_exercise_changes").insert([
      { exercise_id: rappel, dog_id: dogId, field: "current_level", old_value: 1, new_value: 2, actor: p.adminId, created_at: at(-7, "11:40") },
      { exercise_id: regard, dog_id: dogId, field: "status", old_value: "active", new_value: "done", actor: p.adminId, created_at: at(-12, "20:00") },
    ]),
    "historique exercices",
  );
}

/**
 * Données de démo des retouches : client tout neuf (Julien), paiements, catalogue,
 * notifications, demandes (correction, annulation, contact), réévaluations de charge
 * mentale, favoris, fiche rédigée en ligne.
 */
async function seedRetouches(p: {
  camilleId: string;
  nalaId: string;
  camilleUserId: string;
  adminId: string;
  sophieId: string;
  osloId: string;
  pkgId: string;
  today: string;
  at: (o: number, hm: string) => string;
  appts: { id: string; starts_at: string; status: string; type: string }[];
  r2: string;
  resWhy: string;
  resLaisse: string;
  b1Id: string;
}) {
  const { at, today } = p;
  // Paiements et catalogue
  const { data: cat } = await db.from("service_catalog").select("id").eq("kind", "forfait").eq("sessions_count", 5).maybeSingle();
  must(await db.from("packages").update({ payment_status: "paid", paid_at: addDays(today, -21), payment_method: "transfer", catalog_id: cat?.id ?? null }).eq("id", p.pkgId), "paiement forfait Camille");
  const bilan = p.appts.find((a) => a.type === "bilan");
  if (bilan) must(await db.from("appointments").update({ price_cents: 5000, payment_status: "paid", paid_at: addDays(today, -22), payment_method: "card" }).eq("id", bilan.id), "paiement bilan");

  // Réévaluations de la charge mentale (Réactivité : 8 au bilan, 5 il y a 9 jours ; Laisse : 6, puis 4 avant-hier)
  const { data: probs } = await db.from("duo_problems").select("id, problem").eq("dog_id", p.nalaId);
  const reac = probs?.find((x) => x.problem.startsWith("Réactivité"));
  const laisse = probs?.find((x) => x.problem === "Tire en laisse");
  must(
    await db.from("problem_checkins").insert([
      ...(reac ? [{ problem_id: reac.id, dog_id: p.nalaId, value: 6, created_by: p.camilleUserId, created_at: at(-16, "21:00") }, { problem_id: reac.id, dog_id: p.nalaId, value: 5, created_by: p.camilleUserId, created_at: at(-9, "21:00") }] : []),
      ...(laisse ? [{ problem_id: laisse.id, dog_id: p.nalaId, value: 4, created_by: p.camilleUserId, created_at: at(-2, "20:30") }] : []),
    ]),
    "réévaluations",
  );

  // Notifications de la cloche (2 non lues)
  must(
    await db.from("client_notifications").insert([
      { client_id: p.camilleId, dog_id: p.nalaId, kind: "report_published", title: "Compte rendu de la séance 2/5 disponible", body: "Le carnet de Nala s'est enrichi, avec vos exercices jusqu'à la prochaine fois.", url: `/espace-client/seances/${p.r2}`, section: "seances", created_at: at(-6, "20:00"), read_at: at(-6, "21:10") },
      { client_id: p.camilleId, dog_id: p.nalaId, kind: "level_validated", title: "Nouveau niveau validé", body: "Le rappel du quotidien : niveau 2, au jardin. Bravo à vous deux !", url: "/espace-client/exercices", section: "exercices", created_at: at(-7, "12:00"), read_at: at(-7, "18:00") },
      { client_id: p.camilleId, dog_id: p.nalaId, kind: "appointment_created", title: "Nouveau rendez-vous proposé", body: "Pouvez-vous confirmer votre présence ?", url: "/espace-client/rendez-vous", section: "rendez-vous", created_at: at(-1, "18:30") },
      { client_id: p.camilleId, dog_id: p.nalaId, kind: "resource_shared", title: "Nouvelle ressource partagée", body: "Amandine vous a partagé « Marcher en laisse détendue ».", url: `/espace-client/ressources?fiche=${p.resLaisse}`, section: "ressources", created_at: at(-1, "19:00") },
    ], { defaultToNull: false }),
    "notifications",
  );

  // Demandes vers Amandine (fil « À traiter ») : une correction de Camille, une annulation de Sophie
  const { data: sophieNext } = await db.from("appointments").select("id").eq("dog_id", p.osloId).eq("status", "confirmed").limit(1).maybeSingle();
  must(
    await db.from("client_requests").insert([
      { client_id: p.camilleId, dog_id: p.nalaId, kind: "correction", body: "Nala pèse maintenant 23 kg, et elle a été vaccinée en octobre.", created_by: p.camilleUserId, created_at: at(-2, "21:15") },
      ...(sophieNext ? [{ client_id: p.sophieId, dog_id: p.osloId, kind: "cancellation", appointment_id: sophieNext.id, body: "Oslo a un rendez-vous chez le vétérinaire ce jour-là.", availability: "Mardi ou jeudi après 17 h" }] : []),
    ], { defaultToNull: false }),
    "demandes clients",
  );

  // Favori et fiche rédigée en ligne (lue nativement sur téléphone)
  must(await db.from("resource_favorites").insert({ client_id: p.camilleId, resource_id: p.resWhy }), "favori");
  must(
    await db
      .from("resources")
      .update({
        content: [
          { type: "p", text: "Un exercice qui bloque, ce n'est pas un échec : c'est une information. Voici les causes les plus fréquentes, et quoi faire." },
          { type: "h2", text: "Trop de distractions" },
          { type: "p", text: "Revenez à un endroit plus calme, puis réaugmentez la difficulté par petites touches." },
          { type: "h2", text: "La récompense ne motive pas assez" },
          { type: "ul", items: ["Testez une friandise de plus haute valeur (fromage, poulet cuit).", "Variez : jeu, caresse, permission d'aller renifler."] },
          { type: "h2", text: "Fatigue ou stress" },
          { type: "tip", text: "Raccourcissez la séance et terminez toujours sur une réussite, même petite." },
          { type: "h2", text: "Le critère est trop élevé" },
          { type: "ol", items: ["Redécoupez l'exercice en étapes plus petites.", "Récompensez chaque petit progrès.", "Revenez au niveau précédent sans hésiter."] },
        ],
      })
      .eq("id", p.resWhy),
    "fiche en ligne",
  );

  // Demandes de contact du site (une nouvelle, une en cours)
  must(
    await db.from("contact_requests").insert([
      {
        full_name: "Claire Dumont",
        email: `claire@${DEMO_DOMAIN}`,
        phone: "06 22 33 44 55",
        address: "Talant",
        dog_name: "Mochi",
        dog_breed: "Shiba inu",
        dog_age: "1 an",
        dog_sex: "female",
        dog_neutered: false,
        services: ["reeducation"],
        message: "Mochi tire beaucoup en laisse et aboie sur les vélos. Nous aimerions être accompagnés pour retrouver des balades calmes.",
        availability: [{ date: "Lundi", timeOfDay: "evening" }, { date: "Mercredi", timeOfDay: "afternoon" }, { date: "Samedi", timeOfDay: "morning" }],
        consent_at: at(-1, "08:40"),
        created_at: at(-1, "08:40"),
        last_contact_at: at(-1, "08:40"),
        email_status: "skipped",
        is_demo: true,
      },
      {
        full_name: "Marc Petit",
        email: `marc@${DEMO_DOMAIN}`,
        phone: "07 11 22 33 44",
        address: "Chenôve",
        dog_name: "Pilou",
        dog_breed: "Croisé berger",
        dog_age: "4 mois",
        dog_sex: "male",
        dog_neutered: false,
        services: ["chiot"],
        message: "Chiot adopté il y a trois semaines, nous voulons partir sur de bonnes bases.",
        availability: [{ date: "Vendredi", timeOfDay: "morning" }],
        status: "in_progress",
        notes: "Appelé le 26/11, rappel prévu en début de semaine.",
        consent_at: at(-4, "12:00"),
        created_at: at(-4, "12:00"),
        last_contact_at: at(-2, "10:00"),
        email_status: "skipped",
        is_demo: true,
      },
    ], { defaultToNull: false }),
    "demandes de contact",
  );

  // ======================= Client C : Julien & Ulysse (tout neuf) =========================
  const julienUser = await createUser(`julien@${DEMO_DOMAIN}`, "Julien");
  const julien = must(
    await db
      .from("clients")
      .insert({ first_name: "Julien", last_name: "Lefèvre", email: `julien@${DEMO_DOMAIN}`, phone: "07 98 76 54 32", address: "5 avenue Victor Hugo, 21000 Dijon", bilan_date: addDays(today, -3), invited_at: at(-1, "18:00"), is_demo: true })
      .select()
      .single(),
    "client Julien",
  );
  must(await db.from("profiles").upsert({ id: julienUser.id, role: "client", client_id: julien.id, display_name: "Julien" }), "profil Julien");
  const ulysse = must(await db.from("dogs").insert({ client_id: julien.id, name: "Ulysse", sex: "male", breed: "Golden retriever", age_text: "2 ans" }).select().single(), "Ulysse");
  must(await db.from("duo_objectives").insert({ dog_id: ulysse.id }), "objectifs Ulysse");
  must(
    await db.from("appointments").insert({ dog_id: ulysse.id, starts_at: at(-3, "18:00"), duration_min: 90, type: "bilan", status: "done", place_kind: "client_home", place_label: "À votre domicile", price_cents: 5000, payment_status: "pending" }),
    "bilan Ulysse",
  );
}

async function seed() {
  await purge();
  console.log("Création des données de démo…");
  const today = parisYmd();
  const at = (offset: number, hm: string) => parisToUtc(addDays(today, offset), hm).toISOString();

  // Comptes ------------------------------------------------------------------
  const adminUser = await createUser(`admin-demo@${DEMO_DOMAIN}`, "Amandine (démo)");
  must(await db.from("profiles").upsert({ id: adminUser.id, role: "admin", display_name: "Amandine" }), "profil admin");

  // Réglages -----------------------------------------------------------------
  must(
    await db.from("settings").update({ google_review_url: GOOGLE_REVIEW_URL }).eq("id", 1),
    "settings",
  );

  // Lieux --------------------------------------------------------------------
  const places = must(
    await db
      .from("places")
      .insert([
        {
          name: "Terrain clos chez Valérie",
          kind: "enclosed",
          address: "40 Rue du Puits de Bois, 21121 Ahuy",
          gps_url: "https://maps.google.com/?q=40+Rue+du+Puits+de+Bois+21121+Ahuy",
          instructions: "Se garer devant le portail vert, je viens vous chercher.",
          is_demo: true,
        },
        {
          name: "Parc de la Colombière",
          kind: "public",
          address: "Allée Henri IV, 21000 Dijon",
          gps_url: "https://maps.google.com/?q=Parc+de+la+Colombiere+Dijon",
          instructions: "Rendez-vous à l'entrée principale, côté allée Henri IV.",
          is_demo: true,
        },
      ], { defaultToNull: false })
      .select(),
    "places",
  );

  // Ressources (PDF générés) -------------------------------------------------
  const resDefs = [
    {
      title: "Le rappel du quotidien",
      category: "Rappel",
      description: "Construire un rappel joyeux et fiable, pas à pas.",
      lines: [
        "1. Choisissez un mot de rappel unique, prononcé d'une voix enjouée.",
        "2. Commencez à la maison, sans distraction, à deux mètres.",
        "3. Récompensez à chaque retour avec une friandise de haute valeur.",
        "4. Augmentez la distance avant d'augmenter les distractions.",
      ],
      troubleshooting: false,
    },
    {
      title: "Pourquoi ça ne fonctionne pas ?",
      category: "Comprendre",
      description: "Les raisons les plus fréquentes quand un exercice bloque, et quoi faire.",
      lines: [
        "Trop de distractions : revenez à un environnement plus calme.",
        "Récompense pas assez motivante : testez une friandise de plus haute valeur.",
        "Fatigue ou stress : raccourcissez la séance, terminez sur une réussite.",
        "Critère trop élevé : redécoupez l'exercice en plus petites étapes.",
      ],
      troubleshooting: true,
    },
    {
      title: "Marcher en laisse détendue",
      category: "Marche en laisse",
      description: "Les bases d'une balade agréable pour vous deux.",
      lines: [
        "Arrêtez-vous dès que la laisse se tend, repartez quand elle se détend.",
        "Récompensez votre chien quand il marche à vos côtés.",
        "Variez le rythme et les directions pour garder son attention.",
      ],
      troubleshooting: false,
    },
  ];
  const resources: { id: string; title: string }[] = [];
  for (const r of resDefs) {
    const pdf = await demoPdf(r.title, r.lines);
    const p = `demo/${r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
    must(await db.storage.from("resources").upload(p, pdf, { contentType: "application/pdf", upsert: true }), `pdf ${r.title}`);
    const row = must(
      await db
        .from("resources")
        .insert({
          title: r.title,
          category: r.category,
          description: r.description,
          kind: "pdf",
          storage_path: p,
          visibility: "all",
          is_troubleshooting: r.troubleshooting,
          is_demo: true,
        })
        .select("id, title")
        .single(),
      "resource",
    );
    resources.push(row);
  }
  const [resRappel, resWhy, resLaisse] = resources;

  // Médias de démonstration (vidéo générée à partir d'une photo, et photo) ---
  const demoImg = resizedPhoto(path.join(process.cwd(), "public/puppy-training.jpg"));
  must(await db.storage.from("resources").upload("demo/demo-rappel.jpg", demoImg, { contentType: "image/jpeg", upsert: true }), "photo démo");
  const demoVideo = makeDemoVideo(path.join(process.cwd(), "public/puppy-training.jpg"));
  const mediaRes = must(
    await db
      .from("resources")
      .insert([
        { title: "Photo : la bonne distance pour le rappel", category: "Rappel", kind: "image", storage_path: "demo/demo-rappel.jpg", visibility: "selected", is_demo: true },
        ...(demoVideo ? [{ title: "Vidéo : le rappel en 4 secondes (démonstration)", category: "Rappel", kind: "video", storage_path: "demo/demo-rappel.mp4", visibility: "selected", is_demo: true }] : []),
      ])
      .select("id, kind"),
    "médias démo",
  );
  if (demoVideo) must(await db.storage.from("resources").upload("demo/demo-rappel.mp4", demoVideo, { contentType: "video/mp4", upsert: true }), "vidéo démo");
  await seedExampleTemplates(db, {
    rappel: [...mediaRes.filter((m) => m.kind === "video").map((m) => m.id), ...mediaRes.filter((m) => m.kind === "image").map((m) => m.id), resRappel.id],
    laisse: [resLaisse.id],
  });

  // Phrases types ------------------------------------------------------------
  must(
    await db.from("templates").insert([
      { kind: "phrase", section: "wins", title: "Bonne gestion de la frustration", body: "Votre chien a su patienter avant de recevoir sa récompense : une vraie progression dans la gestion de sa frustration.", position: 1, is_demo: true },
      { kind: "phrase", section: "vigilance", title: "Éviter les rencontres frontales", body: "Pour l'instant, évitez les rencontres frontales avec d'autres chiens en laisse : privilégiez les courbes et la distance.", position: 1, is_demo: true },
      { kind: "phrase", section: "observations", title: "Stress en début de séance", body: "Signaux d'apaisement fréquents en début de séance (léchage de babines, bâillements), qui diminuent après dix minutes.", position: 1, is_demo: true },
      { kind: "phrase", section: "goal", title: "Rappel en extérieur", body: "Poser les bases d'un rappel fiable dans un environnement peu stimulant.", position: 1, is_demo: true },
      { kind: "phrase", section: "context", title: "Mauvaise nuit", body: "Nuit agitée la veille, chien un peu fatigué à l'arrivée.", position: 1, is_demo: true },
    ], { defaultToNull: false }),
    "templates",
  );

  // ======================= Client A : Camille & Nala ========================
  const camilleUser = await createUser(`camille@${DEMO_DOMAIN}`, "Camille");
  const camille = must(
    await db
      .from("clients")
      .insert({
        first_name: "Camille",
        last_name: "Martin",
        email: `camille@${DEMO_DOMAIN}`,
        phone: "06 12 34 56 78",
        address: "12 rue des Godrans, 21000 Dijon",
        housing: "Maison avec jardin",
        household: "Deux adultes, une fille de 8 ans, un chat (Pixel).",
        daily_caregiver: "Camille principalement, son conjoint le soir.",
        first_dog: true,
        discovery_source: "Instagram",
        previous_educator: "Non",
        recent_changes: "Déménagement il y a six mois.",
        bilan_date: addDays(today, -22),
        invited_at: at(-20, "18:00"),
        activated_at: at(-19, "20:30"),
        is_demo: true,
      })
      .select()
      .single(),
    "client Camille",
  );
  must(await db.from("profiles").upsert({ id: camilleUser.id, role: "client", client_id: camille.id, display_name: "Camille" }), "profil Camille");
  must(
    await db.from("client_preferences").insert({
      client_id: camille.id,
      notify_email: true,
      rgpd_consent_at: at(-19, "20:31"),
      rgpd_consent_version: "2026-11",
      onboarded_at: at(-19, "20:32"),
      tour_done_at: at(-19, "20:35"),
      resources_seen_at: at(-3, "20:00"),
    }),
    "prefs Camille",
  );

  const nala = must(
    await db
      .from("dogs")
      .insert({
        client_id: camille.id,
        name: "Nala",
        sex: "female",
        sterilized: true,
        breed: "Croisée staffy",
        birth_date: "2023-04-12",
        age_text: "3 ans et demi",
        adoption_age: "8 mois",
        weight: "22 kg",
        health: "Rien à signaler. Légère allergie au poulet.",
        vet: "Clinique vétérinaire du Parc, Dijon",
        dislikes: "Les trottinettes, les manipulations des pattes.",
        likes: "Les balles qui couinent, le fromage, les grattouilles derrière les oreilles et les siestes au soleil.",
        vet_phone: "03 80 00 00 00",
        development: { origin: "refuge", mother: "Inconnu", siblings: "Inconnu" },
        life_rules: {
          meals_per_day: "2",
          food_type: "Croquettes",
          meal_duration: "Moins de 2 minutes",
          bowl_place: "Cuisine",
          needs_presence: "Non",
          human_meals_attitude: "Quémande un peu",
          greedy: "Très",
          beds_count: "2",
          bed_place: "Salon et chambre",
          sofa: "Oui",
          bed: "Non",
          forbidden_zone: "Cuisine pendant les repas",
          play_initiative: "Plutôt Nala",
          attention_requests: "Fréquentes le soir",
          toys_available: "Oui, en libre accès",
        },
        needs: {
          chewing: "Bois de café, oreilles de lapin",
          walk_gear: "Harnais en Y et laisse de 2 m",
          gear_behavior: "Très excitée à la vue du harnais",
          walk_frequency: "3 fois par jour",
          walk_duration: "30 à 45 minutes",
          walk_environment: "urbain",
          alone_time: "4 heures en semaine",
          sport: "Aucun",
        },
        basics: {
          jumps: true,
          nips: false,
          house_soiling: false,
          destruction: false,
          aggression: false,
          dog_reactions: "Aboie et tire vers les chiens croisés en laisse.",
          invisible_barriers: "Pas encore travaillées",
          focus: "Fragile en extérieur",
          self_control: "En construction",
          bite_attempts: false,
          other: "",
        },
        vet_check_needed: false,
        household_members: ["Camille", "Thomas", "Léo"],
      })
      .select()
      .single(),
    "Nala",
  );

  const nalaPhoto = resizedPhoto(path.join(process.cwd(), "public/puppy-training.jpg"));
  const nalaPhotoPath = `${nala.id}/profil.jpg`;
  must(await db.storage.from("dog-photos").upload(nalaPhotoPath, nalaPhoto, { contentType: "image/jpeg", upsert: true }), "photo Nala");
  must(await db.from("dogs").update({ photo_path: nalaPhotoPath }).eq("id", nala.id), "photo_path Nala");

  const nalaProblems = must(
    await db.from("duo_problems").insert([
      {
        dog_id: nala.id,
        problem: "Tire en laisse",
        since: "Depuis l'adoption",
        situations: "Surtout au début des balades et à l'approche du parc.",
        actions_taken: "Changement de harnais : peu de résultats.",
        mental_load: 6,
        position: 1,
      },
      {
        dog_id: nala.id,
        problem: "Réactivité envers les chiens",
        since: "Environ un an",
        situations: "Chiens croisés en laisse, surtout de face.",
        actions_taken: "Changer de trottoir : fonctionne parfois.",
        mental_load: 8,
        position: 2,
      },
    ], { defaultToNull: false }).select("id, problem"),
    "problèmes Nala",
  );
  // « Attitude de l'humain » : notes d'Amandine, masquées au client par défaut.
  must(
    await db.from("duo_problem_private").insert([
      { problem_id: nalaProblems.find((x) => x.problem === "Tire en laisse")!.id, dog_id: nala.id, human_attitude: "Camille se crispe et raccourcit la laisse.", visible_to_client: false },
      { problem_id: nalaProblems.find((x) => x.problem === "Réactivité envers les chiens")!.id, dog_id: nala.id, human_attitude: "Appréhension, évite certaines rues.", visible_to_client: false },
    ]),
    "attitude de l'humain",
  );
  must(
    await db.from("duo_objectives").insert({
      dog_id: nala.id,
      love_text: "Sa tendresse le soir sur le canapé, et sa joie de vivre communicative.",
      three_words: "Joyeuse, câline, curieuse",
      feelings: ["inquiet", "motive"],
      priorities: ["serenite_promenade", "renforcer_relation"],
      burden: "Les balades du soir, quand il y a beaucoup de chiens dehors.",
      worries: "Qu'elle se fasse mordre ou qu'elle morde un jour.",
      expectations: ["guide_pas_a_pas", "comprendre_pourquoi", "retours_ecrits"],
      top_expectation: "guide_pas_a_pas",
      commitment: ["20_min"],
    }),
    "objectifs Nala",
  );
  must(
    await db.from("private_notes").insert({
      dog_id: nala.id,
      observations: {
        dog_attitude: "Chienne sociable avec l'humain, très démonstrative. Seuil de réactivité bas en extérieur.",
        human_attitude: "Camille très impliquée, un peu anxieuse, tend à anticiper les croisements.",
        expectations: "Retrouver des balades sereines.",
        hypotheses: "Frustration en laisse plus que peur. À confirmer en séance extérieure.",
        attention_points: "Ne pas surcharger de consignes : préférer deux exercices bien faits.",
      },
      free_text: "Duo motivé, très bon pronostic si la régularité tient.",
    }),
    "notes privées Nala",
  );

  const pkg = must(
    await db
      .from("packages")
      .insert({
        dog_id: nala.id,
        title: "Forfait Accompagnement, 5 séances",
        purchase_date: addDays(today, -21),
        sessions_count: 5,
        amount_cents: 23800,
        payment_method: "transfer",
      })
      .select()
      .single(),
    "forfait Nala",
  );

  const valerie = places[0];
  const parc = places[1];
  const apptRows = must(
    await db
      .from("appointments")
      .insert([
        { dog_id: nala.id, starts_at: at(-21, "10:00"), duration_min: 90, type: "bilan", status: "done", place_kind: "client_home", place_label: "À votre domicile", place_address: "12 rue des Godrans, 21000 Dijon" },
        { dog_id: nala.id, package_id: pkg.id, starts_at: at(-14, "10:00"), type: "suivi", status: "done", place_id: valerie.id, place_kind: "enclosed", place_label: valerie.name, place_address: valerie.address, gps_url: valerie.gps_url, equipment: ["laisse", "longe", "friandises"] },
        { dog_id: nala.id, package_id: pkg.id, starts_at: at(-7, "10:00"), type: "exterieur", status: "done", place_id: parc.id, place_kind: "public", place_label: parc.name, place_address: parc.address, gps_url: parc.gps_url, equipment: ["harnais", "laisse", "friandises"] },
        { dog_id: nala.id, package_id: pkg.id, starts_at: at(-1, "10:00"), type: "suivi", status: "done", place_id: valerie.id, place_kind: "enclosed", place_label: valerie.name, place_address: valerie.address, gps_url: valerie.gps_url, equipment: ["longe", "friandises"] },
        {
          dog_id: nala.id, package_id: pkg.id, starts_at: at(5, "10:00"), type: "exterieur", status: "to_confirm", place_id: parc.id, place_kind: "public", place_label: parc.name, place_address: parc.address, gps_url: parc.gps_url,
          equipment: ["harnais", "laisse", "longe", "friandises"],
          pre_instructions: "Prévoyez des friandises de haute valeur (fromage, poulet cuit) et une petite balade calme avant la séance.",
        },
      ], { defaultToNull: false })
      .select()
      .order("starts_at"),
    "rdv Nala",
  );
  const [, s1, s2, s3, s4] = apptRows;

  const r1 = must(
    await db
      .from("session_reports")
      .insert({
        dog_id: nala.id,
        appointment_id: s1.id,
        session_number: 1,
        session_total: 5,
        session_date: s1.starts_at,
        place_label: s1.place_label,
        attendees: "Camille, Nala",
        mood_energy: 7,
        stress_level: "medium",
        context: "Arrivée un peu excitée après le trajet en voiture.",
        goal: "Poser les bases du regard et de l'attention dans un lieu calme.",
        worked_themes: ["focus", "calme"],
        worked_details: "Regard offert, jeu de la friandise cachée, retour au calme sur tapis.",
        wins: "Nala a offert son regard spontanément dès la dixième minute. Camille a trouvé le bon timing de récompense.",
        vigilance: "Éviter de répéter son nom en boucle : il doit rester une invitation agréable.",
        observations: "Bonne motivation alimentaire, fatigue mentale rapide après 20 minutes : prévoir des séances courtes.",
        equipment: "Friandises variées, tapis.",
        troubleshooting_resource_id: resWhy.id,
        next_appointment_id: s2.id,
        status: "published",
        published_at: at(-14, "19:00"),
      })
      .select()
      .single(),
    "CR 1",
  );
  const r2 = must(
    await db
      .from("session_reports")
      .insert({
        dog_id: nala.id,
        appointment_id: s2.id,
        session_number: 2,
        session_total: 5,
        session_date: s2.starts_at,
        place_label: s2.place_label,
        attendees: "Camille, son conjoint Thomas, Nala",
        mood_energy: 8,
        stress_level: "medium",
        context: "Beaucoup de passage au parc ce matin-là.",
        goal: "Garder le lien en extérieur malgré les distractions.",
        worked_themes: ["marche_en_laisse", "rappel", "rencontres"],
        worked_details: "Marche en laisse détendue avec arrêts, rappel en longe, croisements à distance avec un chien calme.",
        wins: "Trois croisements réussis à 15 mètres sans aboiement. Thomas a repris l'exercice de marche avec beaucoup de justesse.",
        vigilance: "Pas de rencontre frontale pour l'instant. Si Nala se fige, augmentez la distance avant de récompenser.",
        observations: "Nala reste à l'écoute tant que la distance est respectée. Le seuil se situe autour de 12 mètres.",
        equipment: "Harnais en Y, longe de 5 m, friandises de haute valeur.",
        troubleshooting_resource_id: resWhy.id,
        next_appointment_id: s4.id,
        status: "published",
        published_at: at(-6, "20:00"),
      })
      .select()
      .single(),
    "CR 2",
  );
  const r3 = must(
    await db
      .from("session_reports")
      .insert({
        dog_id: nala.id,
        appointment_id: s3.id,
        session_number: 3,
        session_total: 5,
        session_date: s3.starts_at,
        place_label: s3.place_label,
        attendees: "Camille, Nala",
        mood_energy: 6,
        stress_level: "low",
        goal: "Consolider le rappel en longe dans un environnement clos.",
        worked_themes: ["rappel"],
        wins: "Rappels rapides et joyeux, même avec une balle au sol.",
        status: "draft",
      })
      .select()
      .single(),
    "CR 3 (brouillon)",
  );
  must(
    await db.from("report_private_notes").insert([
      { report_id: r1.id, content: "Camille culpabilise beaucoup : à rassurer à la prochaine séance." },
      { report_id: r2.id, content: "Proposer à Thomas de faire une séance seul avec Nala." },
      { report_id: r3.id, content: "Brouillon en cours : ajouter les devoirs avant publication." },
    ], { defaultToNull: false }),
    "notes privées séance",
  );

  await seedNalaExercises({ dogId: nala.id, userId: camilleUser.id, adminId: adminUser.id, r1: r1.id, r2: r2.id, r3: r3.id, today, at, resRappel: resRappel.id, resLaisse: resLaisse.id });

  must(
    await db.from("client_feedback").insert({
      report_id: r1.id,
      dog_id: nala.id,
      rating: 7,
      between_text: "Semaine plutôt positive, Nala adore l'exercice du regard.",
      exercises_done: "Le regard offert, presque tous les jours.",
      difficulties: "Difficile de garder son attention quand le chat passe.",
      questions: "Peut-on utiliser sa gamelle pour l'entraînement ?",
      submitted_at: at(-9, "21:00"),
      read_by_admin_at: at(-8, "08:30"),
      updated_by: camilleUser.id,
    }),
    "retour 1",
  );

  must(
    await db.from("milestones").insert([
      { dog_id: nala.id, report_id: r1.id, day: addDays(today, -14), title: "Premier regard offert spontanément", kind: "win" },
      { dog_id: nala.id, report_id: r2.id, day: addDays(today, -7), title: "Trois croisements sereins au parc", description: "À 15 mètres, sans aboiement.", kind: "win" },
    ], { defaultToNull: false }),
    "jalons",
  );
  must(await db.from("resource_assignments").insert({ resource_id: resLaisse.id, dog_id: nala.id }), "attribution");

  must(
    await db.from("testimonials").insert({
      client_id: camille.id,
      dog_id: nala.id,
      author_name: "Camille",
      dog_name: "Nala",
      content: "Amandine nous a redonné confiance. Les comptes rendus après chaque séance sont précieux, on sait exactement quoi travailler.",
      status: "pending",
    }),
    "témoignage",
  );

  // ======================= Client B : Sophie & Oslo =========================
  const julienUser = await createUser(`sophie@${DEMO_DOMAIN}`, "Sophie");
  const julien = must(
    await db
      .from("clients")
      .insert({
        first_name: "Sophie",
        last_name: "Bernard",
        email: `sophie@${DEMO_DOMAIN}`,
        phone: "07 98 76 54 32",
        address: "5 avenue Victor Hugo, 21000 Dijon",
        housing: "Appartement",
        household: "Un adulte.",
        bilan_date: addDays(today, -10),
        invited_at: at(-2, "18:00"),
        is_demo: true,
      })
      .select()
      .single(),
    "client Sophie",
  );
  must(await db.from("profiles").upsert({ id: julienUser.id, role: "client", client_id: julien.id, display_name: "Sophie" }), "profil Sophie");
  must(
    await db.from("client_preferences").insert({ client_id: julien.id, notify_email: true, rgpd_consent_at: at(-2, "19:00"), rgpd_consent_version: "2026-11", onboarded_at: at(-2, "19:01"), tour_done_at: at(-2, "19:03") }),
    "prefs Sophie",
  );
  const oslo = must(
    await db
      .from("dogs")
      .insert({ client_id: julien.id, name: "Oslo", sex: "male", sterilized: false, breed: "Border collie", age_text: "5 mois", weight: "12 kg" })
      .select()
      .single(),
    "Oslo",
  );
  const osloPhoto = resizedPhoto(path.join(process.cwd(), "public/puppy-adoption.jpg"));
  must(await db.storage.from("dog-photos").upload(`${oslo.id}/profil.jpg`, osloPhoto, { contentType: "image/jpeg", upsert: true }), "photo Oslo");
  must(await db.from("dogs").update({ photo_path: `${oslo.id}/profil.jpg` }).eq("id", oslo.id), "photo_path Oslo");
  must(await db.from("private_notes").insert({ dog_id: oslo.id, free_text: "NOTE PRIVÉE OSLO : ne doit jamais être visible par un client." }), "notes Oslo");
  const pkgB = must(
    await db.from("packages").insert({ dog_id: oslo.id, title: "Forfait Découverte, 3 séances", sessions_count: 3, amount_cents: 15000, payment_method: "card", purchase_date: addDays(today, -10) }).select().single(),
    "forfait Oslo",
  );
  const [b1] = must(
    await db
      .from("appointments")
      .insert([
        { dog_id: oslo.id, package_id: pkgB.id, starts_at: at(-3, "14:00"), type: "suivi", status: "done", place_kind: "client_home", place_label: "À votre domicile" },
        { dog_id: oslo.id, package_id: pkgB.id, starts_at: at(8, "14:00"), type: "suivi", status: "confirmed", place_kind: "client_home", place_label: "À votre domicile", confirmed_at: at(-2, "19:00") },
      ], { defaultToNull: false })
      .select()
      .order("starts_at"),
    "rdv Oslo",
  );
  const osloReports = must(
    await db.from("session_reports").insert([
      { dog_id: oslo.id, appointment_id: b1.id, session_number: 1, session_total: 3, session_date: b1.starts_at, goal: "Apprendre la propreté et le calme à la maison.", wins: "Oslo s'est posé seul sur son tapis.", status: "published", published_at: at(-2, "18:00") },
      { dog_id: oslo.id, session_number: 2, session_total: 3, session_date: at(-1, "14:00"), goal: "BROUILLON OSLO", status: "draft" },
    ], { defaultToNull: false }).select("id, status"),
    "CR Oslo",
  );
  const osloPub = osloReports.find((r) => r.status === "published")!;
  const osloEx = must(
    await db
      .from("duo_exercises")
      .insert({ dog_id: oslo.id, report_id: osloPub.id, template_id: EXAMPLE_IDS.tapis, title: "Tapis de relaxation", category: "Calme", frequency_type: "daily", frequency_target: 1, duration_minutes: 10, current_level: 1, instructions: "EXERCICE OSLO : jamais visible par un autre client.", start_date: addDays(today, -3) })
      .select("id")
      .single(),
    "exercice Oslo",
  );
  must(await db.from("exercise_logs").insert({ exercise_id: osloEx.id, dog_id: oslo.id, day: addDays(today, -2), slot: 1, feeling: "easy", note: "NOTE OSLO", created_by: julienUser.id }), "coche Oslo");

  await seedRetouches({ camilleId: camille.id, nalaId: nala.id, camilleUserId: camilleUser.id, adminId: adminUser.id, sophieId: julien.id, osloId: oslo.id, pkgId: pkg.id, today, at, appts: apptRows, r2: r2.id, resWhy: resWhy.id, resLaisse: resLaisse.id, b1Id: b1.id });

  console.log("\nDonnées de démo créées.");
  console.log(`  Admin   : admin-demo@${DEMO_DOMAIN}`);
  console.log(`  Client A: camille@${DEMO_DOMAIN}  (Nala)`);
  console.log(`  Client B: sophie@${DEMO_DOMAIN}   (Oslo, données des tests d'isolation)`);
  console.log(`  Client C: julien@${DEMO_DOMAIN}   (Ulysse, client tout neuf : première connexion à faire)`);
  console.log(`  Mot de passe commun : ${DEMO_PASSWORD}`);
}

const mode = process.argv[2];
(mode === "purge" ? purge() : seed()).catch((e) => {
  console.error(e);
  process.exit(1);
});
