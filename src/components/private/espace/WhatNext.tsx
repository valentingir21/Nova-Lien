"use client";

import { useState, useTransition } from "react";
import { Check, Send } from "lucide-react";
import { submitRequest } from "@/app/espace-client/request-actions";
import { useToast } from "@/components/private/ui/Toast";
import x from "@/components/private/exercises/exercises.module.css";
import s from "./pages.module.css";

/** « Et après ? » : en fin de forfait, proposer d'en parler avec Amandine. Sans prix, sans pression. */
export function WhatNext({ dogId, dogName, already, readOnly }: { dogId: string; dogName: string; already: boolean; readOnly: boolean }) {
  const [sent, setSent] = useState(already);
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <div className={s.whatNext}>
      <h2>Et après ?</h2>
      <p>
        Il reste une séance dans votre forfait. Si vous souhaitez continuer à avancer avec {dogName}, ou simplement faire le point sur la suite, Amandine en parlera volontiers avec vous.
      </p>
      {sent ? (
        <p className={s.checkinDone}>
          <Check size={16} /> Amandine a reçu votre message, elle en reparlera avec vous.
        </p>
      ) : (
        <>
          <label className={x.field}>
            Un mot pour Amandine (facultatif)
            <textarea className={x.textarea} style={{ minHeight: 80 }} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder="Par exemple : on aimerait continuer le travail sur les rencontres." />
          </label>
          <button
            type="button"
            className={x.primary}
            style={{ marginTop: 12 }}
            disabled={readOnly || pending}
            onClick={() =>
              start(async () => {
                const r = await submitRequest({ kind: "renewal", dogId, body: body || "J'aimerais parler de la suite de l'accompagnement." });
                if (!r.ok) return toast(r.error, "error");
                setSent(true);
              })
            }
          >
            <Send size={17} /> En parler avec Amandine
          </button>
        </>
      )}
    </div>
  );
}
