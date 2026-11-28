"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpLeft, LayoutGrid, LogOut } from "lucide-react";
import s from "./shell.module.css";

export type NavItem = {
  href: string;
  label: string;
  /** Élément d'icône (lucide, strokeWidth 1.5), construit côté serveur. */
  icon: React.ReactNode;
  /** Affiché dans la barre d'onglets mobile (sinon dans « Plus »). */
  tab?: boolean;
  count?: number;
  /** Pastille discrète sans chiffre (ex. exercices restant à faire aujourd'hui). */
  dot?: boolean;
  /** Libellé court dans la barre d'onglets mobile. */
  tabLabel?: string;
  /** Onglet central mis en valeur dans la barre mobile. */
  center?: boolean;
  group?: string;
  exact?: boolean;
};

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}

/** Navigation latérale (ordinateur). */
export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const headers = items.map((it, i) => (it.group && it.group !== items[i - 1]?.group ? it.group : null));
  return (
    <nav aria-label="Navigation principale">
      <ul className={s.navList}>
        {items.map((it, i) => {
          const groupHeader = headers[i];
          const on = isActive(pathname, it);
          return (
            <li key={it.href}>
              {groupHeader && <div className={s.navGroup}>{groupHeader}</div>}
              <Link href={it.href} className={`${s.navLink} ${on ? s.navLinkOn : ""}`} aria-current={on ? "page" : undefined}>
                {it.icon}
                {it.label}
                {!!it.count && <span className={s.navCount}>{it.count}</span>}
                {!it.count && it.dot && <span className={s.navDot} aria-label="À faire aujourd'hui" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Barre d'onglets en bas (mobile) + feuille « Plus ». */
export function TabBar({ items, extra, moreHref }: { items: NavItem[]; extra?: React.ReactNode; /** « Plus » devient une page (espace client) au lieu d'une feuille. */ moreHref?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const picked = items.filter((i) => i.tab).slice(0, 4);
  // L'onglet « central » prend la place du milieu (3e position sur 5).
  const center = picked.find((i) => i.center);
  const others = picked.filter((i) => i !== center);
  const tabs = center ? [...others.slice(0, 2), center, ...others.slice(2)] : picked;
  const more = items.filter((i) => !tabs.includes(i));
  const moreActive = more.some((i) => isActive(pathname, i)) || (!!moreHref && pathname === moreHref);
  const moreCount = more.reduce((n, i) => n + (i.count ?? 0) + (i.dot ? 1 : 0), 0);

  return (
    <>
      <nav className={`${s.tabbar} nl-no-print`} aria-label="Navigation">
        {tabs.map((it) => {
          const on = isActive(pathname, it);
          return (
            <Link key={it.href} href={it.href} className={`${s.tab} ${on ? s.tabOn : ""} ${it.center ? s.tabCenter : ""}`} aria-current={on ? "page" : undefined}>
              {it.center ? <span className={s.tabCenterIcon}>{it.icon}</span> : it.icon}
              <span className={s.tabLabel}>{it.tabLabel ?? it.label}</span>
              {!!it.count && <span className={s.tabDot} aria-label={`${it.count} nouveau(x)`} />}
              {!it.count && it.dot && <span className={s.tabDot} aria-label="À faire aujourd'hui" />}
            </Link>
          );
        })}
        {moreHref ? (
          <Link href={moreHref} className={`${s.tab} ${moreActive ? s.tabOn : ""}`} aria-current={pathname === moreHref ? "page" : undefined}>
            <LayoutGrid size={22} strokeWidth={1.5} aria-hidden="true" />
            <span className={s.tabLabel}>Plus</span>
            {moreCount > 0 && <span className={s.tabDot} aria-label="Nouveautés" />}
          </Link>
        ) : (
          <button type="button" className={`${s.tab} ${moreActive ? s.tabOn : ""}`} onClick={() => setOpen(true)} aria-expanded={open}>
            <LayoutGrid size={22} strokeWidth={1.5} aria-hidden="true" />
            <span className={s.tabLabel}>Plus</span>
            {moreCount > 0 && <span className={s.tabDot} />}
          </button>
        )}
      </nav>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className={s.sheetBackdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              className={s.sheet}
              role="dialog"
              aria-modal="true"
              aria-label="Plus de rubriques"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
            >
              <div className={s.sheetHandle} />
              <ul className={s.navList}>
                {more.map((it) => {
                  const on = isActive(pathname, it);
                  return (
                    <li key={it.href}>
                      <Link href={it.href} className={`${s.navLink} ${on ? s.navLinkOn : ""}`} onClick={() => setOpen(false)}>
                        {it.icon}
                        {it.label}
                        {!!it.count && <span className={s.navCount}>{it.count}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {extra && <div style={{ borderTop: "1px solid var(--nl-border)", marginTop: 8, paddingTop: 8 }}>{extra}</div>}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export function SignOutButton() {
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className={`${s.navLink} ${s.signout}`}>
        <LogOut size={20} strokeWidth={1.5} aria-hidden="true" />
        Se déconnecter
      </button>
    </form>
  );
}

export function BackToSite() {
  return (
    <Link href="/" className={s.navLink}>
      <ArrowUpLeft size={20} strokeWidth={1.5} aria-hidden="true" />
      Retour au site
    </Link>
  );
}
