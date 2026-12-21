"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Mail, KeyRound } from "lucide-react";
import { signInWithPassword, sendMagicLink, type AuthState } from "./actions";
import { Button } from "@/components/private/ui";
import f from "@/components/private/fields/fields.module.css";
import s from "./connexion.module.css";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  // L'e-mail est gardé après une erreur (sinon React vide le formulaire à chaque envoi).
  const [email, setEmail] = useState("");
  const [pwState, pwAction, pwPending] = useActionState<AuthState, FormData>(signInWithPassword, undefined);
  const [mlState, mlAction, mlPending] = useActionState<AuthState, FormData>(sendMagicLink, undefined);
  const state = mode === "password" ? pwState : mlState;

  return (
    <>
      <div className={s.tabs} role="tablist" aria-label="Mode de connexion">
        <button type="button" role="tab" aria-selected={mode === "password"} className={`${s.tab} ${mode === "password" ? s.tabOn : ""}`} onClick={() => setMode("password")}>
          Mot de passe
        </button>
        <button type="button" role="tab" aria-selected={mode === "magic"} className={`${s.tab} ${mode === "magic" ? s.tabOn : ""}`} onClick={() => setMode("magic")}>
          Lien par e-mail
        </button>
      </div>

      <form action={mode === "password" ? pwAction : mlAction} className={s.form} noValidate>
        {notice && !state && <p className={s.info}>{notice}</p>}
        {state?.error && (
          <p className={s.error} role="alert">
            {state.error}
          </p>
        )}
        {state?.info && (
          <p className={s.info} role="status">
            {state.info}
          </p>
        )}
        <input type="hidden" name="next" value={next ?? ""} />
        <div className={f.field}>
          <label htmlFor="email" className={f.label}>
            Adresse e-mail
          </label>
          <input id="email" name="email" type="email" autoComplete="email" inputMode="email" required className={f.input} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode === "password" ? (
          <>
            <div className={f.field}>
              <label htmlFor="password" className={f.label}>
                Mot de passe
              </label>
              <input id="password" name="password" type="password" autoComplete="current-password" required className={f.input} />
            </div>
            <Button type="submit" block disabled={pwPending}>
              <KeyRound size={18} strokeWidth={1.5} /> {pwPending ? "Connexion…" : "Me connecter"}
            </Button>
          </>
        ) : (
          <>
            <p className={f.hint}>Recevez un lien de connexion sécurisé, valable 24 heures, sans mot de passe.</p>
            <Button type="submit" block disabled={mlPending}>
              <Mail size={18} strokeWidth={1.5} /> {mlPending ? "Envoi…" : "Recevoir mon lien"}
            </Button>
          </>
        )}
      </form>
      <div className={s.links}>
        <Link href="/connexion/mot-de-passe-oublie">Mot de passe oublié ?</Link>
      </div>
    </>
  );
}
