"use client";

import { useActionState } from "react";
import { Button } from "@/components/private/ui";
import f from "@/components/private/fields/fields.module.css";
import type { AuthState } from "./actions";
import s from "./connexion.module.css";

type Field = { name: string; label: string; type: string; autoComplete?: string; hint?: string };

export function SimpleForm({
  action,
  fields,
  submit,
}: {
  action: (state: AuthState, form: FormData) => Promise<AuthState>;
  fields: Field[];
  submit: string;
}) {
  const [state, run, pending] = useActionState<AuthState, FormData>(action, undefined);
  return (
    <form action={run} className={s.form} noValidate>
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
      {fields.map((fd) => (
        <div key={fd.name} className={f.field}>
          <label htmlFor={fd.name} className={f.label}>
            {fd.label}
          </label>
          <input id={fd.name} name={fd.name} type={fd.type} autoComplete={fd.autoComplete} required className={f.input} />
          {fd.hint && <span className={f.hint}>{fd.hint}</span>}
        </div>
      ))}
      <Button type="submit" block disabled={pending}>
        {pending ? "Un instant…" : submit}
      </Button>
    </form>
  );
}
