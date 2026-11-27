import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, CircleUserRound, Dog, FolderHeart, House, Lock, NotebookPen, Target, Wallet } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls } from "@/lib/storage";
import { Brand } from "@/components/private/brand/Brand";
import { BackToSite, SideNav, SignOutButton, TabBar, type NavItem } from "@/components/private/shell/Nav";
import { DuoSwitcher } from "@/components/private/shell/DuoSwitcher";
import s from "@/components/private/shell/shell.module.css";

const ic = (I: typeof House) => <I size={20} strokeWidth={1.5} aria-hidden="true" />;

export default async function EspaceAppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getEspaceContext();
  const supabase = await createClient();

  // Première connexion : consentement et préférences d'abord.
  if (!ctx.preview) {
    const { data: prefs } = await supabase.from("client_preferences").select("onboarded_at").eq("client_id", ctx.client.id).maybeSingle();
    if (!prefs?.onboarded_at) redirect("/espace/bienvenue");
  }

  const [photos, { count: toConfirm }] = await Promise.all([
    signedUrls(supabase, "dog-photos", ctx.duos.map((d) => d.photo_path)),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("dog_id", ctx.duo.id)
      .eq("status", "to_confirm")
      .gte("starts_at", new Date().toISOString()),
  ]);

  const items: NavItem[] = [
    { href: "/espace", label: "Accueil", icon: ic(House), tab: true, exact: true },
    { href: "/espace/duo", label: "Mon duo", icon: ic(Dog), tab: true },
    { href: "/espace/seances", label: "Mes séances", icon: ic(NotebookPen), tab: true },
    { href: "/espace/rendez-vous", label: "Rendez-vous", icon: ic(CalendarDays), tab: true, count: toConfirm ?? 0 },
    { href: "/espace/objectifs", label: "Nos objectifs", icon: ic(Target) },
    { href: "/espace/forfait", label: "Mon forfait", icon: ic(Wallet) },
    { href: "/espace/ressources", label: "Mes ressources", icon: ic(FolderHeart) },
    { href: "/espace/compte", label: "Mon compte", icon: ic(CircleUserRound) },
  ];
  const duos = ctx.duos.map((d) => ({ id: d.id, name: d.name, photo: d.photo_path ? photos.get(d.photo_path) ?? null : null }));

  return (
    <>
      {ctx.preview && (
        <div className={s.preview} role="status">
          <Lock size={16} strokeWidth={1.6} aria-hidden="true" />
          Aperçu en lecture seule : l&apos;espace de {ctx.client.first_name} tel qu&apos;il le voit
          <Link href={`/admin/apercu/quitter?dog=${ctx.duo.id}`}>Quitter l&apos;aperçu</Link>
        </div>
      )}
      <div className={s.shell}>
        <aside className={s.sidebar}>
          <Brand />
          <DuoSwitcher duos={duos} current={ctx.duo.id} disabled={ctx.preview} />
          <SideNav items={items} />
          <div className={s.sideFoot}>
            <BackToSite />
            {!ctx.preview && <SignOutButton />}
          </div>
        </aside>
        <div className={s.main}>
          <header className={s.topbar}>
            <Brand />
          </header>
          <main className={s.content} id="contenu">
            {duos.length > 1 && (
              <div className="nl-mobile-only" style={{ marginBottom: 14 }}>
                <DuoSwitcher duos={duos} current={ctx.duo.id} disabled={ctx.preview} />
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
      <TabBar
        items={items}
        extra={
          <>
            <BackToSite />
            {!ctx.preview && <SignOutButton />}
          </>
        }
      />
    </>
  );
}
