"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  fullName: z.string().min(2, "Nom requis"),
  phone: z.string().regex(/^(?:\+33|0)[1-9](?:\d{8})$/, "Numéro de téléphone invalide"),
  email: z.string().email("Email invalide"),
  address: z.string().trim().min(2, "Commune requise"),
  dogName: z.string().min(1, "Nom du chien requis"),
  dogBreed: z.string().min(1, "Race requise"),
  dogAge: z.string().min(1, "Âge requis"),
  dogSex: z.enum(["male", "female"], { error: "Sexe requis" }),
  dogNeutered: z.boolean(),
  servicesInterest: z.array(z.enum(["chiot", "pre-adoption", "reeducation", "renforcement-lien", "autre"])).min(1, "Sélectionnez au moins un service"),
  description: z.string().min(30, "Décrivez votre situation en au moins 30 caractères"),
  availability: z.array(z.object({
    date: z.string().min(1, "Date requise"),
    timeOfDay: z.enum(["morning", "afternoon", "evening"]),
    timeRange: z.string().optional(),
  })).min(5, "Indiquez au moins 5 créneaux"),
  rgpdConsent: z.literal(true, { error: "Vous devez accepter la politique de confidentialité" }),
});

type FormData = z.infer<typeof schema>;

const serviceOptions = [
  { value: "chiot", label: "Éducation chiot" },
  { value: "pre-adoption", label: "Pré-adoption" },
  { value: "reeducation", label: "Rééducation comportementale" },
  { value: "renforcement-lien", label: "Renforcement du lien" },
  { value: "autre", label: "Autre / Je ne sais pas encore" },
];

const timeOptions = [
  { value: "morning", label: "Matin" },
  { value: "afternoon", label: "Après-midi" },
  { value: "evening", label: "Soir" },
];

const inputStyle = {
  width: "100%",
  padding: "12px 16px",
  border: "1px solid #e8e4d4",
  borderRadius: 12,
  fontFamily: "var(--font-manrope), system-ui, sans-serif",
  fontSize: 16,
  color: "#1c2018",
  background: "#ffffff",
  boxSizing: "border-box" as const,
};

const labelStyle = {
  display: "block",
  fontFamily: "var(--font-manrope), system-ui, sans-serif",
  fontSize: 13,
  fontWeight: 600,
  color: "#4a4f3f",
  marginBottom: 6,
  letterSpacing: "0.01em",
};

const errorStyle = {
  fontFamily: "var(--font-manrope), system-ui, sans-serif",
  fontSize: 12,
  color: "#b55c3a",
  marginTop: 4,
};

const sectionTitleStyle = {
  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
  fontWeight: 600,
  fontSize: 20,
  color: "#1c2018",
  margin: "0 0 20px",
};

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  // Anti-spam : champ piège invisible et heure d'ouverture du formulaire (voir lib/contact/antispam).
  const honeypot = useRef<HTMLInputElement>(null);
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Après l'envoi : la page remonte sur le message (succès ou erreur), entièrement visible sous
  // l'en-tête fixe, et le focus y est placé pour les lecteurs d'écran.
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status !== "success" && status !== "error") return;
    const el = resultRef.current;
    if (!el) return;
    const header = document.querySelector<HTMLElement>(".sitenav")?.getBoundingClientRect().height ?? 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const room = window.innerHeight - header;
    const box = el.getBoundingClientRect();
    // Centré dans l'espace visible s'il y tient, sinon calé juste sous l'en-tête.
    const offset = box.height + 32 < room ? header + (room - box.height) / 2 : header + 16;
    window.scrollTo({ top: Math.max(0, box.top + window.scrollY - offset), behavior: reduce ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  }, [status]);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      servicesInterest: [],
      availability: [
        { date: "", timeOfDay: "morning", timeRange: "" },
        { date: "", timeOfDay: "morning", timeRange: "" },
        { date: "", timeOfDay: "morning", timeRange: "" },
        { date: "", timeOfDay: "morning", timeRange: "" },
        { date: "", timeOfDay: "morning", timeRange: "" },
      ],
      dogNeutered: false,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "availability" });
  const servicesWatch = watch("servicesInterest");

  const toggleService = (val: string) => {
    const current = servicesWatch || [];
    const typed = val as FormData["servicesInterest"][number];
    if (current.includes(typed)) {
      setValue("servicesInterest", current.filter((s) => s !== typed));
    } else {
      setValue("servicesInterest", [...current, typed]);
    }
  };

  const onSubmit = async (data: FormData) => {
    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, website: honeypot.current?.value ?? "", startedAt: startedAt.current }),
      });
      if (!res.ok) throw new Error();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <section className="cf-section" style={{ padding: "80px 56px", background: "#fbfaf4" }}>
        <style>{`@media (max-width: 768px) { .cf-section { padding-left: 20px !important; padding-right: 20px !important; } }`}</style>
        <div
          ref={resultRef}
          tabIndex={-1}
          role="status"
          style={{
            maxWidth: 640,
            margin: "0 auto",
            outline: "none",
            background: "#8f9e63",
            borderRadius: 28,
            padding: "56px 48px",
            textAlign: "center",
            color: "#fbfaf4",
          }}
        >
          <div style={{ width: 192, height: 192, margin: "0 auto 16px" }}>
            <Image src="/logo-novalien.png" alt="Nova Lien" width={192} height={192} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
          </div>
          <h2
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: 32,
              margin: "0 0 16px",
            }}
          >
            Message envoyé !
          </h2>
          <p
            style={{
              fontFamily: "var(--font-manrope), system-ui, sans-serif",
              fontSize: 17,
              lineHeight: 1.65,
              opacity: 0.95,
              margin: 0,
            }}
          >
            Merci pour votre message. Je vous répondrai dans les meilleurs délais,
            généralement sous 48h.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="cf-section" style={{ padding: "80px 56px", background: "#fbfaf4" }}>
      <style>{`
        @media (max-width: 768px) {
          .cf-section { padding-left: 20px !important; padding-right: 20px !important; padding-top: 56px !important; padding-bottom: 56px !important; }
          .cf-card { padding: 24px 18px !important; }
          .cf-grid2 { grid-template-columns: minmax(0, 1fr) !important; gap: 16px !important; }
          .cf-grid2 > * { min-width: 0; }
          .cf-avail { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto !important; gap: 8px !important; }
          .cf-avail > * { min-width: 0; }
          .cf-avail > :first-child { grid-column: 1 / -1; }
          .cf-section input, .cf-section select, .cf-section textarea { max-width: 100%; min-width: 0; }
        }
      `}</style>
      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <div style={{ marginBottom: 48 }}>
          <div
            style={{
              display: "inline-flex",
              gap: 10,
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: 999,
              background: "#dde2ce",
              fontFamily: "var(--font-manrope), system-ui, sans-serif",
              fontSize: 13,
              fontWeight: 500,
              color: "#4a4f3f",
              marginBottom: 16,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: 99, background: "#8f9e63", flexShrink: 0 }} />
            Formulaire de contact
          </div>
          <h2
            style={{
              fontFamily: "var(--font-quicksand), system-ui, sans-serif",
              fontWeight: 600,
              fontSize: "clamp(32px, 4vw, 48px)",
              lineHeight: 1.05,
              color: "#1c2018",
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Parlez-moi de vous
            <br />
            <span style={{ color: "#6b7a44" }}>
              et de votre chien.
            </span>
          </h2>
          <p
            style={{
              fontFamily: "var(--font-manrope), system-ui, sans-serif",
              fontSize: 15,
              lineHeight: 1.65,
              color: "#7a7f6b",
              marginTop: 12,
              fontStyle: "italic",
            }}
          >
            Je vous recontacte dans les 48h pour convenir ensemble d&apos;un rendez-vous.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ position: "relative" }}>
          {/* Champ piège : invisible pour les visiteurs, rempli seulement par les robots. */}
          <div aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none", clipPath: "inset(50%)" }}>
            <label>
              Site web
              <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>

            {/* Section 1 : Vos coordonnées */}
            <div className="cf-card" style={{ background: "#ffffff", border: "1px solid #e8e4d4", borderRadius: 24, padding: "32px 36px" }}>
              <p style={sectionTitleStyle}>Vos coordonnées</p>
              <div className="cf-grid2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <div>
                  <label htmlFor="cf-fullName" style={labelStyle}>Nom et prénom *</label>
                  <input id="cf-fullName" aria-invalid={errors.fullName ? true : undefined} {...register("fullName")} placeholder="Marie Dupont" style={inputStyle} />
                  {errors.fullName && <p style={errorStyle}>{errors.fullName.message}</p>}
                </div>
                <div>
                  <label htmlFor="cf-phone" style={labelStyle}>Téléphone *</label>
                  <input id="cf-phone" aria-invalid={errors.phone ? true : undefined} {...register("phone")} placeholder="06 12 34 56 78" style={inputStyle} />
                  {errors.phone && <p style={errorStyle}>{errors.phone.message}</p>}
                </div>
                <div>
                  <label htmlFor="cf-email" style={labelStyle}>Email *</label>
                  <input id="cf-email" aria-invalid={errors.email ? true : undefined} {...register("email")} type="email" placeholder="marie@example.com" style={inputStyle} />
                  {errors.email && <p style={errorStyle}>{errors.email.message}</p>}
                </div>
                <div>
                  <label htmlFor="cf-address" style={labelStyle}>Commune *</label>
                  <input id="cf-address" aria-invalid={errors.address ? true : undefined} {...register("address")} placeholder="Dijon" autoComplete="address-level2" style={inputStyle} />
                  {errors.address && <p style={errorStyle}>{errors.address.message}</p>}
                </div>
              </div>
            </div>

            {/* Section 2 : Votre chien */}
            <div className="cf-card" style={{ background: "#ffffff", border: "1px solid #e8e4d4", borderRadius: 24, padding: "32px 36px" }}>
              <p style={sectionTitleStyle}>Votre chien</p>
              <div className="cf-grid2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <div>
                  <label htmlFor="cf-dogName" style={labelStyle}>Nom du chien *</label>
                  <input id="cf-dogName" aria-invalid={errors.dogName ? true : undefined} {...register("dogName")} placeholder="Rex" style={inputStyle} />
                  {errors.dogName && <p style={errorStyle}>{errors.dogName.message}</p>}
                </div>
                <div>
                  <label htmlFor="cf-dogBreed" style={labelStyle}>Race *</label>
                  <input id="cf-dogBreed" aria-invalid={errors.dogBreed ? true : undefined} {...register("dogBreed")} placeholder="Berger Australien" style={inputStyle} />
                  {errors.dogBreed && <p style={errorStyle}>{errors.dogBreed.message}</p>}
                </div>
                <div>
                  <label htmlFor="cf-dogAge" style={labelStyle}>Âge *</label>
                  <input id="cf-dogAge" aria-invalid={errors.dogAge ? true : undefined} {...register("dogAge")} placeholder="2 ans" style={inputStyle} />
                  {errors.dogAge && <p style={errorStyle}>{errors.dogAge.message}</p>}
                </div>
                <div>
                  <label htmlFor="cf-dogSex" style={labelStyle}>Sexe *</label>
                  <select id="cf-dogSex" aria-invalid={errors.dogSex ? true : undefined} {...register("dogSex")} defaultValue="" style={inputStyle}>
                    <option value="" disabled>Sélectionner</option>
                    <option value="male">Mâle</option>
                    <option value="female">Femelle</option>
                  </select>
                  {errors.dogSex && <p style={errorStyle}>{errors.dogSex.message}</p>}
                </div>
              </div>
              <div style={{ marginTop: 20 }}>
                <label style={{ ...labelStyle, display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <input {...register("dogNeutered")} type="checkbox" style={{ width: 18, height: 18, accentColor: "#8f9e63" }} />
                  Stérilisé(e) / castré
                </label>
              </div>
            </div>

            {/* Section 3 : Objet de la demande */}
            <div className="cf-card" style={{ background: "#ffffff", border: "1px solid #e8e4d4", borderRadius: 24, padding: "32px 36px" }}>
              <p style={sectionTitleStyle}>Ce qui vous amène *</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 24 }}>
                {serviceOptions.map((s) => {
                  const active = (servicesWatch || []).includes(s.value as FormData["servicesInterest"][number]);
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => toggleService(s.value)}
                      style={{
                        padding: "10px 18px",
                        borderRadius: 999,
                        border: active ? "2px solid #8f9e63" : "1px solid #e8e4d4",
                        background: active ? "#dde2ce" : "#ffffff",
                        color: active ? "#4a5c2e" : "#4a4f3f",
                        fontFamily: "var(--font-manrope), system-ui, sans-serif",
                        fontSize: 14,
                        fontWeight: active ? 600 : 400,
                        cursor: "pointer",
                        transition: "all 0.15s",
                      }}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              {errors.servicesInterest && <p style={errorStyle}>{errors.servicesInterest.message}</p>}

              <div>
                <label htmlFor="cf-description" style={labelStyle}>Décrivez votre situation *</label>
                <textarea id="cf-description" aria-invalid={errors.description ? true : undefined} {...register("description")}
                  rows={6}
                  placeholder="Racontez votre situation ici…"
                  style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                />
                {errors.description && <p style={errorStyle}>{errors.description.message}</p>}
              </div>
            </div>

            {/* Section 4 : Disponibilités */}
            <div className="cf-card" style={{ background: "#ffffff", border: "1px solid #e8e4d4", borderRadius: 24, padding: "32px 36px" }}>
              <p style={sectionTitleStyle}>Vos disponibilités *</p>
              <p style={{ fontFamily: "var(--font-manrope), system-ui, sans-serif", fontSize: 14, color: "#7a7f6b", marginTop: -10, marginBottom: 20 }}>
                Indiquez 5 créneaux minimum préférentiels (non contractuels). Vous pouvez en ajouter davantage.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {fields.map((field, i) => (
                  <div key={field.id} className="cf-avail" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 12, alignItems: "end" }}>
                    <div>
                      {i === 0 && <label style={labelStyle}>Date souhaitée</label>}
                      <input
                        aria-label={`Date souhaitée, créneau ${i + 1}`}
                        {...register(`availability.${i}.date`)}
                        type="date"
                        style={inputStyle}
                      />
                      {errors.availability?.[i]?.date && (
                        <p style={errorStyle}>{errors.availability[i]?.date?.message}</p>
                      )}
                    </div>
                    <div>
                      {i === 0 && <label style={labelStyle}>Moment</label>}
                      <select aria-label={`Moment, créneau ${i + 1}`} {...register(`availability.${i}.timeOfDay`)} style={inputStyle}>
                        {timeOptions.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      {i === 0 && <label style={labelStyle}>Tranche horaire</label>}
                      <input
                        aria-label={`Tranche horaire, créneau ${i + 1}`}
                        {...register(`availability.${i}.timeRange`)}
                        placeholder="ex. 9h-11h"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      {i === 0 && <div style={{ height: 25 }} />}
                      {fields.length > 5 && (
                        <button
                          type="button"
                          onClick={() => remove(i)}
                          style={{
                            padding: "12px 14px",
                            borderRadius: 10,
                            border: "1px solid #e8e4d4",
                            background: "#ffffff",
                            color: "#b55c3a",
                            cursor: "pointer",
                            fontSize: 16,
                            lineHeight: 1,
                          }}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => append({ date: "", timeOfDay: "morning", timeRange: "" })}
                style={{
                  marginTop: 12,
                  padding: "10px 18px",
                  borderRadius: 10,
                  border: "1px dashed #c8c4b4",
                  background: "transparent",
                  color: "#6b7a44",
                  fontFamily: "var(--font-manrope), system-ui, sans-serif",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                + Ajouter un créneau
              </button>
              {errors.availability && !Array.isArray(errors.availability) && (
                <p style={errorStyle}>{errors.availability.message}</p>
              )}
            </div>

            {/* RGPD + Submit */}
            <div>
              <label style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer" }}>
                <input
                  {...register("rgpdConsent")}
                  type="checkbox"
                  style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0, accentColor: "#8f9e63" }}
                />
                <span
                  style={{
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 13,
                    color: "#4a4f3f",
                    lineHeight: 1.6,
                  }}
                >
                  J&apos;accepte que mes données soient utilisées par Nova Lien dans le cadre de ma demande de contact,
                  conformément à la{" "}
                  <a href="/confidentialite" style={{ color: "#6b7a44", textDecoration: "underline" }}>
                    politique de confidentialité
                  </a>
                  . *
                </span>
              </label>
              {errors.rgpdConsent && <p style={errorStyle}>{errors.rgpdConsent.message}</p>}

              {status === "error" && (
                <div
                  ref={resultRef}
                  tabIndex={-1}
                  role="alert"
                  style={{
                    outline: "none",
                    marginTop: 16,
                    padding: "14px 18px",
                    borderRadius: 12,
                    background: "#fff0ec",
                    border: "1px solid #f5c4b4",
                    fontFamily: "var(--font-manrope), system-ui, sans-serif",
                    fontSize: 14,
                    color: "#b55c3a",
                  }}
                >
                  Une erreur est survenue. Veuillez réessayer ou me contacter directement par téléphone.
                </div>
              )}

              <button
                type="submit"
                disabled={status === "loading"}
                style={{
                  marginTop: 24,
                  padding: "16px 40px",
                  borderRadius: 999,
                  border: "none",
                  background: status === "loading" ? "#aab87a" : "#8f9e63",
                  color: "#fbfaf4",
                  fontFamily: "var(--font-quicksand), system-ui, sans-serif",
                  fontSize: 17,
                  fontWeight: 600,
                  cursor: status === "loading" ? "not-allowed" : "pointer",
                  letterSpacing: "0.01em",
                  transition: "background 0.2s",
                }}
              >
                {status === "loading" ? "Envoi en cours…" : "Envoyer ma demande →"}
              </button>
            </div>

          </div>
        </form>
      </div>
    </section>
  );
}
