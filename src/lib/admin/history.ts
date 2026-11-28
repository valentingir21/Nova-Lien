import { DOG_SECTIONS, OWNER_SECTIONS } from "@/lib/schemas/duoSections";

export const TABLE_LABELS: Record<string, string> = {
  clients: "Fiche propriétaire",
  client_preferences: "Préférences du client",
  dogs: "Carte d'identité",
  duo_problems: "Problématiques",
  duo_objectives: "Objectifs",
  private_notes: "Notes privées",
  packages: "Forfait",
  appointments: "Rendez-vous",
  session_reports: "Compte rendu",
  report_private_notes: "Notes privées de séance",
  homework: "Devoir",
  duo_exercises: "Exercice",
  exercise_templates: "Modèle d'exercice",
  duo_pauses: "Pause",
  client_feedback: "Retour du client",
  resources: "Ressource",
  testimonials: "Témoignage",
  settings: "Réglages",
};

const extra: Record<string, string> = {
  current_level: "Niveau",
  level_label: "Niveau (libellé)",
  frequency_type: "Type de fréquence",
  frequency_target: "Fréquence",
  duration_minutes: "Durée (min)",
  instructions: "Consigne",
  household_members: "Membres du foyer",
  start_date: "Début",
  end_date: "Fin",
  closed_at: "Clôturé le",
  problem: "Problématique",
  since: "Depuis quand",
  situations: "Situations",
  actions_taken: "Actions déjà mises en place",
  human_attitude: "Attitude de l'humain",
  mental_load: "Charge mentale",
  love_text: "Ce que j'aime chez mon chien",
  three_words: "Trois mots",
  feelings: "Ressenti",
  priorities: "Ce qui compte le plus",
  burden: "Ce qui pèse",
  worries: "Ce qui inquiète",
  expectations: "Attentes",
  top_expectation: "Attente principale",
  commitment: "Engagement",
  free_text: "Texte libre",
  observations: "Observations",
  title: "Intitulé",
  sessions_count: "Nombre de séances",
  amount_cents: "Montant (centimes)",
  payment_method: "Mode de paiement",
  purchase_date: "Date d'achat",
  starts_at: "Date et heure",
  status: "Statut",
  type: "Type",
  goal: "Objectif",
  wins: "Ce qui a bien marché",
  vigilance: "Points de vigilance",
  content: "Contenu",
  rating: "Ressenti (1 à 10)",
  notify_email: "Notifications par e-mail",
  rgpd_consent_at: "Consentement RGPD",
  onboarded_at: "Première connexion",
  photo_path: "Photo",
  archived_at: "Archivage",
  invited_at: "Invitation",
  activated_at: "Activation",
  vet_check_needed: "Passage chez le vétérinaire",
  submitted_at: "Envoi du retour",
  read_by_admin_at: "Lu par Amandine",
};

export const FIELD_LABELS: Record<string, string> = (() => {
  const m: Record<string, string> = { ...extra };
  for (const s of [...OWNER_SECTIONS, ...DOG_SECTIONS]) for (const f of s.fields) if (!f.key.includes(".")) m[f.key] = f.label;
  for (const s of DOG_SECTIONS) m[s.fields[0].key.split(".")[0]] ??= s.title;
  m.development = "Développement";
  m.life_rules = "Règles de vie";
  m.needs = "Besoins et dépenses";
  m.basics = "Bases éducatives";
  return m;
})();

/** Représentation courte d'une valeur jsonb d'audit. */
export function showValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "vide";
  if (typeof v === "boolean") return v ? "oui" : "non";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "vide";
  if (typeof v === "object") return Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== null && x !== "").map(([k, x]) => `${k} : ${showValue(x)}`).join(" · ") || "vide";
  const s = String(v);
  return s.length > 220 ? s.slice(0, 220) + "…" : s;
}
