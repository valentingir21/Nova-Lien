/**
 * Seed de DÉMO (jamais en production réelle) :
 *   npm run seed:demo        crée / recrée les données de démo
 *   npm run seed:purge       supprime TOUTES les données de démo (à lancer avant la mise en prod)
 *
 * Comptes créés (mot de passe commun : DEMO_PASSWORD ci-dessous) :
 *   admin-demo@demo.novalien.fr  administratrice de démo
 *   camille@demo.novalien.fr     cliente « Camille » et sa chienne « Nala » (espace déjà activé)
 *   julien@demo.novalien.fr      second client « Julien » et « Oslo » (première connexion à faire)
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

  if (clientIds.length) must(await db.from("clients").delete().in("id", clientIds), "clients");
  must(await db.from("resources").delete().eq("is_demo", true), "resources");
  must(await db.from("templates").delete().eq("is_demo", true), "templates");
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
  console.log(`Purge terminée (${clientIds.length} client(s), ${dogIds.length} duo(s)).`);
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
    await db.from("settings").update({ google_review_url: "https://g.page/r/nova-lien-demo/review" }).eq("id", 1),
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

  // Modèles ------------------------------------------------------------------
  must(
    await db.from("templates").insert([
      { kind: "exercise", title: "Le rappel du quotidien", body: "Rappels joyeux à la maison puis au jardin, 5 répétitions maximum.", resource_id: resRappel.id, level: "Niveau 1 : maison", frequency: "2 fois par jour", duration: "5 minutes", position: 1, is_demo: true },
      { kind: "exercise", title: "Marche en laisse détendue", body: "S'arrêter dès que la laisse se tend, repartir quand elle se détend.", resource_id: resLaisse.id, level: "Niveau 1 : rue calme", frequency: "À chaque balade", duration: "10 minutes", position: 2, is_demo: true },
      { kind: "exercise", title: "Le regard offert", body: "Récompenser chaque regard spontané vers vous.", level: "Niveau 1", frequency: "3 fois par jour", duration: "3 minutes", position: 3, is_demo: true },
      { kind: "exercise", title: "Tapis de calme", body: "Associer le tapis à la détente : friandises posées calmement, sans consigne.", level: "Niveau 1", frequency: "1 fois par jour", duration: "10 minutes", position: 4, is_demo: true },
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
        bilan_date: addDays(today, -21),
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
      })
      .select()
      .single(),
    "Nala",
  );

  const nalaPhoto = resizedPhoto(path.join(process.cwd(), "public/puppy-training.jpg"));
  const nalaPhotoPath = `${nala.id}/profil.jpg`;
  must(await db.storage.from("dog-photos").upload(nalaPhotoPath, nalaPhoto, { contentType: "image/jpeg", upsert: true }), "photo Nala");
  must(await db.from("dogs").update({ photo_path: nalaPhotoPath }).eq("id", nala.id), "photo_path Nala");

  must(
    await db.from("duo_problems").insert([
      {
        dog_id: nala.id,
        problem: "Tire en laisse",
        since: "Depuis l'adoption",
        situations: "Surtout au début des balades et à l'approche du parc.",
        actions_taken: "Changement de harnais : peu de résultats.",
        human_attitude: "Camille se crispe et raccourcit la laisse.",
        mental_load: 6,
        position: 1,
      },
      {
        dog_id: nala.id,
        problem: "Réactivité envers les chiens",
        since: "Environ un an",
        situations: "Chiens croisés en laisse, surtout de face.",
        actions_taken: "Changer de trottoir : fonctionne parfois.",
        human_attitude: "Appréhension, évite certaines rues.",
        mental_load: 8,
        position: 2,
      },
    ], { defaultToNull: false }),
    "problèmes Nala",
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

  const hw = must(
    await db
      .from("homework")
      .insert([
        { report_id: r1.id, dog_id: nala.id, title: "Le regard offert", description: "Récompensez chaque regard spontané de Nala vers vous.", level: "Niveau 1 : maison", frequency: "3 fois par jour", duration: "3 minutes", start_date: addDays(today, -14), end_date: addDays(today, -8), position: 1 },
        { report_id: r2.id, dog_id: nala.id, title: "Le rappel du quotidien", description: "Rappels joyeux au jardin, puis en longe dans la rue calme.", resource_id: resRappel.id, level: "Niveau 2 : jardin", frequency: "2 fois par jour", duration: "5 minutes", start_date: addDays(today, -6), end_date: addDays(today, 5), position: 1 },
        { report_id: r2.id, dog_id: nala.id, title: "Marche en laisse détendue", description: "Arrêt dès que la laisse se tend, on repart quand elle se détend.", resource_id: resLaisse.id, level: "Niveau 1 : rue calme", frequency: "À chaque balade", duration: "10 minutes", start_date: addDays(today, -6), end_date: addDays(today, 5), position: 2 },
        { report_id: r3.id, dog_id: nala.id, title: "Rappel avec distraction", description: "Brouillon : à préciser.", position: 1 },
      ], { defaultToNull: false })
      .select()
      .order("position"),
    "devoirs",
  );
  const hwRegard = hw.find((h) => h.title === "Le regard offert")!;
  const hwRappel = hw.find((h) => h.title === "Le rappel du quotidien")!;
  const hwLaisse = hw.find((h) => h.title === "Marche en laisse détendue")!;
  const checks: Database["public"]["Tables"]["homework_checks"]["Insert"][] = [];
  for (let i = -14; i <= -8; i++) if (i !== -11) checks.push({ homework_id: hwRegard.id, dog_id: nala.id, day: addDays(today, i), checked_by: camilleUser.id });
  for (let i = -6; i <= -1; i++) checks.push({ homework_id: hwRappel.id, dog_id: nala.id, day: addDays(today, i), checked_by: camilleUser.id });
  for (const i of [-5, -3, -2, -1]) checks.push({ homework_id: hwLaisse.id, dog_id: nala.id, day: addDays(today, i), checked_by: camilleUser.id });
  must(await db.from("homework_checks").insert(checks), "coches");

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
      { dog_id: nala.id, day: addDays(today, -14), title: "Premier exercice coché", description: "Le début d'une belle routine.", kind: "auto", auto_key: "first_check" },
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

  // ======================= Client B : Julien & Oslo =========================
  const julienUser = await createUser(`julien@${DEMO_DOMAIN}`, "Julien");
  const julien = must(
    await db
      .from("clients")
      .insert({
        first_name: "Julien",
        last_name: "Bernard",
        email: `julien@${DEMO_DOMAIN}`,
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
    "client Julien",
  );
  must(await db.from("profiles").upsert({ id: julienUser.id, role: "client", client_id: julien.id, display_name: "Julien" }), "profil Julien");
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
  must(
    await db.from("session_reports").insert([
      { dog_id: oslo.id, appointment_id: b1.id, session_number: 1, session_total: 3, session_date: b1.starts_at, goal: "Apprendre la propreté et le calme à la maison.", wins: "Oslo s'est posé seul sur son tapis.", status: "published", published_at: at(-2, "18:00") },
      { dog_id: oslo.id, session_number: 2, session_total: 3, session_date: at(-1, "14:00"), goal: "BROUILLON OSLO", status: "draft" },
    ], { defaultToNull: false }),
    "CR Oslo",
  );

  console.log("\nDonnées de démo créées.");
  console.log(`  Admin   : admin-demo@${DEMO_DOMAIN}`);
  console.log(`  Client A: camille@${DEMO_DOMAIN}  (Nala)`);
  console.log(`  Client B: julien@${DEMO_DOMAIN}   (Oslo, première connexion à faire)`);
  console.log(`  Mot de passe commun : ${DEMO_PASSWORD}`);
}

const mode = process.argv[2];
(mode === "purge" ? purge() : seed()).catch((e) => {
  console.error(e);
  process.exit(1);
});
