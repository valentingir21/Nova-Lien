"use server";

import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validateField, type FieldTarget } from "@/lib/schemas/fields";
import type { Json } from "@/lib/supabase/database.types";

export type SaveResult = { ok: true; at: string; by: string } | { ok: false; error: string };

/**
 * Sauvegarde automatique d'UN champ. Vérifie la session, le rôle et la
 * validité de la valeur (registre FIELD_REGISTRY), puis écrit avec le client
 * de session : la RLS reste la barrière finale.
 */
export async function saveField(target: FieldTarget, value: unknown): Promise<SaveResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Votre session a expiré. Reconnectez-vous." };

  const v = validateField(target, value, viewer.role);
  if (!v.ok) return v;

  const supabase = await createClient();
  const by = viewer.displayName ?? (viewer.role === "admin" ? "Amandine" : "Vous");

  if (v.jsonKey) {
    const { data, error } = await supabase.rpc("patch_json_field", {
      tbl: target.table,
      row_key: target.id,
      col: v.column,
      k: v.jsonKey,
      v: (v.value ?? null) as Json,
    });
    if (error || !data) return { ok: false, error: "La modification n'a pas pu être enregistrée." };
    return { ok: true, at: data, by };
  }

  const key = v.spec.key;
  const keyValue = target.table === "settings" ? Number(target.id) : target.id;
  const payload = { [v.column]: v.value } as Record<string, unknown>;

  // Les tables sont typées dynamiquement ici : le registre fait office de contrat.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = supabase.from(target.table as any) as any;
  const query = v.spec.upsert
    ? table.upsert({ [key]: keyValue, ...payload }, { onConflict: key })
    : table.update(payload).eq(key, keyValue);
  const { data, error } = await query.select("updated_at").maybeSingle();
  if (error || !data) {
    return { ok: false, error: "La modification n'a pas pu être enregistrée." };
  }
  return { ok: true, at: data.updated_at as string, by };
}
