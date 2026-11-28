"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Download, EllipsisVertical, Share, SquarePlus } from "lucide-react";
import s from "./pages.module.css";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const noop = () => () => {};
function platform(): "ios" | "android" | "other" {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}
const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** « Installez l'application sur votre téléphone » : étapes illustrées iPhone et Android. */
export function InstallGuide({ compact }: { compact?: boolean }) {
  const os = useSyncExternalStore(noop, platform, () => "other" as const);
  const installed = useSyncExternalStore(noop, standalone, () => false);
  const [prompt, setPrompt] = useState<BIP | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BIP);
    };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);

  if (installed)
    return (
      <p className={s.installDone}>
        <CheckCircle2 size={20} strokeWidth={1.7} /> L&apos;application est déjà installée sur cet appareil.
      </p>
    );

  const ios = (
    <div className={s.installCol}>
      <p className={s.installOs}>Sur iPhone (Safari)</p>
      <ol className={s.installSteps}>
        <li>
          <span className={s.installIcon}>
            <Share size={20} strokeWidth={1.6} />
          </span>
          <span>Touchez le bouton <strong>Partager</strong>, en bas de l&apos;écran.</span>
        </li>
        <li>
          <span className={s.installIcon}>
            <SquarePlus size={20} strokeWidth={1.6} />
          </span>
          <span>Choisissez <strong>Sur l&apos;écran d&apos;accueil</strong>, puis <strong>Ajouter</strong>.</span>
        </li>
        <li>
          <span className={s.installIcon}>N</span>
          <span>Ouvrez ensuite NOVA LIEN depuis la nouvelle icône, comme une application.</span>
        </li>
      </ol>
    </div>
  );
  const android = (
    <div className={s.installCol}>
      <p className={s.installOs}>Sur Android (Chrome)</p>
      {prompt ? (
        <button
          type="button"
          className={s.installBtn}
          onClick={async () => {
            await prompt.prompt();
            setPrompt(null);
          }}
        >
          <Download size={18} /> Installer l&apos;application
        </button>
      ) : (
        <ol className={s.installSteps}>
          <li>
            <span className={s.installIcon}>
              <EllipsisVertical size={20} strokeWidth={1.6} />
            </span>
            <span>Touchez le menu <strong>⋮</strong>, en haut à droite.</span>
          </li>
          <li>
            <span className={s.installIcon}>
              <Download size={20} strokeWidth={1.6} />
            </span>
            <span>Choisissez <strong>Installer l&apos;application</strong> (ou « Ajouter à l&apos;écran d&apos;accueil »).</span>
          </li>
        </ol>
      )}
    </div>
  );
  return (
    <div className={compact ? undefined : s.installGrid}>
      {os === "ios" ? ios : os === "android" ? android : (
        <>
          {ios}
          {android}
        </>
      )}
      <p className={s.installNote}>Une fois installée, l&apos;application s&apos;ouvre en plein écran, sans barre d&apos;adresse, et peut vous envoyer vos rappels d&apos;entraînement.</p>
    </div>
  );
}
