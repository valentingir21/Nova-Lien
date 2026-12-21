"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, CalendarX2, Check, ChevronDown, Send } from "lucide-react";
import { submitRequest } from "@/app/espace-client/request-actions";
import { Sheet } from "@/components/private/exercises/Sheet";
import { useToast } from "@/components/private/ui/Toast";
import x from "@/components/private/exercises/exercises.module.css";
import s from "./pages.module.css";

/** Un seul bouton « Ajouter à mon agenda » avec le choix de l'agenda. */
export function AddToCalendar({ icsUrl, googleUrl, outlookUrl }: { icsUrl: string; googleUrl: string; outlookUrl: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.calMenu}>
      <button type="button" className={x.ghostBtn} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>
        <CalendarPlus size={17} strokeWidth={1.7} /> Ajouter à mon agenda <ChevronDown size={15} />
      </button>
      {open && (
        <div className={s.calMenuList} role="menu" onClick={() => setOpen(false)}>
          <a role="menuitem" href={icsUrl} download>
            Apple Calendrier (iPhone, Mac)
          </a>
          <a role="menuitem" href={googleUrl} target="_blank" rel="noopener noreferrer">
            Google Agenda
          </a>
          <a role="menuitem" href={outlookUrl} target="_blank" rel="noopener noreferrer">
            Outlook
          </a>
          <a role="menuitem" href={icsUrl} download>
            Fichier .ics (autre agenda)
          </a>
        </div>
      )}
    </div>
  );
}

/** « Je ne pourrai pas venir » : conditions d'annulation, message, disponibilités. */
export function CantCome({
  appointmentId,
  dogId,
  when,
  policy,
  pending,
  readOnly,
  compact,
}: {
  appointmentId: string;
  dogId: string;
  when: string;
  policy: string | null;
  pending: boolean;
  readOnly: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [avail, setAvail] = useState("");
  const [busy, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  if (pending)
    return (
      <span className={s.cantPending}>
        <Check size={15} /> Demande envoyée à Amandine
      </span>
    );
  return (
    <>
      <button type="button" className={x.ghostBtn} style={compact ? { minHeight: 40, fontSize: 13 } : undefined} onClick={() => setOpen(true)} disabled={readOnly}>
        <CalendarX2 size={16} strokeWidth={1.7} /> Je ne pourrai pas venir
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Je ne pourrai pas venir">
        <h2 className={x.sheetTitle}>Un empêchement ?</h2>
        <p className={x.sheetText}>Rendez-vous du {when}. Amandine reçoit votre demande et vous propose une autre date.</p>
        {policy && <p className={s.policyBox}>{policy}</p>}
        <label className={x.field}>
          Un mot pour Amandine (facultatif)
          <textarea className={x.textarea} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder="Par exemple : Nala est malade, ou un imprévu au travail." />
        </label>
        <label className={x.field}>
          Vos disponibilités pour reporter (facultatif)
          <input className={x.input} value={avail} onChange={(e) => setAvail(e.target.value)} maxLength={1000} placeholder="Par exemple : mardi ou jeudi après 17 h" />
        </label>
        <div className={x.sheetActions}>
          <button type="button" className={x.ghostBtn} onClick={() => setOpen(false)}>
            Annuler
          </button>
          <button
            type="button"
            className={x.primary}
            disabled={busy}
            onClick={() =>
              start(async () => {
                const r = await submitRequest({ kind: "cancellation", dogId, appointmentId, body, availability: avail });
                if (!r.ok) return toast(r.error, "error");
                toast("Demande envoyée à Amandine");
                setOpen(false);
                router.refresh();
              })
            }
          >
            <Send size={17} /> Prévenir Amandine
          </button>
        </div>
      </Sheet>
    </>
  );
}
