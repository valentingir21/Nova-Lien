/**
 * Bibliothèque d'exercices : 5 modèles « exemple à adapter » (identifiants fixes,
 * réinsérés à l'identique à chaque seed) et données d'entraînement de démo.
 * Les exemples ne sont PAS supprimés par `seed:purge` (ils montrent à Amandine
 * ce qui est attendu) : `seed:purge -- --examples` les supprime aussi.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

type DB = SupabaseClient<Database>;

export const EXAMPLE_IDS = {
  rappel: "0e5a0001-0000-4000-8000-000000000001",
  laisse: "0e5a0001-0000-4000-8000-000000000002",
  focus: "0e5a0001-0000-4000-8000-000000000003",
  tapis: "0e5a0001-0000-4000-8000-000000000004",
  sonnette: "0e5a0001-0000-4000-8000-000000000005",
} as const;

type Level = { name: string; context: string; advance: string; back: string };
type Example = {
  id: string;
  title: string;
  category: string;
  objective: string;
  why: string;
  equipment: string[];
  setup: string;
  success: string;
  mistakes: string;
  stress: string;
  stopIf: string;
  easier: string;
  harder: string;
  type: "daily" | "weekly" | "walk" | "situation";
  target: number;
  minutes: number | null;
  steps: { body: string; tip?: string }[];
  levels: Level[];
};

export const EXAMPLES: Example[] = [
  {
    id: EXAMPLE_IDS.rappel,
    title: "Le rappel du quotidien",
    category: "Rappel",
    objective: "Que votre chien revienne vers vous avec joie, du premier coup, quand vous l'appelez.",
    why: "Un rappel fiable, c'est la liberté : des balades plus détendues pour vous deux, et la sécurité de votre chien. On le construit petit à petit, dans des lieux de plus en plus stimulants, pour que revenir soit toujours la meilleure idée.",
    equipment: ["friandises", "longe"],
    setup: "Faites une petite balade calme avant pour que votre chien ait déjà dépensé un peu d'énergie. Prévoyez des friandises de haute valeur (fromage, poulet cuit) réservées à cet exercice.",
    success: "Votre chien se retourne dès son nom et revient jusqu'à vous sans détour, 8 fois sur 10.",
    mistakes: "Rappeler pour quelque chose de désagréable (fin de balade, bain). Répéter le mot de rappel plusieurs fois. Avancer vers le chien au lieu de reculer.",
    stress: "Oreilles plaquées, queue basse, léchage de babines, bâillements répétés, refus des friandises.",
    stopIf: "Votre chien ne prend plus les friandises ou semble inquiet : faites une pause, revenez au niveau précédent la prochaine fois.",
    easier: "Rappel à deux mètres, dans une pièce calme, avec une friandise déjà dans la main.",
    harder: "Rappel pendant qu'il renifle une odeur intéressante, ou avec un autre chien au loin.",
    type: "daily",
    target: 2,
    minutes: 5,
    steps: [
      { body: "Placez-vous à quelques mètres de votre chien, quand il ne vous regarde pas.", tip: "Choisissez un moment où il est peu occupé : pas en plein jeu." },
      { body: "Dites son mot de rappel une seule fois, d'une voix joyeuse.", tip: "Toujours le même mot, réservé au rappel." },
      { body: "Reculez de deux ou trois pas en l'encourageant : votre mouvement l'attire." },
      { body: "Quand il arrive, récompensez-le près de vous, en touchant doucement son collier ou son harnais." },
      { body: "Libérez-le avec un « va jouer » : revenir ne signifie pas la fin du plaisir." },
      { body: "Recommencez cinq fois au maximum, puis terminez sur une réussite." },
    ],
    levels: [
      { name: "À la maison", context: "Pièce calme, sans distraction, à deux ou trois mètres.", advance: "Il revient 8 fois sur 10, sans hésiter, sur deux jours de suite.", back: "Il ne revient plus qu'une fois sur deux." },
      { name: "Au jardin", context: "Espace extérieur clos, quelques odeurs, distance de cinq mètres.", advance: "8 réussites sur 10, même s'il est en train de renifler.", back: "Il ignore le rappel plus de deux fois de suite." },
      { name: "Rue calme, en longe", context: "Longe de 5 à 10 mètres, rue peu passante.", advance: "Il revient sans que la longe se tende, 8 fois sur 10.", back: "Vous devez tirer sur la longe pour le faire revenir." },
      { name: "Parc", context: "Lieu ouvert avec d'autres chiens au loin, toujours en longe.", advance: "Amandine valide avec vous lors d'une séance.", back: "Il fixe les autres chiens et ne vous entend plus." },
    ],
  },
  {
    id: EXAMPLE_IDS.laisse,
    title: "Marche en laisse détendue",
    category: "Marche en laisse",
    objective: "Marcher côte à côte, laisse en forme de J, sans que personne ne tire.",
    why: "Quand la laisse est tendue, votre chien apprend que tirer fait avancer. En récompensant la laisse détendue, il comprend que rester près de vous est ce qui fait avancer la balade.",
    equipment: ["harnais", "laisse", "friandises"],
    setup: "Commencez dans une rue que votre chien connaît, à un moment calme. Laisse de 2 mètres, tenue souplement, main près du corps.",
    success: "Vous marchez 50 mètres sans que la laisse se tende, à un rythme régulier.",
    mistakes: "Tirer en arrière sur la laisse. Repartir alors que la laisse est encore tendue. Parler sans arrêt à votre chien.",
    stress: "Halètement fort sans chaleur, regard fuyant, sursauts aux bruits, tremblements.",
    stopIf: "La rue devient trop agitée pour lui (travaux, grand chien en face) : changez de trottoir ou faites demi-tour calmement.",
    easier: "Faites l'exercice dans un couloir ou au jardin, sur quelques mètres seulement.",
    harder: "Ajoutez des changements de direction et de rythme, ou passez près d'une boulangerie.",
    type: "weekly",
    target: 3,
    minutes: 10,
    steps: [
      { body: "Avancez d'un pas. Dès que la laisse se tend, arrêtez-vous et restez immobile, comme un arbre." },
      { body: "Attendez que votre chien relâche la tension (il revient vers vous ou se retourne)." },
      { body: "Dites « oui » et repartez aussitôt : c'est sa récompense.", tip: "Le « oui » marque l'instant précis de la bonne réponse." },
      { body: "Quand il marche à vos côtés, récompensez-le près de votre jambe, régulièrement." },
      { body: "Changez de direction de temps en temps, en l'invitant joyeusement à vous suivre." },
    ],
    levels: [
      { name: "Rue calme", context: "Rue connue, peu de passage.", advance: "Laisse détendue sur la plus grande partie de la balade, deux sorties de suite.", back: "Il tire dès les premiers mètres." },
      { name: "Quartier animé", context: "Passants, vélos, commerces.", advance: "Il reste près de vous en croisant des passants.", back: "Il tire vers chaque odeur ou chaque personne." },
      { name: "Croisements de chiens", context: "Chiens croisés à bonne distance, en courbe.", advance: "Il reste à l'écoute en croisant un chien à 10 mètres.", back: "Il se fige, aboie ou fixe l'autre chien." },
    ],
  },
  {
    id: EXAMPLE_IDS.focus,
    title: "Le regard offert",
    category: "Focus",
    objective: "Que votre chien vous regarde spontanément, sans que vous ayez besoin de le demander.",
    why: "Le regard, c'est le début de toute communication. Un chien qui vous consulte du regard est un chien disponible, à qui l'on peut proposer autre chose quand il est en difficulté.",
    equipment: ["friandises"],
    setup: "Gardez quelques petites friandises dans une poche. Choisissez un moment où il est calme, dans une pièce qu'il connaît.",
    success: "Il vous regarde de lui-même plusieurs fois en une minute.",
    mistakes: "Répéter son nom pour obtenir le regard. Récompenser trop tard, quand il a déjà détourné les yeux.",
    stress: "Évitement du regard, baisse de la tête, léchage répété du nez.",
    stopIf: "Il semble mal à l'aise face à votre regard : regardez plutôt son épaule et gardez une posture de côté.",
    easier: "Tenez une friandise près de vos yeux, puis récompensez le moindre coup d'œil.",
    harder: "Faites-le en extérieur, avec un passant au loin.",
    type: "daily",
    target: 3,
    minutes: 3,
    steps: [
      { body: "Restez debout ou assis, sans rien dire, une friandise en poche." },
      { body: "Dès que votre chien lève les yeux vers vous, dites « oui » et donnez la friandise." },
      { body: "Attendez le regard suivant, sans l'appeler." },
      { body: "Arrêtez après une minute, même si tout se passe bien." },
    ],
    levels: [
      { name: "Maison", context: "Pièce calme.", advance: "5 regards spontanés en une minute.", back: "Moins d'un regard par minute." },
      { name: "Extérieur calme", context: "Jardin ou parking vide.", advance: "3 regards spontanés en une minute.", back: "Il ne vous regarde plus du tout." },
    ],
  },
  {
    id: EXAMPLE_IDS.tapis,
    title: "Tapis de relaxation",
    category: "Calme",
    objective: "Que le tapis devienne pour votre chien un endroit où se poser et se détendre.",
    why: "Un chien qui sait se poser seul gère mieux les moments d'excitation (visites, repas, retour de balade). Le tapis devient un repère rassurant, que vous pourrez emporter partout.",
    equipment: ["tapis", "friandises"],
    setup: "Choisissez un tapis réservé à l'exercice, dans un coin calme. Faites l'exercice après une balade, quand votre chien est déjà un peu fatigué.",
    success: "Il va de lui-même sur le tapis et s'y allonge, détendu, pendant quelques minutes.",
    mistakes: "Le pousser sur le tapis. Le récompenser avec excitation. Faire durer trop longtemps au début.",
    stress: "Il se relève sans cesse, gémit, ou vous fixe intensément.",
    stopIf: "Il s'agite de plus en plus : arrêtez, retentez plus tard après une balade.",
    easier: "Récompensez simplement le fait de poser une patte sur le tapis.",
    harder: "Déplacez le tapis dans une autre pièce, ou utilisez-le quand quelqu'un sonne.",
    type: "daily",
    target: 1,
    minutes: 10,
    steps: [
      { body: "Posez le tapis au sol et asseyez-vous à côté, tranquillement." },
      { body: "Chaque fois qu'il s'approche ou pose une patte dessus, déposez une friandise sur le tapis, calmement." },
      { body: "Quand il s'assoit ou se couche, déposez plusieurs friandises, lentement, entre ses pattes." },
      { body: "Restez calme et silencieux : c'est un moment de détente, pas de jeu." },
      { body: "Rangez le tapis à la fin : il ne sort que pour cet exercice." },
    ],
    levels: [
      { name: "Découverte", context: "Pièce calme, vous assis à côté.", advance: "Il se couche seul sur le tapis en moins d'une minute.", back: "Il ne s'intéresse pas au tapis." },
      { name: "Durée", context: "Vous restez assis plus loin.", advance: "Il reste couché 3 minutes, détendu.", back: "Il se relève dès que vous bougez." },
      { name: "Distractions", context: "Quelqu'un passe dans la pièce.", advance: "Il reste sur le tapis quand quelqu'un passe.", back: "Il suit chaque mouvement." },
    ],
  },
  {
    id: EXAMPLE_IDS.sonnette,
    title: "Gestion de la sonnette",
    category: "Gestion du stress",
    objective: "Qu'au son de la sonnette, votre chien aille sur son tapis au lieu de se précipiter à la porte.",
    why: "La sonnette est souvent un déclencheur très fort. Plutôt que de lui demander de « ne pas aboyer », on lui apprend quoi faire à la place : c'est plus clair pour lui, et plus apaisant pour toute la famille.",
    equipment: ["tapis", "friandises"],
    setup: "Prévenez la personne qui sonne (ou enregistrez le son sur votre téléphone). Le tapis doit déjà être bien connu de votre chien.",
    success: "Au son de la sonnette, il va sur son tapis et y reste pendant que vous ouvrez.",
    mistakes: "Crier pour le faire taire. Ouvrir la porte pendant qu'il aboie. Travailler l'exercice avec de vraies visites trop tôt.",
    stress: "Aboiements qui ne s'arrêtent pas, griffes sur la porte, poils hérissés.",
    stopIf: "Il est trop agité pour prendre une friandise : éloignez-vous de la porte et baissez le volume de la sonnette enregistrée.",
    easier: "Faites sonner l'enregistrement tout bas, depuis une autre pièce.",
    harder: "Travaillez avec une vraie visite, en lui demandant d'attendre sur le tapis pendant les salutations.",
    type: "situation",
    target: 1,
    minutes: null,
    steps: [
      { body: "Dès que la sonnette retentit, dites calmement « tapis » et dirigez-vous vers lui." },
      { body: "Récompensez dès qu'il pose les pattes sur le tapis." },
      { body: "Ouvrez la porte seulement s'il reste calme. S'il se relève, refermez doucement et recommencez." },
      { body: "Après la visite, notez comment ça s'est passé : c'est précieux pour Amandine." },
    ],
    levels: [
      { name: "Sonnette enregistrée", context: "Son diffusé tout bas par votre téléphone.", advance: "Il va sur le tapis 8 fois sur 10.", back: "Il aboie dès le premier son." },
      { name: "Vraie sonnette, personne connue", context: "Un proche prévenu sonne.", advance: "Il reste sur le tapis pendant que vous ouvrez.", back: "Il se précipite à la porte." },
      { name: "Visite réelle", context: "Livreur, invités.", advance: "Amandine valide avec vous lors d'une séance.", back: "Retour au niveau précédent sans hésiter." },
    ],
  },
];

/**
 * Crée les 5 modèles d'exemple s'ils n'existent pas. Un exemple déjà présent
 * n'est jamais écrasé (Amandine a pu commencer à le réécrire).
 */
export async function seedExampleTemplates(db: DB, media: { rappel?: string[]; laisse?: string[] } = {}) {
  const { data: existing } = await db.from("exercise_templates").select("id").in("id", Object.values(EXAMPLE_IDS));
  const have = new Set((existing ?? []).map((x) => x.id));
  for (const [i, e] of EXAMPLES.entries()) {
    if (have.has(e.id)) continue;
    const { error } = await db.from("exercise_templates").insert({
      id: e.id,
      title: e.title,
      category: e.category,
      objective: e.objective,
      why: e.why,
      equipment: e.equipment,
      setup: e.setup,
      success_criteria: e.success,
      common_mistakes: e.mistakes,
      stress_signals: e.stress,
      stop_if: e.stopIf,
      easier_variant: e.easier,
      harder_variant: e.harder,
      frequency_type: e.type,
      frequency_target: e.target,
      duration_minutes: e.minutes,
      status: "published",
      is_example: true,
      is_demo: false,
      position: i + 1,
    });
    if (error) throw new Error(`modèle ${e.title} : ${error.message}`);
    await db.from("exercise_template_levels").insert(
      e.levels.map((l, n) => ({ template_id: e.id, position: n + 1, name: l.name, context: l.context, advance_criteria: l.advance, back_criteria: l.back })),
    );
    await db.from("exercise_template_steps").insert(e.steps.map((st, n) => ({ template_id: e.id, position: n + 1, body: st.body, tip: st.tip ?? null })));
  }
  const attach = async (tpl: string, ids?: string[]) => {
    if (ids?.length)
      await db.from("exercise_template_media").upsert(ids.map((r, n) => ({ template_id: tpl, resource_id: r, position: n + 1 })), { onConflict: "template_id,resource_id", ignoreDuplicates: true });
  };
  await attach(EXAMPLE_IDS.rappel, media.rappel);
  await attach(EXAMPLE_IDS.laisse, media.laisse);
}
