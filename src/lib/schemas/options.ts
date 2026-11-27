/** Listes d'options (valeur stockée → libellé affiché). */
export type Option = { value: string; label: string };

const o = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

export const FEELINGS = o([
  ["fatigue", "Fatigué(e)"],
  ["agace", "Agacé(e)"],
  ["inquiet", "Inquiet(e)"],
  ["coupable", "Coupable"],
  ["impuissant", "Impuissant(e)"],
  ["gene", "Gêné(e) devant les autres"],
  ["decourage", "Découragé(e)"],
  ["motive", "Motivé(e)"],
  ["curieux", "Curieux(se)"],
  ["autre", "Autre"],
]);

export const PRIORITIES = o([
  ["serenite_promenade", "Sérénité en promenade"],
  ["maison_sans_stress", "Vivre sans stress à la maison"],
  ["securite_enfants", "Sécurité avec les enfants"],
  ["bien_etre_chien", "Bien-être du chien"],
  ["renforcer_relation", "Renforcer notre relation"],
  ["confiance_en_moi", "Avoir confiance en moi"],
  ["autre", "Autre"],
]);

export const EXPECTATIONS = o([
  ["guide_pas_a_pas", "Être guidé(e) pas à pas"],
  ["langage_canin", "Apprendre le langage canin"],
  ["comprendre_pourquoi", "Comprendre le pourquoi"],
  ["retours_ecrits", "Avoir des retours écrits"],
  ["rassure", "Être rassuré(e) et déculpabilisé(e)"],
  ["soutien", "Avoir un soutien entre les séances"],
  ["famille", "Impliquer toute ma famille (conjoint, enfants)"],
  ["autre", "Autre"],
]);

export const COMMITMENT = o([
  ["10_min", "10 minutes par jour"],
  ["20_min", "20 minutes par jour"],
  ["plus", "Plus par jour"],
  ["micro", "Plusieurs micro-séances par jour"],
  ["ne_sait_pas", "Je ne sais pas encore"],
]);

export const WORKED_THEMES = o([
  ["rappel", "Rappel"],
  ["marche_en_laisse", "Marche en laisse"],
  ["focus", "Focus"],
  ["calme", "Calme"],
  ["gestion_stress", "Gestion du stress"],
  ["rencontres", "Rencontres"],
  ["separation", "Séparation"],
  ["autocontrole", "Autocontrôle"],
  ["proprete", "Propreté"],
  ["manipulations", "Manipulations"],
]);

export const EQUIPMENT = o([
  ["laisse", "Laisse"],
  ["longe", "Longe"],
  ["friandises", "Friandises"],
  ["harnais", "Harnais"],
  ["jouet", "Jouet"],
  ["muselière", "Muselière"],
  ["tapis", "Tapis"],
  ["eau", "Eau et gamelle"],
]);

export const APPOINTMENT_TYPES = o([
  ["bilan", "Bilan"],
  ["suivi", "Séance de suivi"],
  ["exterieur", "Séance en extérieur"],
  ["rappel", "Séance de rappel"],
  ["bilan_fin", "Bilan de fin"],
  ["autre", "Autre"],
]);

export const APPOINTMENT_STATUS = o([
  ["to_confirm", "À confirmer"],
  ["confirmed", "Confirmé"],
  ["done", "Réalisé"],
  ["cancelled", "Annulé"],
  ["postponed", "Reporté"],
]);

export const PLACE_KINDS = o([
  ["client_home", "Domicile du client"],
  ["enclosed", "Terrain clos"],
  ["outdoor", "Balade en extérieur"],
  ["public", "Lieu public"],
]);

export const STRESS_LEVELS = o([
  ["low", "Faible"],
  ["medium", "Moyen"],
  ["high", "Élevé"],
]);

export const PAYMENT_METHODS = o([
  ["cash", "Espèces"],
  ["transfer", "Virement"],
  ["card", "Carte bancaire"],
]);

export const HOUSING = o([
  ["Appartement", "Appartement"],
  ["Appartement avec balcon", "Appartement avec balcon"],
  ["Maison", "Maison"],
  ["Maison avec jardin", "Maison avec jardin"],
]);

export const ORIGIN = o([
  ["elevage", "Élevage"],
  ["refuge", "Refuge"],
  ["particulier", "Particulier"],
  ["autre", "Autre"],
]);

export const WALK_ENV = o([
  ["varie", "Varié"],
  ["urbain", "Urbain"],
  ["campagne", "Campagne"],
  ["identique", "Toujours identique"],
]);

export const FOOD_TYPES = o([
  ["Croquettes", "Croquettes"],
  ["Pâtée", "Pâtée"],
  ["BARF", "BARF"],
  ["Mixte", "Mixte"],
]);

export const RESOURCE_KINDS = o([
  ["pdf", "Fiche PDF"],
  ["video", "Vidéo"],
  ["image", "Image"],
  ["link", "Lien (YouTube, Vimeo, article)"],
]);

export const RESOURCE_CATEGORIES = [
  "Rappel",
  "Marche en laisse",
  "Calme",
  "Focus",
  "Comprendre",
  "Chiot",
  "Séparation",
  "Rencontres",
];

export const REPORT_PHRASE_SECTIONS = o([
  ["context", "Contexte du jour"],
  ["goal", "Objectif de la séance"],
  ["worked", "Ce qu'on a travaillé"],
  ["wins", "Ce qui a bien marché"],
  ["vigilance", "Points de vigilance"],
  ["observations", "Observations"],
]);

export function labelOf(list: Option[], value: string | null | undefined): string {
  if (!value) return "";
  return list.find((x) => x.value === value)?.label ?? value;
}
export function labelsOf(list: Option[], values: string[] | null | undefined): string[] {
  return (values ?? []).map((v) => labelOf(list, v));
}

/** Tons de badge par statut de rendez-vous. */
export const STATUS_TONE: Record<string, "warm" | "success" | "sage" | "neutral" | "danger"> = {
  to_confirm: "warm",
  confirmed: "success",
  done: "sage",
  cancelled: "neutral",
  postponed: "neutral",
};

/** Version du texte de consentement RGPD (à incrémenter si le texte change). */
export const RGPD_VERSION = "2026-11";
