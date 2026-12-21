"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, PencilLine, Send } from "lucide-react";
import { submitRequest, updateMyContact } from "@/app/espace-client/request-actions";
import { Sheet } from "@/components/private/exercises/Sheet";
import { useToast } from "@/components/private/ui/Toast";
import x from "@/components/private/exercises/exercises.module.css";

/** « Signaler une correction » : exercice du droit de rectification, sans attendre la séance. */
export function CorrectionRequest({ dogId, readOnly }: { dogId: string; readOnly: boolean }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <>
      <button type="button" className={x.ghostBtn} onClick={() => setOpen(true)} disabled={readOnly}>
        <PencilLine size={17} strokeWidth={1.7} /> Signaler une correction
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Signaler une correction">
        <h2 className={x.sheetTitle}>Une information à corriger ?</h2>
        {sent ? (
          <p className={x.sheetText}>
            <Check size={16} /> C&apos;est transmis à Amandine. Elle mettra la fiche à jour et vous le verrez ici.
          </p>
        ) : (
          <>
            <p className={x.sheetText}>Dites ce qui n&apos;est pas juste et la bonne information : Amandine mettra la fiche à jour.</p>
            <label className={x.field}>
              Ce qu&apos;il faut corriger
              <textarea className={x.textarea} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder="Par exemple : Nala pèse maintenant 24 kg." />
            </label>
            <div className={x.sheetActions}>
              <button type="button" className={x.ghostBtn} onClick={() => setOpen(false)}>
                Annuler
              </button>
              <button
                type="button"
                className={x.primary}
                disabled={pending || body.trim().length < 3}
                onClick={() =>
                  start(async () => {
                    const r = await submitRequest({ kind: "correction", dogId, body });
                    if (!r.ok) toast(r.error, "error");
                    else setSent(true);
                  })
                }
              >
                <Send size={17} /> Envoyer à Amandine
              </button>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}

const PREFS = [
  { v: "any", l: "Peu importe" },
  { v: "phone", l: "Appel" },
  { v: "sms", l: "SMS" },
  { v: "email", l: "E-mail" },
];

/** Le client met à jour lui-même téléphone, adresse et préférence de contact. */
export function ContactEditor({ initial, readOnly }: { initial: { phone: string | null; address: string | null; preference: string | null }; readOnly: boolean }) {
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [address, setAddress] = useState(initial.address ?? "");
  const [pref, setPref] = useState<string | null>(initial.preference);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const dirty = phone !== (initial.phone ?? "") || address !== (initial.address ?? "") || pref !== initial.preference;
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <label className={x.field} style={{ marginTop: 0 }}>
        Téléphone
        <input className={x.input} type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={readOnly} />
      </label>
      <label className={x.field}>
        Adresse (lieu des séances à domicile)
        <input className={x.input} autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} disabled={readOnly} />
      </label>
      <div className={x.field}>
        Comment préférez-vous être contacté(e) ?
        <div className={x.chips}>
          {PREFS.map((p) => (
            <button key={p.v} type="button" className={`${x.chip} ${pref === p.v ? x.chipOn : ""}`} aria-pressed={pref === p.v} onClick={() => setPref(p.v)} disabled={readOnly}>
              {p.l}
            </button>
          ))}
        </div>
      </div>
      <div className={x.sheetActions} style={{ justifyContent: "flex-start" }}>
        <button
          type="button"
          className={x.primary}
          disabled={readOnly || pending || !dirty}
          onClick={() =>
            start(async () => {
              const r = await updateMyContact({ phone, address, preference: pref as "any" | null });
              if (!r.ok) toast(r.error, "error");
              else {
                toast("Coordonnées enregistrées, Amandine est prévenue");
                router.refresh();
              }
            })
          }
        >
          <Check size={17} /> Enregistrer
        </button>
      </div>
    </div>
  );
}
