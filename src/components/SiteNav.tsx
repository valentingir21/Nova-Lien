"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import logo from "@/assets/logo-carre.png";

const PAGES = [
  { label: "Accueil", href: "/" },
  { label: "À propos", href: "/a-propos" },
  { label: "Services & Tarifs", href: "/services" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

/** Logo rond, identique dans l'en-tête et dans le menu mobile. */
function RoundLogo({ size, className }: { size: number; className?: string }) {
  return (
    <span className={className} style={{ width: size, height: size, borderRadius: "50%", overflow: "hidden", flexShrink: 0, display: "block", background: "#8f9e63" }}>
      <Image src={logo} alt="" width={size} height={size} sizes={`${size * 2}px`} priority style={{ width: "100%", height: "100%", display: "block" }} />
    </span>
  );
}

export default function SiteNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const close = useCallback(() => {
    setMenuOpen(false);
    openBtn.current?.focus();
  }, []);

  // Menu ouvert : page bloquée derrière, focus dans le menu, Échap pour fermer, Tab qui boucle.
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, close]);

  return (
    <>
      <nav className="sitenav" aria-label="Navigation principale">
        <Link href="/" className="sitenav-brand" aria-label="Nova Lien, accueil">
          <RoundLogo size={52} className="sitenav-logo" />
          <span>
            <span className="sitenav-name">Nova Lien</span>
            <span className="sitenav-tagline">Comprendre votre chien, renforcer votre lien</span>
          </span>
        </Link>

        <div className="sitenav-links">
          {PAGES.map((p) => (
            <Link key={p.label} href={p.href} aria-current={isActive(p.href) ? "page" : undefined} className={isActive(p.href) ? "is-active" : undefined}>
              {p.label}
            </Link>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link className="sitenav-cta" href="/contact">
            <span aria-hidden="true" className="sitenav-dot" />
            Premier contact
          </Link>
          <button
            ref={openBtn}
            type="button"
            className="sitenav-hamburger"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div id="menu-mobile" ref={panel} role="dialog" aria-modal="true" aria-label="Menu" className="sitenav-menu">
          <div className="sitenav-menu-head">
            <Link href="/" onClick={close} className="sitenav-brand" aria-label="Nova Lien, accueil">
              <RoundLogo size={40} />
              <span className="sitenav-name">Nova Lien</span>
            </Link>
            <button ref={closeBtn} type="button" onClick={close} aria-label="Fermer le menu" className="sitenav-close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="sitenav-menu-links">
            {PAGES.map((p) => (
              <Link key={p.label} href={p.href} onClick={close} aria-current={isActive(p.href) ? "page" : undefined} className={isActive(p.href) ? "is-active" : undefined}>
                {p.label}
              </Link>
            ))}
          </div>

          <Link href="/contact" onClick={close} className="sitenav-menu-cta">
            <span aria-hidden="true" className="sitenav-dot" />
            Premier contact
          </Link>
        </div>
      )}
    </>
  );
}
