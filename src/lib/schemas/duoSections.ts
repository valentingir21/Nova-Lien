/**
 * Description unique des sections de la fiche du duo (Annexe B, sections A et B).
 * Utilisée par le formulaire admin (autosave) ET l'affichage client (lecture seule).
 * Les numéros/lettres de section ne sont jamais affichés.
 */
import { FOOD_TYPES, HOUSING, ORIGIN, WALK_ENV, type Option } from "./options";

export type FieldKind = "text" | "textarea" | "date" | "select" | "yesno" | "bool";
export type DuoField = { key: string; label: string; kind: FieldKind; options?: Option[]; hint?: string };
export type DuoSection = { id: string; title: string; hint?: string; table: "clients" | "dogs"; fields: DuoField[] };

const t = (key: string, label: string, kind: FieldKind = "text", extra: Partial<DuoField> = {}): DuoField => ({ key, label, kind, ...extra });

export const OWNER_SECTIONS: DuoSection[] = [
  {
    id: "proprietaire",
    title: "Coordonnées",
    table: "clients",
    fields: [
      t("first_name", "Prénom"),
      t("last_name", "Nom"),
      t("phone", "Téléphone"),
      t("email", "E-mail"),
      t("address", "Adresse postale", "textarea"),
    ],
  },
  {
    id: "bilan",
    title: "Le bilan",
    table: "clients",
    fields: [t("bilan_date", "Date du rendez-vous bilan", "date")],
  },
  {
    id: "foyer",
    title: "Le foyer",
    table: "clients",
    fields: [
      t("housing", "Logement", "select", { options: HOUSING }),
      t("household", "Qui vit dans le foyer ?", "textarea", { hint: "Adultes, enfants et leurs âges, autres animaux" }),
      t("daily_caregiver", "Qui s'occupe du chien au quotidien ?", "textarea"),
      t("first_dog", "Est-ce votre premier chien ?", "yesno"),
      t("discovery_source", "Comment avez-vous connu NOVA LIEN ?", "text", { hint: "Réseaux, flyers, bouche-à-oreille…" }),
      t("previous_educator", "Avez-vous déjà fait appel à un éducateur canin ?", "textarea"),
      t("recent_changes", "Changement récent", "textarea", { hint: "Déménagement, séparation, deuil, travail…" }),
    ],
  },
];

export const DOG_SECTIONS: DuoSection[] = [
  {
    id: "informations",
    title: "Informations",
    table: "dogs",
    fields: [
      t("name", "Nom"),
      t("sex", "Sexe", "select", { options: [{ value: "female", label: "Femelle" }, { value: "male", label: "Mâle" }] }),
      t("sterilized", "Stérilisé(e) / castré", "yesno"),
      t("breed", "Race ou type croisé"),
      t("birth_date", "Date de naissance", "date"),
      t("age_text", "Âge"),
      t("adoption_age", "Âge à l'adoption"),
      t("weight", "Poids approximatif"),
      t("health", "Point santé", "textarea", { hint: "Allergie, opération, douleurs connues…" }),
      t("vet", "Vétérinaire référent"),
      t("vet_phone", "Téléphone du vétérinaire"),
      t("likes", "Ce qu'il aime (jeux, friandises, câlins…)", "textarea"),
      t("dislikes", "Ce qu'il n'aime pas ou ce qui le gêne", "textarea"),
    ],
  },
  {
    id: "developpement",
    title: "Développement",
    table: "dogs",
    fields: [
      t("development.origin", "Origine", "select", { options: ORIGIN }),
      t("development.mother", "Avec la maman", "textarea"),
      t("development.siblings", "Avec les frères et sœurs", "textarea"),
    ],
  },
  {
    id: "regles",
    title: "Règles de vie",
    hint: "Nourriture, espace, contacts",
    table: "dogs",
    fields: [
      t("life_rules.meals_per_day", "Nombre de repas par jour"),
      t("life_rules.food_type", "Type d'alimentation", "select", { options: FOOD_TYPES }),
      t("life_rules.meal_duration", "Durée du repas"),
      t("life_rules.bowl_place", "Lieu des gamelles"),
      t("life_rules.needs_presence", "Besoin d'une présence pour manger"),
      t("life_rules.human_meals_attitude", "Attitude lors des repas humains"),
      t("life_rules.greedy", "Gourmand"),
      t("life_rules.beds_count", "Nombre de paniers"),
      t("life_rules.bed_place", "Lieu du panier"),
      t("life_rules.sofa", "Canapé autorisé"),
      t("life_rules.bed", "Lit autorisé"),
      t("life_rules.forbidden_zone", "Zone interdite"),
      t("life_rules.play_initiative", "À l'initiative du jeu"),
      t("life_rules.attention_requests", "Demandes d'attention"),
      t("life_rules.toys_available", "Jouets à disposition"),
    ],
  },
  {
    id: "besoins",
    title: "Besoins et dépenses",
    table: "dogs",
    fields: [
      t("needs.chewing", "Mastication"),
      t("needs.walk_gear", "Équipement de promenade"),
      t("needs.gear_behavior", "Comportement à la mise de l'équipement"),
      t("needs.walk_frequency", "Fréquence des promenades"),
      t("needs.walk_duration", "Durée des promenades"),
      t("needs.walk_environment", "Environnement de promenade", "select", { options: WALK_ENV }),
      t("needs.alone_time", "Temps seul"),
      t("needs.sport", "Sport"),
    ],
  },
  {
    id: "bases",
    title: "Bases éducatives",
    table: "dogs",
    fields: [
      t("basics.jumps", "Saute", "bool"),
      t("basics.nips", "Mordille", "bool"),
      t("basics.house_soiling", "Malpropreté", "bool"),
      t("basics.destruction", "Destruction", "bool"),
      t("basics.aggression", "Agressivité", "bool"),
      t("basics.bite_attempts", "Tentatives de morsure ou situations à risque", "bool"),
      t("basics.dog_reactions", "Réaction aux congénères", "textarea"),
      t("basics.invisible_barriers", "Barrières invisibles"),
      t("basics.focus", "Focus"),
      t("basics.self_control", "Autocontrôle"),
      t("basics.other", "Autre", "textarea"),
    ],
  },
];

/** Lecture d'une valeur (colonne ou sous-clé jsonb) dans une ligne. */
export function readValue(row: Record<string, unknown>, key: string): unknown {
  const [col, sub] = key.split(".");
  const v = row[col];
  if (sub === undefined) return v;
  return v && typeof v === "object" ? (v as Record<string, unknown>)[sub] : undefined;
}

/** Valeur affichable en lecture seule (null si vide). */
export function displayValue(f: DuoField, v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  if (f.kind === "yesno" || f.kind === "bool") return v === true ? "Oui" : v === false ? "Non" : String(v);
  if (f.kind === "date" && typeof v === "string") {
    const [y, m, d] = v.split("-");
    return `${d}/${m}/${y}`;
  }
  if (f.options) return f.options.find((o) => o.value === v)?.label ?? String(v);
  return String(v);
}
