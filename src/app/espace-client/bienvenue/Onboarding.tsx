"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, BellRing, CalendarDays, Dog, MessageSquare, NotebookPen, PawPrint, ShieldCheck } from "lucide-react";
import { completeOnboarding } from "../actions";
import { Button } from "@/components/private/ui";
import { Brand } from "@/components/private/brand/Brand";
import f from "@/components/private/fields/fields.module.css";
import s from "./onboarding.module.css";

export function Onboarding({ firstName, dogName, photo }: { firstName: string; dogName: string; photo: string | null }) {
  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState(false);
  const [email, setEmail] = useState(true);
  const [state, action, pending] = useActionState(completeOnboarding, undefined);
  const reduce = useReducedMotion();
  const steps = ["Bienvenue", "Vos données", "Vos notifications"];

  return (
    <div className={s.page}>
      <header className={s.head}>
        <Brand href="/espace-client/bienvenue" />
      </header>
      <main className={s.main}>
        <div className={s.card}>
          <ol className={s.steps} aria-label="Étapes">
            {steps.map((label, i) => (
              <li key={label} className={`${s.step} ${i <= step ? s.stepOn : ""}`} aria-current={i === step ? "step" : undefined}>
                <span className="nl-visually-hidden">{label}</span>
              </li>
            ))}
          </ol>
          <form action={action}>
            <input type="hidden" name="consent" value={consent ? "on" : ""} />
            <input type="hidden" name="notify_email" value={email ? "on" : ""} />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                {step === 0 && (
                  <section>
                    <div className={s.photo}>
                      {photo ? <Image src={photo} alt={`Photo de ${dogName}`} fill sizes="200px" priority /> : <Dog size={56} strokeWidth={1.2} />}
                    </div>
                    <p className={s.eyebrow}>Bienvenue, {firstName} !</p>
                    <h1 className={s.title}>L&apos;espace de {dogName} 🐾</h1>
                    <p className={s.lead}>Un espace pour mieux se comprendre, suivre votre évolution et renforcer votre lien. Voici ce que vous y trouverez :</p>
                    <ul className={s.features}>
                      <li>
                        <NotebookPen size={20} strokeWidth={1.5} /> Le compte rendu de chaque séance, clair et à relire quand vous voulez.
                      </li>
                      <li>
                        <PawPrint size={20} strokeWidth={1.5} /> Vos exercices à cocher au fil des jours, avec les fiches pour vous guider.
                      </li>
                      <li>
                        <CalendarDays size={20} strokeWidth={1.5} /> Vos rendez-vous, à confirmer en un clic.
                      </li>
                      <li>
                        <MessageSquare size={20} strokeWidth={1.5} /> Un espace pour me faire vos retours entre deux séances.
                      </li>
                    </ul>
                  </section>
                )}
                {step === 1 && (
                  <section>
                    <span className={s.icon}>
                      <ShieldCheck size={28} strokeWidth={1.4} />
                    </span>
                    <h1 className={s.title}>Vos données, en toute confiance</h1>
                    <p className={s.lead}>
                      Les informations de votre dossier (coordonnées, foyer, informations sur {dogName}, observations de séance, photos et vidéos) servent
                      uniquement au suivi de votre accompagnement. Elles sont hébergées dans l&apos;Union européenne et ne sont jamais revendues.
                    </p>
                    <p className={s.lead}>
                      Vous pouvez à tout moment les consulter, les télécharger ou demander leur suppression depuis « Mon compte ».{" "}
                      <Link href="/confidentialite" target="_blank">
                        Lire la politique de confidentialité
                      </Link>
                    </p>
                    <label className={s.consent}>
                      <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                      <span>J&apos;ai lu et j&apos;accepte l&apos;utilisation de mes données pour le suivi de mon accompagnement.</span>
                    </label>
                  </section>
                )}
                {step === 2 && (
                  <section>
                    <span className={s.icon}>
                      <BellRing size={28} strokeWidth={1.4} />
                    </span>
                    <h1 className={s.title}>Comment souhaitez-vous être prévenu(e) ?</h1>
                    <p className={s.lead}>Quand un compte rendu est disponible, quand un rendez-vous est à confirmer, et deux jours avant chaque séance.</p>
                    <div className={f.chips} style={{ marginTop: 18 }}>
                      <label className={`${f.chip} ${email ? f.chipOn : ""}`}>
                        <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} />
                        <span className={f.check} aria-hidden="true">
                          {email && "✓"}
                        </span>
                        Par e-mail
                      </label>
                      <label className={`${f.chip} ${f.chipDisabled}`} aria-disabled="true">
                        <input type="checkbox" disabled />
                        <span className={f.check} aria-hidden="true" />
                        Par SMS <em className={s.soon}>bientôt disponible</em>
                      </label>
                    </div>
                    <p className={s.note}>Vous pourrez changer d&apos;avis à tout moment dans « Mon compte ».</p>
                  </section>
                )}
              </motion.div>
            </AnimatePresence>

            {state?.error && (
              <p className={s.error} role="alert">
                {state.error}
              </p>
            )}

            <div className={s.actions}>
              {step > 0 ? (
                <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
                  <ArrowLeft size={16} strokeWidth={1.8} /> Retour
                </Button>
              ) : (
                <span />
              )}
              {step < 2 ? (
                <Button key="next" type="button" onClick={() => setStep(step + 1)} disabled={step === 1 && !consent}>
                  Continuer <ArrowRight size={16} strokeWidth={1.8} />
                </Button>
              ) : (
                <Button key="submit" type="submit" disabled={pending || !consent}>
                  {pending ? "Un instant…" : "Découvrir mon espace"} <ArrowRight size={16} strokeWidth={1.8} />
                </Button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
