"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { addPackage, deleteRow } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";

/** Forfaits du catalogue (Réglages > Catalogue des prestations), en un clic ; prix prérempli et modifiable. */
export function AddPackage({ dogId, catalog }: { dogId: string; catalog: { id: string; title: string; sessions: number; cents: number }[] }) {
  const PRESETS = [...catalog, { id: "", title: "Forfait personnalisé", sessions: 1, cents: 0 }];
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {PRESETS.map((p) => (
        <Button
          key={p.title}
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await addPackage(dogId, { title: p.title, sessions: p.sessions, cents: p.cents, catalogId: p.id || null });
              toast(r.ok ? "Forfait ajouté." : r.error, r.ok ? "success" : "error");
              router.refresh();
            })
          }
        >
          <Plus size={14} /> {p.title.replace("Forfait ", "")}
        </Button>
      ))}
    </div>
  );
}

export function DeleteButton({ table, id, path, label, confirmText }: { table: Parameters<typeof deleteRow>[0]; id: string; path: string; label: string; confirmText: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm(confirmText)) return;
        start(async () => {
          const r = await deleteRow(table, id, path);
          if (!r.ok) toast(r.error, "error");
          router.refresh();
        });
      }}
    >
      <Trash2 size={14} /> {label}
    </Button>
  );
}
