/**
 * Registre des champs éditables en sauvegarde automatique.
 * Le serveur ne fait JAMAIS confiance au client : seuls les couples
 * table.champ listés ici peuvent être écrits, avec leur validation zod.
 * La RLS reste la barrière finale (un client ne peut écrire que ses lignes).
 */
import { z } from "zod";
import {
  COMMITMENT,
  EQUIPMENT,
  EXPECTATIONS,
  FEELINGS,
  PAYMENT_METHODS,
  PLACE_KINDS,
  PRIORITIES,
  STRESS_LEVELS,
  WORKED_THEMES,
  APPOINTMENT_TYPES,
  APPOINTMENT_STATUS,
  type Option,
} from "./options";

const text = (max = 300) => z.string().trim().max(max).nullable().transform((v) => (v === "" ? null : v));
const long = (max = 8000) => z.string().max(max).nullable().transform((v) => (v === "" ? null : v));
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable()
  .or(z.literal("").transform(() => null));
const bool = z.boolean().nullable();
const int = (min: number, max: number) => z.number().int().min(min).max(max).nullable();
const enumOf = (opts: Option[]) =>
  z
    .enum(opts.map((x) => x.value) as [string, ...string[]])
    .nullable()
    .or(z.literal("").transform(() => null));
const tags = (opts?: Option[]) =>
  z.array(opts ? z.enum(opts.map((x) => x.value) as [string, ...string[]]) : z.string().trim().max(80)).max(30);

export type Role = "admin" | "client";
export type FieldSpec = { schema: z.ZodType; roles: Role[] };
export type TableSpec = {
  /** Colonne de clé primaire utilisée pour cibler la ligne. */
  key: string;
  /** Crée la ligne si elle n'existe pas (tables 1-1 avec le chien). */
  upsert?: boolean;
  fields: Record<string, FieldSpec>;
  /** Colonnes jsonb : sous-clés autorisées (champ « col.sousCle »). */
  json?: Record<string, { keys: string[]; schema: z.ZodType; roles: Role[] }>;
};

const A: Role[] = ["admin"];
const AC: Role[] = ["admin", "client"];
const jsonValue = z.union([z.string().max(2000), z.boolean(), z.number(), z.null()]);

export const FIELD_REGISTRY: Record<string, TableSpec> = {
  clients: {
    key: "id",
    fields: {
      first_name: { schema: z.string().trim().min(1).max(80), roles: A },
      last_name: { schema: text(80), roles: A },
      email: { schema: z.string().trim().toLowerCase().email().nullable().or(z.literal("").transform(() => null)), roles: A },
      phone: { schema: text(40), roles: A },
      address: { schema: text(300), roles: A },
      housing: { schema: text(80), roles: A },
      household: { schema: long(2000), roles: A },
      daily_caregiver: { schema: long(1000), roles: A },
      first_dog: { schema: bool, roles: A },
      discovery_source: { schema: text(200), roles: A },
      previous_educator: { schema: long(1000), roles: A },
      recent_changes: { schema: long(2000), roles: A },
      bilan_date: { schema: date, roles: A },
    },
  },
  client_preferences: {
    key: "client_id",
    upsert: true,
    fields: {
      notify_email: { schema: z.boolean(), roles: AC },
    },
  },
  dogs: {
    key: "id",
    fields: {
      name: { schema: z.string().trim().min(1).max(60), roles: A },
      sex: { schema: z.enum(["male", "female"]).nullable().or(z.literal("").transform(() => null)), roles: A },
      sterilized: { schema: bool, roles: A },
      breed: { schema: text(120), roles: A },
      birth_date: { schema: date, roles: A },
      age_text: { schema: text(60), roles: A },
      adoption_age: { schema: text(60), roles: A },
      weight: { schema: text(40), roles: A },
      health: { schema: long(3000), roles: A },
      vet: { schema: text(300), roles: A },
      dislikes: { schema: long(2000), roles: A },
      likes: { schema: long(2000), roles: A },
      vet_phone: { schema: text(40), roles: A },
      vet_check_needed: { schema: bool, roles: A },
      // Membres du foyer qui s'entraînent (« Fait par ») : saisis séparés par des virgules.
      household_members: {
        schema: z
          .string()
          .max(400)
          .transform((v) => [...new Set(v.split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 8).map((x) => x.slice(0, 40))),
        roles: A,
      },
    },
    json: {
      development: { keys: ["origin", "mother", "siblings"], schema: jsonValue, roles: A },
      life_rules: {
        keys: [
          "meals_per_day", "food_type", "meal_duration", "bowl_place", "needs_presence", "human_meals_attitude", "greedy",
          "beds_count", "bed_place", "sofa", "bed", "forbidden_zone", "play_initiative", "attention_requests", "toys_available",
        ],
        schema: jsonValue,
        roles: A,
      },
      needs: {
        keys: ["chewing", "walk_gear", "gear_behavior", "walk_frequency", "walk_duration", "walk_environment", "alone_time", "sport"],
        schema: jsonValue,
        roles: A,
      },
      basics: {
        keys: [
          "jumps", "nips", "house_soiling", "destruction", "aggression", "dog_reactions", "invisible_barriers", "focus",
          "self_control", "bite_attempts", "other",
        ],
        schema: jsonValue,
        roles: A,
      },
    },
  },
  duo_problems: {
    key: "id",
    fields: {
      problem: { schema: z.string().max(300), roles: A },
      since: { schema: text(200), roles: A },
      situations: { schema: long(2000), roles: A },
      actions_taken: { schema: long(2000), roles: A },
      mental_load: { schema: int(1, 10), roles: A },
    },
  },
  duo_objectives: {
    key: "dog_id",
    upsert: true,
    fields: {
      love_text: { schema: long(3000), roles: AC },
      three_words: { schema: text(200), roles: AC },
      feelings: { schema: tags(FEELINGS), roles: AC },
      feelings_other: { schema: text(300), roles: AC },
      priorities: { schema: tags(PRIORITIES), roles: AC },
      priorities_other: { schema: text(300), roles: AC },
      burden: { schema: long(3000), roles: AC },
      worries: { schema: long(3000), roles: AC },
      expectations: { schema: tags(EXPECTATIONS), roles: AC },
      expectations_other: { schema: text(300), roles: AC },
      top_expectation: { schema: z.string().max(80).nullable(), roles: AC },
      commitment: { schema: tags(COMMITMENT), roles: AC },
    },
  },
  private_notes: {
    key: "dog_id",
    upsert: true,
    fields: { free_text: { schema: long(20000), roles: A } },
    json: {
      observations: {
        keys: ["dog_attitude", "human_attitude", "human_personality", "expectations", "emotional_state", "priorities", "hypotheses", "attention_points", "feeling"],
        schema: z.string().max(5000).nullable(),
        roles: A,
      },
    },
  },
  packages: {
    key: "id",
    fields: {
      title: { schema: z.string().trim().min(1).max(160), roles: A },
      purchase_date: { schema: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), roles: A },
      sessions_count: { schema: z.number().int().min(1).max(50), roles: A },
      amount_cents: { schema: z.number().int().min(0).max(10_000_000), roles: A },
      payment_method: { schema: enumOf(PAYMENT_METHODS), roles: A },
      payment_status: { schema: z.enum(["pending", "paid"]), roles: A },
      paid_at: { schema: date, roles: A },
      notes: { schema: long(2000), roles: A },
    },
  },
  service_catalog: {
    key: "id",
    fields: {
      title: { schema: z.string().trim().min(1).max(160), roles: A },
      description: { schema: long(500), roles: A },
      sessions_count: { schema: z.number().int().min(1).max(50), roles: A },
      price_cents: { schema: z.number().int().min(0).max(10_000_000), roles: A },
      discount_pct: { schema: z.number().int().min(0).max(90), roles: A },
      highlighted: { schema: z.boolean(), roles: A },
      active: { schema: z.boolean(), roles: A },
    },
  },
  appointments: {
    key: "id",
    fields: {
      type: { schema: z.enum(APPOINTMENT_TYPES.map((x) => x.value) as [string, ...string[]]), roles: A },
      status: { schema: z.enum(APPOINTMENT_STATUS.map((x) => x.value) as [string, ...string[]]), roles: A },
      price_cents: { schema: z.number().int().min(0).max(10_000_000).nullable(), roles: A },
      payment_status: { schema: z.enum(["pending", "paid"]).nullable().or(z.literal("").transform(() => null)), roles: A },
      paid_at: { schema: date, roles: A },
      payment_method: { schema: enumOf(PAYMENT_METHODS), roles: A },
      duration_min: { schema: z.number().int().min(15).max(480), roles: A },
      place_kind: { schema: enumOf(PLACE_KINDS), roles: A },
      place_label: { schema: text(200), roles: A },
      place_address: { schema: text(300), roles: A },
      gps_url: { schema: z.string().url().max(1000).nullable().or(z.literal("").transform(() => null)), roles: A },
      equipment: { schema: tags(EQUIPMENT), roles: A },
      pre_instructions: { schema: long(2000), roles: A },
      package_id: { schema: z.string().uuid().nullable().or(z.literal("").transform(() => null)), roles: A },
    },
  },
  session_reports: {
    key: "id",
    fields: {
      attendees: { schema: text(300), roles: A },
      place_label: { schema: text(200), roles: A },
      mood_energy: { schema: int(1, 10), roles: A },
      stress_level: { schema: enumOf(STRESS_LEVELS), roles: A },
      context: { schema: long(3000), roles: A },
      goal: { schema: long(1000), roles: A },
      worked_themes: { schema: tags(WORKED_THEMES), roles: A },
      worked_details: { schema: long(5000), roles: A },
      wins: { schema: long(5000), roles: A },
      vigilance: { schema: long(5000), roles: A },
      observations: { schema: long(5000), roles: A },
      equipment: { schema: long(1000), roles: A },
      troubleshooting_resource_id: { schema: z.string().uuid().nullable().or(z.literal("").transform(() => null)), roles: A },
      next_appointment_id: { schema: z.string().uuid().nullable().or(z.literal("").transform(() => null)), roles: A },
      session_number: { schema: int(1, 99), roles: A },
      session_total: { schema: int(1, 99), roles: A },
    },
  },
  report_private_notes: {
    key: "report_id",
    upsert: true,
    fields: { content: { schema: long(20000), roles: A } },
  },
  contact_requests: {
    key: "id",
    fields: {
      status: { schema: z.enum(["new", "in_progress", "converted", "closed"]), roles: A },
      notes: { schema: long(5000), roles: A },
    },
  },
  duo_problem_private: {
    key: "problem_id",
    upsert: true,
    fields: {
      human_attitude: { schema: long(2000), roles: A },
      visible_to_client: { schema: z.boolean(), roles: A },
    },
  },
  duo_exercises: {
    key: "id",
    fields: {
      title: { schema: z.string().trim().min(1).max(200), roles: A },
      instructions: { schema: long(3000), roles: A },
      category: { schema: text(80), roles: A },
      resource_id: { schema: z.string().uuid().nullable().or(z.literal("").transform(() => null)), roles: A },
      level_label: { schema: text(120), roles: A },
      frequency_type: { schema: z.enum(["daily", "weekly", "walk", "situation"]), roles: A },
      frequency_target: { schema: z.number().int().min(1).max(14), roles: A },
      duration_minutes: { schema: int(1, 180), roles: A },
      start_date: { schema: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), roles: A },
      end_date: { schema: date, roles: A },
    },
  },
  exercise_templates: {
    key: "id",
    fields: {
      title: { schema: z.string().trim().min(1).max(200), roles: A },
      category: { schema: text(80), roles: A },
      objective: { schema: long(2000), roles: A },
      why: { schema: long(3000), roles: A },
      equipment: { schema: tags(EQUIPMENT), roles: A },
      setup: { schema: long(2000), roles: A },
      success_criteria: { schema: long(2000), roles: A },
      common_mistakes: { schema: long(2000), roles: A },
      stress_signals: { schema: long(2000), roles: A },
      stop_if: { schema: long(2000), roles: A },
      easier_variant: { schema: long(2000), roles: A },
      harder_variant: { schema: long(2000), roles: A },
      frequency_type: { schema: z.enum(["daily", "weekly", "walk", "situation"]), roles: A },
      frequency_target: { schema: z.number().int().min(1).max(14), roles: A },
      duration_minutes: { schema: int(1, 180), roles: A },
      resource_id: { schema: z.string().uuid().nullable().or(z.literal("").transform(() => null)), roles: A },
    },
  },
  exercise_template_levels: {
    key: "id",
    fields: {
      name: { schema: z.string().trim().min(1).max(120), roles: A },
      context: { schema: long(1000), roles: A },
      advance_criteria: { schema: long(1000), roles: A },
      back_criteria: { schema: long(1000), roles: A },
    },
  },
  exercise_template_steps: {
    key: "id",
    fields: {
      body: { schema: z.string().max(1500), roles: A },
      tip: { schema: long(600), roles: A },
      media_resource_id: { schema: z.string().uuid().nullable().or(z.literal("").transform(() => null)), roles: A },
    },
  },
  client_feedback: {
    key: "id",
    fields: {
      rating: { schema: int(1, 10), roles: AC },
      between_text: { schema: long(5000), roles: AC },
      exercises_done: { schema: long(3000), roles: AC },
      difficulties: { schema: long(3000), roles: AC },
      questions: { schema: long(3000), roles: AC },
    },
  },
  places: {
    key: "id",
    fields: {
      name: { schema: z.string().trim().min(1).max(160), roles: A },
      kind: { schema: z.enum(PLACE_KINDS.map((x) => x.value) as [string, ...string[]]), roles: A },
      address: { schema: text(300), roles: A },
      gps_url: { schema: z.string().url().max(1000).nullable().or(z.literal("").transform(() => null)), roles: A },
      instructions: { schema: long(2000), roles: A },
    },
  },
  templates: {
    key: "id",
    fields: {
      title: { schema: z.string().trim().min(1).max(200), roles: A },
      body: { schema: long(5000), roles: A },
      section: { schema: text(40), roles: A },
    },
  },
  resources: {
    key: "id",
    fields: {
      title: { schema: z.string().trim().min(1).max(200), roles: A },
      description: { schema: long(2000), roles: A },
      category: { schema: text(80), roles: A },
      visibility: { schema: z.enum(["all", "selected"]), roles: A },
      is_troubleshooting: { schema: z.boolean(), roles: A },
      published: { schema: z.boolean(), roles: A },
      external_url: { schema: z.string().url().max(1000).nullable().or(z.literal("").transform(() => null)), roles: A },
    },
  },
  settings: {
    key: "id",
    fields: {
      cancellation_policy: { schema: z.string().max(3000), roles: A },
      google_review_url: { schema: z.string().url().max(1000).nullable().or(z.literal("").transform(() => null)), roles: A },
      vat_exempt: { schema: z.boolean(), roles: A },
      vat_mention: { schema: z.string().max(300), roles: A },
      allow_self_signup: { schema: z.boolean(), roles: A },
      retention_years: { schema: z.number().int().min(1).max(10), roles: A },
      reminders_enabled: { schema: z.boolean(), roles: A },
      admin_notify_email: { schema: z.string().email().nullable().or(z.literal("").transform(() => null)), roles: A },
      response_delay_text: { schema: z.string().trim().min(5).max(300), roles: A },
      admin_digest_enabled: { schema: z.boolean(), roles: A },
      admin_digest_hour: { schema: z.number().int().min(0).max(23), roles: A },
      admin_block_email: { schema: z.boolean(), roles: A },
      contact_retention_years: { schema: z.number().int().min(1).max(10), roles: A },
    },
  },
};

export type FieldTarget = { table: string; id: string; field: string };

/** Valide une écriture de champ. Retourne la valeur nettoyée ou une erreur lisible. */
export function validateField(
  target: FieldTarget,
  value: unknown,
  role: Role,
): { ok: true; spec: TableSpec; column: string; jsonKey?: string; value: unknown } | { ok: false; error: string } {
  const spec = FIELD_REGISTRY[target.table];
  if (!spec) return { ok: false, error: "Champ non modifiable." };
  const [column, jsonKey] = target.field.split(".");
  if (jsonKey !== undefined) {
    const j = spec.json?.[column];
    if (!j || !j.keys.includes(jsonKey) || !j.roles.includes(role)) return { ok: false, error: "Champ non modifiable." };
    const r = j.schema.safeParse(value);
    if (!r.success) return { ok: false, error: "Valeur invalide." };
    return { ok: true, spec, column, jsonKey, value: r.data };
  }
  const f = spec.fields[column];
  if (!f || !f.roles.includes(role)) return { ok: false, error: "Champ non modifiable." };
  const r = f.schema.safeParse(value);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ? "Valeur invalide." : "Valeur invalide." };
  return { ok: true, spec, column, value: r.data };
}
