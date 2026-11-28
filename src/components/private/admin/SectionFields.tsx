"use client";

import { AutosaveScope, FieldGrid, SelectField, TextField, YesNoField } from "@/components/private/fields/AutosaveField";
import type { DuoField } from "@/lib/schemas/duoSections";

/** Champs d'une section de la fiche, sauvegarde automatique champ par champ. */
export function SectionFields({
  table,
  id,
  fields,
  values,
  stampAt,
  stampBy,
}: {
  table: string;
  id: string;
  fields: DuoField[];
  values: Record<string, unknown>;
  stampAt?: string | null;
  stampBy?: string | null;
}) {
  return (
    <AutosaveScope initialAt={stampAt} initialBy={stampBy}>
      <FieldGrid>
        {fields.map((f) => {
          const target = { table, id, field: f.key };
          const v = values[f.key];
          switch (f.kind) {
            case "textarea":
              return <TextField key={f.key} target={target} label={f.label} hint={f.hint} initial={(v as string) ?? null} multiline rows={3} dictation />;
            case "date":
              return <TextField key={f.key} target={target} label={f.label} hint={f.hint} initial={(v as string) ?? null} type="date" />;
            case "select":
              return <SelectField key={f.key} target={target} label={f.label} hint={f.hint} initial={(v as string) ?? null} options={f.options ?? []} />;
            case "yesno":
            case "bool":
              return <YesNoField key={f.key} target={target} label={f.label} hint={f.hint} initial={typeof v === "boolean" ? v : null} />;
            default:
              return <TextField key={f.key} target={target} label={f.label} hint={f.hint} initial={v == null ? null : String(v)} />;
          }
        })}
      </FieldGrid>
    </AutosaveScope>
  );
}
