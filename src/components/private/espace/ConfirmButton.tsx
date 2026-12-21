"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { confirmAppointment } from "@/app/espace-client/actions";
import { Button } from "@/components/private/ui";
import { useToast } from "@/components/private/ui/Toast";

export function ConfirmButton({ appointmentId, readOnly, size = "md", block }: { appointmentId: string; readOnly?: boolean; size?: "md" | "sm"; block?: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      size={size}
      block={block}
      disabled={readOnly || pending}
      onClick={() =>
        start(async () => {
          const res = await confirmAppointment(appointmentId);
          toast(res.ok ? "Rendez-vous confirmé, merci !" : res.error, res.ok ? "success" : "error");
        })
      }
    >
      <Check size={16} strokeWidth={2} /> {pending ? "Un instant…" : "Je confirme"}
    </Button>
  );
}
