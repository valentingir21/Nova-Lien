import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "@/components/private/private.css";
import { Brand } from "@/components/private/brand/Brand";
import s from "./connexion.module.css";

export const metadata: Metadata = {
  title: "Connexion à votre espace",
  robots: { index: false, follow: false },
  // Manifeste PWA déclaré seulement sur les pages privées (jamais sur le site public).
  manifest: "/manifest.webmanifest",
};

export default function ConnexionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`nl-private ${s.wrap}`}>
      <aside className={s.visual} aria-hidden="true">
        <Image src="/photo-accueil.jpg" alt="" fill sizes="50vw" priority style={{ objectPosition: "center 55%" }} />
        <div className={s.visualShade} />
        <p className={s.quote}>
          Un espace pour mieux se comprendre, suivre son évolution et renforcer son lien.
          <small>Amandine Pinto · NOVA LIEN</small>
        </p>
      </aside>
      <main className={s.panel}>
        <div className={s.top}>
          <Brand href="/connexion" />
          <Link href="/" className={s.back}>
            <ArrowLeft size={16} strokeWidth={1.5} /> Retour au site
          </Link>
        </div>
        <div className={s.center}>
          <div className={`${s.card} nl-enter`}>{children}</div>
        </div>
        <p className={s.foot}>
          Vos données sont hébergées dans l&apos;Union européenne. <Link href="/confidentialite">Confidentialité</Link>
        </p>
      </main>
    </div>
  );
}
