"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Dog, UserRound, Camera } from "lucide-react";
import { createDossier, setDogPhoto } from "@/app/admin/actions";
import { Button, Card } from "@/components/private/ui";
import { Uploader } from "@/components/private/media/Uploader";
import { useToast } from "@/components/private/ui/Toast";
import f from "@/components/private/fields/fields.module.css";

type F = Record<string, string>;
const field = (form: F, set: (f: F) => void, name: string, label: string, opts: { type?: string; full?: boolean; required?: boolean; placeholder?: string } = {}) => (
  <div className={`${f.field} ${opts.full ? f.full : ""}`}>
    <label className={f.label} htmlFor={name}>
      {label}
      {opts.required ? " *" : ""}
    </label>
    <input id={name} className={f.input} type={opts.type ?? "text"} value={form[name] ?? ""} placeholder={opts.placeholder} onChange={(e) => set({ ...form, [name]: e.target.value })} />
  </div>
);

export function Wizard() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<F>({});
  const [dogId, setDogId] = useState<string | null>(null);
  const [photoOk, setPhotoOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const steps = [
    { t: "Propriétaire", i: UserRound },
    { t: "Chien", i: Dog },
    { t: "Photo", i: Camera },
  ];

  const create = () =>
    start(async () => {
      setError(null);
      const res = await createDossier({
        first_name: form.first_name ?? "",
        last_name: form.last_name ?? "",
        email: form.email ?? "",
        phone: form.phone,
        address: form.address,
        bilan_date: form.bilan_date ?? "",
        dog_name: form.dog_name ?? "",
        dog_sex: (form.dog_sex as "male" | "female" | "") ?? "",
        dog_breed: form.dog_breed,
        dog_age: form.dog_age,
      });
      if (!res.ok) return setError(res.error);
      setDogId(res.dogId);
      setStep(2);
    });

  return (
    <Card pad="lg" style={{ maxWidth: 760 }}>
      <ol style={{ display: "flex", gap: 8, listStyle: "none", padding: 0, margin: "0 0 24px", flexWrap: "wrap" }}>
        {steps.map((s, i) => (
          <li
            key={s.t}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 14px",
              borderRadius: 999,
              fontSize: 14,
              fontWeight: 600,
              background: i === step ? "var(--nl-sage)" : i < step ? "var(--nl-sage-soft)" : "var(--nl-cream-soft)",
              color: i === step ? "#fff" : "var(--nl-body)",
            }}
          >
            {i < step ? <Check size={15} strokeWidth={2.2} /> : <s.i size={15} strokeWidth={1.8} />} {s.t}
          </li>
        ))}
      </ol>

      {error && (
        <p role="alert" style={{ padding: "10px 14px", borderRadius: 12, background: "var(--nl-danger-soft)", color: "var(--nl-danger)", marginBottom: 14, fontSize: 14 }}>
          {error}
        </p>
      )}

      {step === 0 && (
        <div className={f.grid}>
          {field(form, setForm, "first_name", "Prénom", { required: true })}
          {field(form, setForm, "last_name", "Nom")}
          {field(form, setForm, "email", "E-mail", { type: "email" })}
          {field(form, setForm, "phone", "Téléphone", { type: "tel" })}
          {field(form, setForm, "address", "Adresse postale", { full: true })}
          {field(form, setForm, "bilan_date", "Date du rendez-vous bilan", { type: "date" })}
        </div>
      )}
      {step === 1 && (
        <div className={f.grid}>
          {field(form, setForm, "dog_name", "Nom du chien", { required: true })}
          <div className={f.field}>
            <label className={f.label} htmlFor="dog_sex">Sexe</label>
            <select id="dog_sex" className={f.input} value={form.dog_sex ?? ""} onChange={(e) => setForm({ ...form, dog_sex: e.target.value })}>
              <option value="">Choisir…</option>
              <option value="female">Femelle</option>
              <option value="male">Mâle</option>
            </select>
          </div>
          {field(form, setForm, "dog_breed", "Race ou type croisé")}
          {field(form, setForm, "dog_age", "Âge", { placeholder: "Ex. 3 ans, 5 mois" })}
        </div>
      )}
      {step === 2 && dogId && (
        <div>
          <p style={{ marginBottom: 14, color: "var(--nl-body)" }}>
            Le dossier est créé. Ajoutez la photo de {form.dog_name} : c&apos;est l&apos;élément central de l&apos;espace du client.
          </p>
          {photoOk ? (
            <p style={{ padding: 14, borderRadius: 14, background: "var(--nl-sage-mist)", color: "var(--nl-sage-dark)", fontWeight: 600 }}>Photo enregistrée.</p>
          ) : (
            <Uploader
              bucket="dog-photos"
              prefix={dogId}
              accept="image/*"
              multiple={false}
              capture
              label="Photo du chien"
              onUploaded={async (u) => {
                const r = await setDogPhoto(dogId, u.path);
                if (!r.ok) toast(r.error, "error");
                else setPhotoOk(true);
              }}
            />
          )}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24, gap: 8 }}>
        {step === 1 ? (
          <Button variant="ghost" onClick={() => setStep(0)}>
            <ArrowLeft size={16} /> Retour
          </Button>
        ) : (
          <span />
        )}
        {step === 0 && (
          <Button onClick={() => (form.first_name?.trim() ? setStep(1) : setError("Le prénom du propriétaire est requis."))}>
            Continuer <ArrowRight size={16} />
          </Button>
        )}
        {step === 1 && (
          <Button onClick={create} disabled={pending || !form.dog_name?.trim()}>
            {pending ? "Création…" : "Créer le dossier"} <ArrowRight size={16} />
          </Button>
        )}
        {step === 2 && dogId && (
          <Button onClick={() => router.push(`/admin/dossiers/${dogId}`)}>
            {photoOk ? "Ouvrir le dossier" : "Passer et ouvrir le dossier"} <ArrowRight size={16} />
          </Button>
        )}
      </div>
    </Card>
  );
}
