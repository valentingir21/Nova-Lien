import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { ChartColumn, Inbox, BookOpenText, CalendarDays, FolderHeart, LayoutDashboard, LibraryBig, MapPin, MessageSquareQuote, Plus, Settings, Users } from "lucide-react";
import "@/components/private/private.css";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { reportsToWrite } from "@/lib/admin/counters";
import { Brand } from "@/components/private/brand/Brand";
import { ToastProvider } from "@/components/private/ui/Toast";
import { GlobalSearch } from "@/components/private/admin/GlobalSearch";
import { BackToSite, SideNav, SignOutButton, TabBar, type NavItem } from "@/components/private/shell/Nav";
import s from "@/components/private/shell/shell.module.css";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Admin NOVA LIEN" },
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#8f9e63" };

const ic = (I: typeof Users) => <I size={20} strokeWidth={1.5} aria-hidden="true" />;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const discreet = (await cookies()).get("nl_discreet")?.value === "1";
  const supabase = await createClient();
  const [{ count: requests }, { count: contacts }, toWrite, { count: feedback }, { count: testimonials }, { count: threads }] = await Promise.all([
    supabase.from("client_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("contact_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
    reportsToWrite(supabase),
    supabase.from("client_feedback").select("id", { count: "exact", head: true }).not("submitted_at", "is", null).is("read_by_admin_at", null),
    supabase.from("testimonials").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("exercise_threads").select("id", { count: "exact", head: true }).eq("status", "open").is("admin_read_at", null),
  ]);
  const items: NavItem[] = [
    { href: "/admin", label: "Tableau de bord", tabLabel: "Accueil", icon: ic(LayoutDashboard), tab: true, exact: true, count: (feedback ?? 0) + (threads ?? 0) + (requests ?? 0) },
    { href: "/admin/dossiers", label: "Dossiers", icon: ic(Users), tab: true },
    { href: "/admin/demandes", label: "Demandes de contact", icon: ic(Inbox), count: contacts ?? 0 },
    { href: "/admin/ajout-rapide", label: "Ajout rapide", tabLabel: "Ajouter", icon: ic(Plus), tab: true },
    { href: "/admin/rendez-vous", label: "Agenda", icon: ic(CalendarDays), tab: true },
    { href: "/admin/comptes-rendus", label: "Comptes rendus", icon: ic(BookOpenText), count: toWrite.count },
    { href: "/admin/activite", label: "Activité", icon: ic(ChartColumn), group: "Gestion" },
    { href: "/admin/ressources", label: "Ressources", icon: ic(FolderHeart), group: "Contenus" },
    { href: "/admin/modeles", label: "Modèles", icon: ic(LibraryBig), group: "Contenus" },
    { href: "/admin/lieux", label: "Lieux", icon: ic(MapPin), group: "Contenus" },
    { href: "/admin/temoignages", label: "Témoignages", icon: ic(MessageSquareQuote), group: "Contenus", count: testimonials ?? 0 },
    { href: "/admin/reglages", label: "Réglages", icon: ic(Settings), group: "Contenus" },
  ];
  return (
    <div className={`nl-private ${discreet ? "nl-discreet" : ""}`}>
      <ToastProvider>
        <div className={s.shell}>
          <aside className={s.sidebar}>
            <Brand href="/admin" badge="Administratrice" />
            <SideNav items={items} />
            <div className={s.sideFoot}>
              <BackToSite />
              <SignOutButton />
            </div>
          </aside>
          <div className={s.main}>
            <header className={s.topbar}>
              <Brand href="/admin" badge="Admin" />
            </header>
            <main className={`${s.content} ${s.contentWide}`}>{children}</main>
          </div>
        </div>
        <GlobalSearch />
        <TabBar
          items={items}
          extra={
            <>
              <BackToSite />
              <SignOutButton />
            </>
          }
        />
      </ToastProvider>
    </div>
  );
}
