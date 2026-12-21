import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, CircleUserRound, Dog, Footprints, FolderHeart, House, Lock, NotebookPen, Target, Wallet } from "lucide-react";
import { getEspaceContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrls } from "@/lib/storage";
import { Brand } from "@/components/private/brand/Brand";
import { BackToSite, SideNav, SignOutButton, TabBar, type NavItem } from "@/components/private/shell/Nav";
import { DuoSwitcher } from "@/components/private/shell/DuoSwitcher";
import { NotificationBell } from "@/components/private/shell/NotificationBell";
import { ExerciseSyncProvider, SyncIndicator } from "@/components/private/exercises/SyncProvider";
import { loadToday } from "@/lib/espace/exercises";
import { remainingToday } from "@/lib/domain/exercises";
import s from "@/components/private/shell/shell.module.css";

const ic = (I: typeof House) => <I size={20} strokeWidth={1.5} aria-hidden="true" />;

export default async function EspaceAppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getEspaceContext();
  const supabase = await createClient();

  // Première connexion : consentement et préférences d'abord.
  if (!ctx.preview) {
    const { data: prefs } = await supabase.from("client_preferences").select("onboarded_at").eq("client_id", ctx.client.id).maybeSingle();
    if (!prefs?.onboarded_at) redirect("/espace-client/bienvenue");
  }

  const [photos, { count: toConfirm }, today, { data: notifs }] = await Promise.all([
    signedUrls(supabase, "dog-photos", ctx.duos.map((d) => d.photo_path)),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("dog_id", ctx.duo.id)
      .eq("status", "to_confirm")
      .gte("starts_at", new Date().toISOString()),
    loadToday(ctx.duo.id, supabase),
    supabase.from("client_notifications").select("id, title, body, url, section, created_at, read_at").eq("client_id", ctx.client.id).order("created_at", { ascending: false }).limit(30),
  ]);
  const unreadSections = new Set((notifs ?? []).filter((n) => !n.read_at && n.section).map((n) => n.section as string));
  const dotFor = (section: string) => unreadSections.has(section);

  const items: NavItem[] = [
    { href: "/espace-client", label: "Accueil", icon: ic(House), tab: true, exact: true },
    { href: "/espace-client/exercices", label: "Mes exercices", tabLabel: "Exercices", icon: ic(Footprints), tab: true, center: true, dot: remainingToday(today.plan) > 0 },
    { href: "/espace-client/seances", label: "Mes séances", tabLabel: "Séances", icon: ic(NotebookPen), tab: true },
    { href: "/espace-client/rendez-vous", label: "Agenda", icon: ic(CalendarDays), tab: true, count: toConfirm ?? 0, dot: dotFor("rendez-vous") },
    { href: "/espace-client/duo", label: "Mon duo", icon: ic(Dog), dot: dotFor("duo") },
    { href: "/espace-client/objectifs", label: "Nos objectifs", icon: ic(Target), dot: dotFor("objectifs") },
    { href: "/espace-client/forfait", label: "Mon forfait", icon: ic(Wallet), dot: dotFor("forfait") },
    { href: "/espace-client/ressources", label: "Mes ressources", icon: ic(FolderHeart), dot: dotFor("ressources") },
    { href: "/espace-client/compte", label: "Mon compte", icon: ic(CircleUserRound), dot: dotFor("compte") },
  ];
  const duos = ctx.duos.map((d) => ({ id: d.id, name: d.name, photo: d.photo_path ? photos.get(d.photo_path) ?? null : null }));

  return (
    <ExerciseSyncProvider readOnly={ctx.readOnly}>
      {ctx.preview && (
        <div className={s.preview} role="status">
          <Lock size={16} strokeWidth={1.6} aria-hidden="true" />
          Aperçu en lecture seule : l&apos;espace de {ctx.client.first_name} tel qu&apos;il le voit
          <Link href={`/admin/apercu/quitter?dog=${ctx.duo.id}`}>Quitter l&apos;aperçu</Link>
        </div>
      )}
      <div className={s.shell}>
        <aside className={s.sidebar}>
          <div className={s.sideTop}>
            <Brand />
            <NotificationBell items={notifs ?? []} readOnly={ctx.readOnly} />
          </div>
          <DuoSwitcher duos={duos} current={ctx.duo.id} disabled={ctx.preview} />
          <SideNav items={items} />
          <div className={s.sideFoot}>
            <BackToSite />
            {!ctx.preview && <SignOutButton />}
          </div>
        </aside>
        <div className={s.main}>
          <header className={s.topbar}>
            <Brand tight />
            <NotificationBell items={notifs ?? []} readOnly={ctx.readOnly} />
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
        moreHref="/espace-client/plus"
        extra={
          <>
            <BackToSite />
            {!ctx.preview && <SignOutButton />}
          </>
        }
      />
      <SyncIndicator />
    </ExerciseSyncProvider>
  );
}
