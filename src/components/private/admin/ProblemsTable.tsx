"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { addProblem, deleteRow } from "@/app/admin/actions";
import { AutosaveScope, SliderField, TextField } from "@/components/private/fields/AutosaveField";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import a from "./admin.module.css";

type Row = { id: string; problem: string; since: string | null; situations: string | null; actions_taken: string | null; human_attitude: string | null; mental_load: number | null };

/** Tableau éditable des problématiques (côté admin). */
export function ProblemsTable({ dogId, rows }: { dogId: string; rows: Row[] }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const cols: { k: keyof Row; l: string; w: number }[] = [
    { k: "problem", l: "Problématique ciblée", w: 180 },
    { k: "since", l: "Depuis quand", w: 120 },
    { k: "situations", l: "Dans quelles situations", w: 200 },
    { k: "actions_taken", l: "Actions déjà mises en place, résultats", w: 220 },
    { k: "human_attitude", l: "Attitude de l'humain", w: 200 },
  ];
  return (
    <div>
      <div className={a.scrollX}>
        <table className={a.table} style={{ minWidth: 1100 }}>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.k} style={{ width: c.w }}>
                  {c.l}
                </th>
              ))}
              <th style={{ width: 200 }}>Charge mentale (1 à 10)</th>
              <th style={{ width: 44 }} aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <AutosaveScope key={r.id} showStamp={false}>
                <tr>
                  {cols.map((c) => (
                    <td key={c.k}>
                      <TextField
                        target={{ table: "duo_problems", id: r.id, field: c.k }}
                        label={c.l}
                        hideLabel
                        initial={(r[c.k] as string) ?? null}
                        multiline={c.k !== "problem" && c.k !== "since"}
                        rows={2}
                      />
                    </td>
                  ))}
                  <td>
                    <SliderField target={{ table: "duo_problems", id: r.id, field: "mental_load" }} label="Charge mentale" hideLabel initial={r.mental_load} />
                  </td>
                  <td>
                    <button
                      type="button"
                      aria-label="Supprimer la ligne"
                      style={{ border: 0, background: "none", cursor: "pointer", color: "var(--nl-muted)", padding: 10 }}
                      onClick={() => {
                        if (!confirm("Supprimer cette problématique ?")) return;
                        start(async () => {
                          const res = await deleteRow("duo_problems", r.id, `/admin/dossiers/${dogId}`);
                          if (!res.ok) toast(res.error, "error");
                          router.refresh();
                        });
                      }}
                    >
                      <Trash2 size={18} strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              </AutosaveScope>
            ))}
          </tbody>
        </table>
      </div>
      <Button
        variant="secondary"
        size="sm"
        style={{ marginTop: 12 }}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await addProblem(dogId);
            if (!r.ok) toast(r.error, "error");
            router.refresh();
          })
        }
      >
        <Plus size={16} /> Ajouter une problématique
      </Button>
    </div>
  );
}
