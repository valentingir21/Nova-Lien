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
  group?: string;
  exact?: boolean;
};

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}

/** Navigation latérale (ordinateur). */
export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  let lastGroup: string | undefined;
  return (
    <nav aria-label="Navigation principale">
      <ul className={s.navList}>
        {items.map((it) => {
          const groupHeader = it.group && it.group !== lastGroup ? it.group : null;
          lastGroup = it.group ?? lastGroup;
          const on = isActive(pathname, it);
          return (
            <li key={it.href}>
              {groupHeader && <div className={s.navGroup}>{groupHeader}</div>}
              <Link href={it.href} className={`${s.navLink} ${on ? s.navLinkOn : ""}`} aria-current={on ? "page" : undefined}>
                {it.icon}
                {it.label}
                {!!it.count && <span className={s.navCount}>{it.count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Barre d'onglets en bas (mobile) + feuille « Plus ». */
export function TabBar({ items, extra }: { items: NavItem[]; extra?: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const tabs = items.filter((i) => i.tab).slice(0, 4);
  const more = items.filter((i) => !tabs.includes(i));
  const moreActive = more.some((i) => isActive(pathname, i));
  const moreCount = more.reduce((n, i) => n + (i.count ?? 0), 0);

  return (
    <>
      <nav className={`${s.tabbar} nl-no-print`} aria-label="Navigation">
        {tabs.map((it) => {
          const on = isActive(pathname, it);
          return (
            <Link key={it.href} href={it.href} className={`${s.tab} ${on ? s.tabOn : ""}`} aria-current={on ? "page" : undefined}>
              {it.icon}
              {it.label}
              {!!it.count && <span className={s.tabDot} aria-label={`${it.count} nouveau(x)`} />}
            </Link>
          );
        })}
        <button type="button" className={`${s.tab} ${moreActive ? s.tabOn : ""}`} onClick={() => setOpen(true)} aria-expanded={open}>
          <LayoutGrid size={22} strokeWidth={1.5} aria-hidden="true" />
          Plus
          {moreCount > 0 && <span className={s.tabDot} />}
        </button>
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
