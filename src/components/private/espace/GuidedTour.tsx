"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Footprints, House, NotebookPen, Smartphone, X } from "lucide-react";
import { markTourDone } from "@/app/espace-client/request-actions";
import { Sheet } from "@/components/private/exercises/Sheet";
import { InstallGuide } from "./InstallGuide";
import x from "@/components/private/exercises/exercises.module.css";
import s from "./pages.module.css";

/**
 * Visite guidée après le consentement : 3 écrans (accueil, exercices, séances)
 * puis l'installation sur le téléphone. Relançable depuis « Mon compte ».
 */
export function GuidedTour({ dogName, firstName }: { dogName: string; firstName: string }) {
  const [open, setOpen] = useState(true);
  const [i, setI] = useState(0);
  const [, start] = useTransition();
  const router = useRouter();
  const screens = [
    {
      icon: House,
      title: `Bienvenue ${firstName}, voici votre accueil`,
      text: `Tout ce qui demande votre attention est en haut : confirmer un rendez-vous, remplir votre retour, lire une réponse d'Amandine. Juste en dessous, les exercices du jour avec ${dogName}.`,
    },
    {
      icon: Footprints,
      title: "Vos exercices, au quotidien",
      text: "L'onglet central de la barre du bas. Cochez d'une empreinte, lancez « Je m'entraîne » pour être guidé étape par étape, et écrivez à Amandine si ça bloque. Ça marche même sans réseau, en balade.",
    },
    {
      icon: NotebookPen,
      title: "Vos séances",
      text: "Après chaque séance, Amandine publie un compte rendu : ce que vous avez travaillé, ce qu'il faut retenir, la prochaine étape. Vous y laissez aussi votre retour, pour préparer la suite ensemble.",
    },
    { icon: Smartphone, title: "Installez l'application", text: "Votre espace sur l'écran d'accueil du téléphone, en plein écran, avec vos rappels d'entraînement." },
  ];
  const sc = screens[i];
  const finish = () => {
    setOpen(false);
    start(async () => {
      await markTourDone();
      router.replace("/espace-client");
    });
  };
  return (
    <Sheet open={open} onClose={finish} label="Visite guidée">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span className={s.tourDots} aria-label={`Écran ${i + 1} sur ${screens.length}`}>
          {screens.map((_, n) => (
            <span key={n} className={n === i ? s.tourDotOn : undefined} />
          ))}
        </span>
        <button type="button" onClick={finish} className={x.ghostBtn} style={{ minHeight: 40 }} aria-label="Passer la visite">
          Passer <X size={16} />
        </button>
      </div>
      <span className={s.tourIcon} aria-hidden="true">
        <sc.icon size={32} strokeWidth={1.4} />
      </span>
      <h2 className={x.sheetTitle}>{sc.title}</h2>
      <p className={x.sheetText}>{sc.text}</p>
      {i === screens.length - 1 && (
        <div style={{ marginTop: 14 }}>
          <InstallGuide compact />
        </div>
      )}
      <div className={x.sheetActions}>
        {i > 0 && (
          <button type="button" className={x.ghostBtn} onClick={() => setI(i - 1)}>
            Précédent
          </button>
        )}
        {i < screens.length - 1 ? (
          <button type="button" className={x.primary} onClick={() => setI(i + 1)}>
            Suivant <ArrowRight size={17} />
          </button>
        ) : (
          <button type="button" className={x.primary} onClick={finish}>
            C&apos;est parti
          </button>
        )}
      </div>
    </Sheet>
  );
}
