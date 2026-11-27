"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createPlace, createTemplate, deleteResource, setTestimonialStatus, toggleAssignment } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";

function useRun() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okMsg?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast(r.error ?? "Erreur", "error");
      else if (okMsg) toast(okMsg);
      router.refresh();
    });
  return { pending, run };
}

export function NewTemplate({ kind, section, label }: { kind: "exercise" | "phrase"; section?: string; label: string }) {
  const { pending, run } = useRun();
  return (
    <Button variant="secondary" size="sm" disabled={pending} onClick={() => run(() => createTemplate(kind, section))}>
      <Plus size={14} /> {label}
    </Button>
  );
}

export function NewPlace() {
  const { pending, run } = useRun();
  return (
    <Button disabled={pending} onClick={() => run(() => createPlace())}>
      <Plus size={16} /> Nouveau lieu
    </Button>
  );
}

export function RemoveResource({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <Button variant="ghost" size="sm" disabled={pending} onClick={() => confirm("Supprimer cette ressource ?") && run(() => deleteResource(id))}>
      <Trash2 size={14} /> Supprimer
    </Button>
  );
}

export function Assignments({ resourceId, dogs, assigned }: { resourceId: string; dogs: { id: string; label: string }[]; assigned: string[] }) {
  const { pending, run } = useRun();
  return (
    <div className={f.chips} style={{ opacity: pending ? 0.6 : 1 }}>
      {dogs.map((d) => {
        const on = assigned.includes(d.id);
        return (
          <label key={d.id} className={`${f.chip} ${on ? f.chipOn : ""}`}>
            <input type="checkbox" checked={on} onChange={() => run(() => toggleAssignment(resourceId, d.id, !on))} />
            {d.label}
          </label>
        );
      })}
    </div>
  );
}

export function TestimonialActions({ id, status }: { id: string; status: string }) {
  const { pending, run } = useRun();
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {status !== "published" && (
        <Button size="sm" disabled={pending} onClick={() => run(() => setTestimonialStatus(id, "published"), "Avis publié sur le site.")}>
          Publier sur le site
        </Button>
      )}
      {status === "published" && (
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => setTestimonialStatus(id, "pending"), "Avis retiré du site.")}>
          Retirer du site
        </Button>
      )}
      {status !== "rejected" && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setTestimonialStatus(id, "rejected"))}>
          Ne pas publier
        </Button>
      )}
    </div>
  );
}
