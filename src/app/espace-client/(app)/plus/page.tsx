import Link from "next/link";
import { CircleUserRound, Dog, FolderHeart, Smartphone, Target, Wallet } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/private/ui";
import { BackToSite, SignOutButton } from "@/components/private/shell/Nav";
import s from "@/components/private/espace/pages.module.css";

export const metadata = { title: "Plus" };

/** « Plus » sur mobile : de grandes cartes illustrées vers les rubriques secondaires. */
export default async function PlusPage() {
  const { duo, client, preview } = await getEspaceContext();
  const supabase = await createClient();
  const { data: notifs } = await supabase.from("client_notifications").select("section").eq("client_id", client.id).is("read_at", null);
  const news = new Set((notifs ?? []).map((n) => n.section));
  const cards = [
    { href: "/espace-client/duo", icon: Dog, t: "Mon duo", d: `La carte d'identité de ${duo.name}`, section: "duo", tone: "cream" },
    { href: "/espace-client/objectifs", icon: Target, t: "Nos objectifs", d: "Le chemin parcouru ensemble", section: "objectifs", tone: "mist" },
    { href: "/espace-client/forfait", icon: Wallet, t: "Mon forfait", d: "Séances et règlement", section: "forfait", tone: "white" },
    { href: "/espace-client/ressources", icon: FolderHeart, t: "Mes ressources", d: "Fiches, vidéos, favoris", section: "ressources", tone: "cream" },
    { href: "/espace-client/compte", icon: CircleUserRound, t: "Mon compte", d: "Notifications, sécurité, données", section: "compte", tone: "white" },
    { href: "/espace-client/installer", icon: Smartphone, t: "Installer l'application", d: "Sur l'écran d'accueil du téléphone", section: "", tone: "mist" },
  ];
  return (
    <>
      <PageHeader eyebrow="Votre espace" title="Plus" />
      <nav className={s.plusGrid} aria-label="Autres rubriques">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className={`${s.plusCard} ${c.tone === "cream" ? s.plusCream : c.tone === "mist" ? s.plusMist : ""}`}>
            <span className={s.plusIcon}>
              <c.icon size={28} strokeWidth={1.4} aria-hidden="true" />
            </span>
            <span className={s.plusTitle}>
              {c.t}
              {news.has(c.section) && <span className={s.plusDot} aria-label="Nouveau" />}
            </span>
            <span className={s.plusSub}>{c.d}</span>
          </Link>
        ))}
      </nav>
      {/* Sur téléphone, « Plus » est une page : retour au site et déconnexion sont ici. */}
      <div className={s.plusFoot}>
        <BackToSite />
        {!preview && <SignOutButton />}
      </div>
    </>
  );
}
