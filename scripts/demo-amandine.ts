/**
 * Dossier de démonstration pour les tests d'Amandine : « Camille DÉMO » et « Oslo (démo) ».
 * Aucune donnée ni photo d'une vraie personne. Marqué en base (clients.is_demo, resources.is_demo) :
 * exclu des statistiques (page Activité, export des encaissements), témoignages jamais publiables.
 *
 *   npm run demo:amandine                    crée le dossier (refuse s'il existe déjà)
 *   npm run demo:amandine:supprimer          ESSAI À BLANC : liste ce qui serait supprimé, ne supprime rien
 *   npm run demo:amandine:supprimer -- --oui supprime uniquement ce dossier
 *
 * L'invitation n'est PAS envoyée : elle part depuis l'admin (bouton « Inviter ») pour tester le parcours complet.
 * La suppression retire aussi le compte de connexion créé par cette invitation (même adresse).
 *
 * Adresse de la cliente d'exemple : variable DEMO_CLIENT_EMAIL de .env.local (boîte de Valentin),
 * jamais écrite dans le dépôt, qui est public.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";
import { addDays, parisToUtc, parisYmd } from "../src/lib/domain/dates";
import { EXAMPLE_IDS } from "./seed-exercises";

const DEMO_RESOURCE_TITLE = "Bien démarrer le tapis de relaxation (démo)";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis (.env.local).");
  process.exit(1);
}
const DEMO_CLIENT_EMAIL: string = (() => {
  const email = process.env.DEMO_CLIENT_EMAIL?.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    console.error("DEMO_CLIENT_EMAIL est requis dans .env.local (adresse qui reçoit les e-mails de « Camille DÉMO »).");
    process.exit(1);
  }
  return email;
})();
const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function must<R extends { data: unknown; error: unknown }>(res: R, what: string): NonNullable<R["data"]> {
  if (res.error) {
    console.error(`Erreur (${what}) :`, res.error);
    process.exit(1);
  }
  return res.data as NonNullable<R["data"]>;
}

async function findAuthUser(email: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
}

async function listFiles(bucket: string, prefix: string): Promise<string[]> {
  const out: string[] = [];
  const { data } = await db.storage.from(bucket).list(prefix, { limit: 1000 });
  for (const f of data ?? []) {
    const p = `${prefix}/${f.name}`;
    if (f.id === null) out.push(...(await listFiles(bucket, p)));
    else out.push(p);
  }
  return out;
}

/* ------------------------------------------------------------------ SUPPRESSION */

async function remove(confirm: boolean) {
  const { data: clients } = await db.from("clients").select("id, first_name, last_name, is_demo").eq("email", DEMO_CLIENT_EMAIL);
  const demo = (clients ?? []).filter((c) => c.is_demo);
  const notDemo = (clients ?? []).filter((c) => !c.is_demo);
  if (notDemo.length) console.log(`Ignoré : ${notDemo.length} dossier(s) avec cette adresse mais NON marqué(s) démo (jamais supprimé(s) par ce script).`);
  const clientIds = demo.map((c) => c.id);
  const { data: dogs } = clientIds.length ? await db.from("dogs").select("id, name").in("client_id", clientIds) : { data: [] as { id: string; name: string }[] };
  const dogIds = (dogs ?? []).map((d) => d.id);
  const count = async (table: "appointments" | "session_reports" | "duo_exercises" | "exercise_logs" | "packages" | "testimonials" | "milestones") =>
    dogIds.length ? ((await db.from(table).select("id", { count: "exact", head: true }).in("dog_id", dogIds)).count ?? 0) : 0;
  const files: { bucket: string; path: string }[] = [];
  for (const bucket of ["dog-photos", "media"]) for (const d of dogIds) for (const p of await listFiles(bucket, d)) files.push({ bucket, path: p });
  const { data: res } = await db.from("resources").select("id, title, storage_path").eq("is_demo", true).eq("title", DEMO_RESOURCE_TITLE);
  const user = await findAuthUser(DEMO_CLIENT_EMAIL);

  console.log(confirm ? "SUPPRESSION du dossier de démonstration :" : "ESSAI À BLANC (rien n'est supprimé). Serait supprimé :");
  console.log(`  Dossier(s) client démo : ${demo.map((c) => `${c.first_name} ${c.last_name}`).join(", ") || "aucun"}`);
  console.log(`  Chien(s) : ${(dogs ?? []).map((d) => d.name).join(", ") || "aucun"}`);
  console.log(`  Rendez-vous : ${await count("appointments")}, comptes rendus : ${await count("session_reports")}, forfaits : ${await count("packages")}`);
  console.log(`  Exercices : ${await count("duo_exercises")}, coches : ${await count("exercise_logs")}, jalons : ${await count("milestones")}, témoignages : ${await count("testimonials")}`);
  console.log(`  Fichiers (photos, vidéos) : ${files.length}`);
  console.log(`  Ressource de démo : ${(res ?? []).map((r) => r.title).join(", ") || "aucune"}`);
  console.log(`  Compte de connexion de la cliente démo : ${user ? "oui" : "non (invitation pas encore envoyée)"}`);
  if (!confirm) {
    console.log("\nPour supprimer : npm run demo:amandine:supprimer -- --oui");
    return;
  }

  for (const b of ["dog-photos", "media"]) {
    const paths = files.filter((f) => f.bucket === b).map((f) => f.path);
    if (paths.length) must(await db.storage.from(b).remove(paths), `fichiers ${b}`);
  }
  if (clientIds.length) {
    must(await db.from("notification_log").delete().in("recipient", clientIds.map((c) => `client:${c}`)), "journal des notifications");
    // Tout ce qui dépend du client et du chien est supprimé en cascade (rendez-vous, comptes rendus, exercices…).
    must(await db.from("clients").delete().in("id", clientIds).eq("is_demo", true), "dossier");
  }
  must(await db.from("notification_log").delete().eq("recipient", DEMO_CLIENT_EMAIL), "journal des e-mails");
  const resPaths = (res ?? []).map((r) => r.storage_path).filter(Boolean) as string[];
  if (resPaths.length) await db.storage.from("resources").remove(resPaths);
  if (res?.length) must(await db.from("resources").delete().in("id", res.map((r) => r.id)).eq("is_demo", true), "ressource");
  if (user) {
    must(await db.from("profiles").delete().eq("id", user.id).neq("role", "admin"), "profil");
    const { error } = await db.auth.admin.deleteUser(user.id);
    if (error) throw error;
  }
  console.log("\nDossier de démonstration supprimé.");
}

/* -------------------------------------------------------------------- CRÉATION */

async function create() {
  const { data: existing } = await db.from("clients").select("id").eq("email", DEMO_CLIENT_EMAIL);
  if (existing?.length) {
    console.error("Le dossier de démonstration existe déjà. Supprimez-le d'abord (npm run demo:amandine:supprimer).");
    process.exit(1);
  }
  const today = parisYmd();
  const at = (o: number, hm: string) => parisToUtc(addDays(today, o), hm).toISOString();
  const d = (o: number) => addDays(today, o);
  const HOME = "Adresse de démonstration, 21000 Dijon";

  const client = must(
    await db
      .from("clients")
      .insert({
        first_name: "Camille",
        last_name: "DÉMO",
        email: DEMO_CLIENT_EMAIL,
        phone: "06 00 00 00 00",
        address: HOME,
        housing: "Maison avec jardin",
        household: "Deux adultes, un adolescent de 14 ans. Pas d'autre animal.",
        daily_caregiver: "Camille en semaine, toute la famille le week-end.",
        first_dog: false,
        discovery_source: "Bouche-à-oreille",
        previous_educator: "Non",
        recent_changes: "Retour au bureau trois jours par semaine depuis septembre.",
        bilan_date: d(-20),
        is_demo: true,
      })
      .select("id")
      .single(),
    "client",
  );

  const dog = must(
    await db
      .from("dogs")
      .insert({
        client_id: client.id,
        name: "Oslo (démo)",
        sex: "male",
        sterilized: true,
        breed: "Border collie",
        birth_date: "2024-05-03",
        age_text: "2 ans et demi",
        adoption_age: "10 semaines",
        weight: "18 kg",
        health: "Rien à signaler. Vaccins à jour.",
        vet: "Cabinet vétérinaire (démo), Dijon",
        likes: "Les jeux de balle, la recherche de friandises dans l'herbe, les longues balades en forêt.",
        dislikes: "Rester seul, les bruits de travaux, les vélos qui passent vite.",
        development: { origin: "elevage", mother: "Vue, calme", siblings: "Cinq chiots" },
        life_rules: {
          meals_per_day: "2",
          food_type: "Croquettes",
          meal_duration: "Moins de 2 minutes",
          bowl_place: "Cuisine",
          needs_presence: "Non",
          human_meals_attitude: "Reste à distance",
          greedy: "Moyennement",
          beds_count: "2",
          bed_place: "Salon et bureau",
          sofa: "Non",
          bed: "Non",
          forbidden_zone: "Chambres",
          play_initiative: "Plutôt Oslo",
          attention_requests: "Fréquentes en fin de journée",
          toys_available: "Oui, en libre accès",
        },
        needs: {
          chewing: "Bois de café",
          walk_gear: "Harnais en H et laisse de 2 m",
          gear_behavior: "Saute et tourne en rond au moment de partir",
          walk_frequency: "3 fois par jour",
          walk_duration: "20 minutes en semaine, 1 h 30 le week-end",
          walk_environment: "varie",
          alone_time: "6 heures, trois jours par semaine",
          sport: "Aucun",
        },
        basics: {
          jumps: true,
          nips: false,
          house_soiling: false,
          destruction: true,
          aggression: false,
          dog_reactions: "Fixe les autres chiens, se couche puis bondit vers eux.",
          invisible_barriers: "Respecte la porte d'entrée",
          focus: "Bon à la maison, fragile dehors",
          self_control: "En construction",
          bite_attempts: false,
          other: "Poursuit les vélos et les joggeurs.",
        },
        vet_check_needed: false,
        household_members: ["Camille", "Hugo", "Inès"],
      })
      .select("id")
      .single(),
    "chien",
  );

  must(
    await db.from("duo_problems").insert(
      [
        { dog_id: dog.id, problem: "Destructions quand il reste seul", since: "Septembre", situations: "Les jours de bureau, surtout l'après-midi.", actions_taken: "Jouets d'occupation : efficaces vingt minutes.", mental_load: 7, position: 1 },
        { dog_id: dog.id, problem: "Poursuite des vélos", since: "Depuis toujours", situations: "Sur la voie verte, quand un vélo arrive de derrière.", actions_taken: "Laisse courte, ce qui le frustre.", mental_load: 6, position: 2 },
      ],
      { defaultToNull: false },
    ),
    "difficultés",
  );
  must(
    await db.from("duo_objectives").insert({
      dog_id: dog.id,
      love_text: "Son intelligence, sa joie au réveil et sa façon de poser la tête sur nos genoux.",
      three_words: "Vif, attachant, curieux",
      feelings: ["fatigue", "motive"],
      priorities: ["maison_sans_stress", "serenite_promenade"],
      burden: "Rentrer du travail sans savoir ce qu'on va trouver cassé.",
      worries: "Qu'il se blesse en mâchonnant quelque chose.",
      expectations: ["guide_pas_a_pas", "comprendre_pourquoi"],
      top_expectation: "guide_pas_a_pas",
      commitment: ["20_min"],
    }),
    "objectifs",
  );
  must(
    await db.from("private_notes").insert({
      dog_id: dog.id,
      observations: {
        dog_attitude: "Chien très réceptif, besoin de dépense mentale important.",
        human_attitude: "Famille impliquée, un peu culpabilisée par les absences.",
        hypotheses: "Ennui et frustration plus qu'anxiété de séparation. À confirmer avec une vidéo.",
        attention_points: "Avancer par petites étapes sur la solitude.",
      },
      free_text: "Note privée de démonstration : jamais visible par la cliente.",
    }),
    "notes privées",
  );

  const { data: cat } = await db.from("service_catalog").select("id").eq("kind", "forfait").eq("sessions_count", 5).maybeSingle();
  const pkg = must(
    await db
      .from("packages")
      .insert({ dog_id: dog.id, title: "Forfait Accompagnement, 5 séances", purchase_date: d(-20), sessions_count: 5, amount_cents: 23800, payment_method: "transfer", payment_status: "paid", paid_at: d(-19), catalog_id: cat?.id ?? null })
      .select("id")
      .single(),
    "forfait",
  );

  const appts = must(
    await db
      .from("appointments")
      .insert(
        [
          { dog_id: dog.id, starts_at: at(-20, "10:00"), duration_min: 90, type: "bilan", status: "done", place_kind: "client_home", place_label: "À votre domicile", place_address: HOME, price_cents: 5000, payment_status: "paid", paid_at: d(-20), payment_method: "card" },
          { dog_id: dog.id, package_id: pkg.id, starts_at: at(-13, "10:00"), type: "suivi", status: "done", place_kind: "client_home", place_label: "À votre domicile", place_address: HOME, equipment: ["tapis", "friandises"] },
          { dog_id: dog.id, package_id: pkg.id, starts_at: at(-6, "17:30"), type: "exterieur", status: "done", place_kind: "public", place_label: "Voie verte (démo)", equipment: ["harnais", "longe", "friandises"] },
          {
            dog_id: dog.id, package_id: pkg.id, starts_at: at(4, "10:00"), type: "suivi", status: "to_confirm", place_kind: "client_home", place_label: "À votre domicile", place_address: HOME,
            equipment: ["tapis", "friandises", "jouet d'occupation"],
            pre_instructions: "Filmez Oslo 10 minutes seul à la maison avant la séance, si possible.",
          },
        ],
        { defaultToNull: false },
      )
      .select("id, starts_at, type")
      .order("starts_at"),
    "rendez-vous",
  );
  const [, s1, s2, next] = appts;

  // Ressource partagée (fiche rédigée en ligne, sans fichier)
  const res = must(
    await db
      .from("resources")
      .insert({
        title: DEMO_RESOURCE_TITLE,
        category: "Calme",
        description: "Les premières étapes pour apprendre à votre chien à se poser sur son tapis.",
        kind: "article",
        visibility: "selected",
        is_demo: true,
        content: [
          { type: "p", text: "Le tapis devient un lieu où il se passe de bonnes choses : on s'y pose, on souffle, on est récompensé." },
          { type: "h2", text: "Étape 1 : rendre le tapis intéressant" },
          { type: "p", text: "Posez le tapis au sol. Dès que votre chien le regarde ou pose une patte dessus, récompensez." },
          { type: "h2", text: "Étape 2 : attendre qu'il se couche" },
          { type: "ul", items: ["Ne demandez rien, attendez.", "Récompensez calmement entre ses pattes avant.", "Trois minutes suffisent."] },
          { type: "tip", text: "Terminez toujours sur une réussite, même petite." },
        ],
      })
      .select("id")
      .single(),
    "ressource",
  );
  must(await db.from("resource_assignments").insert({ resource_id: res.id, dog_id: dog.id }), "ressource partagée");

  const r1 = must(
    await db
      .from("session_reports")
      .insert({
        dog_id: dog.id, appointment_id: s1.id, session_number: 1, session_total: 5, session_date: s1.starts_at, place_label: "À votre domicile",
        attendees: "Camille, Hugo, Oslo", mood_energy: 8, stress_level: "medium",
        context: "Oslo avait peu dépensé le matin : beaucoup d'énergie en début de séance.",
        goal: "Poser les bases du calme à la maison et préparer les absences.",
        worked_themes: ["calme", "focus"],
        worked_details: "Tapis de relaxation, jeux de recherche, départs très courts sans rituel.",
        wins: "Oslo s'est posé seul sur son tapis au bout de huit minutes. Hugo a trouvé le bon rythme de récompense.",
        vigilance: "Évitez les grands au revoir : partez et revenez sans en faire un événement.",
        observations: "Chien qui apprend très vite et se lasse aussi vite : séances courtes et variées.",
        equipment: "Tapis, friandises, tapis de fouille.",
        next_appointment_id: s2.id,
        status: "published",
        published_at: at(-13, "19:00"),
      })
      .select("id")
      .single(),
    "compte rendu 1",
  );
  const r2 = must(
    await db
      .from("session_reports")
      .insert({
        dog_id: dog.id, appointment_id: s2.id, session_number: 2, session_total: 5, session_date: s2.starts_at, place_label: "Voie verte (démo)",
        attendees: "Camille, Oslo", mood_energy: 7, stress_level: "medium",
        context: "Fin de journée, passage régulier de vélos.",
        goal: "Garder l'attention d'Oslo quand un vélo approche.",
        worked_themes: ["focus", "marche_en_laisse"],
        worked_details: "Regard offert à distance de la voie, demi-tour joyeux, longe de 5 m.",
        wins: "Quatre vélos croisés à 20 mètres sans poursuite. Oslo revient vers Camille d'un simple bruit de bouche.",
        vigilance: "Pas de voie verte aux heures de pointe pour l'instant.",
        observations: "Seuil autour de 15 mètres. En dessous, Oslo se fige puis bondit.",
        equipment: "Harnais en H, longe de 5 m, friandises de haute valeur.",
        next_appointment_id: next.id,
        status: "published",
        published_at: at(-6, "20:30"),
      })
      .select("id")
      .single(),
    "compte rendu 2",
  );

  // 3 exercices, suivis sur plusieurs jours
  const ex = must(
    await db
      .from("duo_exercises")
      .insert(
        [
          { dog_id: dog.id, template_id: EXAMPLE_IDS.tapis, report_id: r1.id, title: "Le tapis de relaxation", category: "Calme", frequency_type: "daily", frequency_target: 2, duration_minutes: 5, current_level: 1, status: "active", start_date: d(-13), resource_id: res.id, instructions: "Au salon, après la balade du matin et le soir.", position: 1 },
          { dog_id: dog.id, report_id: r1.id, title: "Départs express", category: "Solitude", frequency_type: "daily", frequency_target: 3, duration_minutes: 2, current_level: 1, status: "active", start_date: d(-12), instructions: "Sortez 30 secondes, revenez sans un mot. Allongez de quelques secondes chaque jour.", position: 2 },
          { dog_id: dog.id, template_id: EXAMPLE_IDS.focus, report_id: r2.id, title: "Le regard offert, version voie verte", category: "Focus", frequency_type: "weekly", frequency_target: 3, duration_minutes: 10, current_level: 1, status: "active", start_date: d(-6), instructions: "À 20 mètres de la voie, récompensez chaque regard vers vous quand un vélo passe.", position: 1 },
        ],
        { defaultToNull: false },
      )
      .select("id, title"),
    "exercices",
  );
  const id = (t: string) => ex.find((e) => e.title === t)!.id;
  const tapis = id("Le tapis de relaxation");
  const departs = id("Départs express");
  const regard = id("Le regard offert, version voie verte");
  type LogRow = Database["public"]["Tables"]["exercise_logs"]["Insert"];
  const logs: LogRow[] = [];
  const push = (exercise_id: string, o: number, slot: number, extra: Partial<LogRow> = {}) =>
    logs.push({ exercise_id, dog_id: dog.id, day: d(o), slot, done_by: "Camille", created_at: parisToUtc(d(o), slot === 1 ? "08:15" : slot === 2 ? "19:00" : "20:30").toISOString(), ...extra });
  for (let o = -13; o <= -1; o++) {
    if (o === -9) continue; // un jour sans
    push(tapis, o, 1, { feeling: o < -8 ? "mixed" : "easy", note: o === -11 ? "Il se couche, mais se relève dès que je bouge." : o === -3 ? "Trois minutes posé, même avec la sonnette !" : null });
    if (o % 3 !== 0) push(tapis, o, 2, { done_by: o % 2 ? "Hugo" : "Inès" });
  }
  for (let o = -12; o <= -1; o++) {
    if (o === -7 || o === -2) continue;
    for (let sl = 1; sl <= (o < -6 ? 2 : 3); sl++) push(departs, o, sl, { feeling: sl === 1 ? (o < -8 ? "hard" : o < -4 ? "mixed" : "easy") : null, note: o === -5 && sl === 1 ? "Deux minutes sans pleurer, une première." : null });
  }
  for (const o of [-5, -3, -1]) push(regard, o, 1, { feeling: o === -5 ? "hard" : "mixed", source: "walk", note: o === -1 ? "Il a regardé vers moi avant de fixer le vélo." : null });
  must(await db.from("exercise_logs").insert(logs, { defaultToNull: false }), "suivi des exercices");

  must(
    await db.from("milestones").insert(
      [
        { dog_id: dog.id, report_id: r1.id, day: d(-13), title: "Premier passage sur le tapis sans aide", kind: "win" },
        { dog_id: dog.id, report_id: r2.id, day: d(-6), title: "Quatre vélos croisés sans poursuite", description: "À 20 mètres, sur la voie verte.", kind: "win" },
      ],
      { defaultToNull: false },
    ),
    "jalons",
  );

  console.log("Dossier de démonstration créé : Camille DÉMO et Oslo (démo).");
  console.log(`  Bilan, 2 séances réalisées sur 5, prochain rendez-vous le ${d(4)} (à confirmer).`);
  console.log(`  2 comptes rendus publiés, 3 exercices et ${logs.length} coches, objectifs, 1 ressource partagée.`);
  console.log("  Invitation NON envoyée : à faire depuis l'admin (fiche du dossier).");
}

const mode = process.argv[2];
(mode === "supprimer" ? remove(process.argv.includes("--oui")) : create()).catch((e) => {
  console.error(e);
  process.exit(1);
});
