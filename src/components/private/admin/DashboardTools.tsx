"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, X } from "lucide-react";
import { cancelFromRequest, markAppointmentDone, markRequestDone } from "@/app/admin/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";

function useRun() {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  return {
    pending,
    run: (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
      start(async () => {
        const r = await fn();
        toast(r.ok ? ok : (r.error ?? "Action impossible."), r.ok ? undefined : "error");
        router.refresh();
      }),
  };
}

export function RequestDone({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => markRequestDone(id), "Marqué comme traité")}>
      <CheckCheck size={15} /> Traité
    </Button>
  );
}

export function CancelFromRequest({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => confirm("Annuler ce rendez-vous ? Le client sera prévenu.") && run(() => cancelFromRequest(id), "Rendez-vous annulé, client prévenu")}>
      <X size={15} /> Annuler le rendez-vous
    </Button>
  );
}

export function MarkDone({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => markAppointmentDone(id), "Rendez-vous marqué comme réalisé")}>
      <Check size={15} /> Marquer comme réalisé
    </Button>
  );
}
