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
  // Menu ouvert sur une page donnée : il se referme de lui-même quand la page change.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const menuOpen = openOn === pathname;
  const toggleBtn = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const close = useCallback((refocus = true) => {
    setOpenOn(null);
    if (refocus) toggleBtn.current?.focus();
  }, []);

  // Menu ouvert : il s'ouvre sous l'en-tête, qui ne bouge pas. Page bloquée derrière,
  // Échap pour fermer, Tab qui boucle entre le bouton du menu et les liens.
  useEffect(() => {
    if (!menuOpen) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    const prevPad = html.style.paddingRight;
    // Barre de défilement classique (ordinateur) : sa largeur est compensée, rien ne bouge.
    const bar = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (bar > 0) html.style.paddingRight = `${bar}px`;
    // Hauteur réelle de l'en-tête : le menu occupe exactement le reste de l'écran.
    const setH = () => navRef.current?.style.setProperty("--nav-h", `${navRef.current.getBoundingClientRect().height}px`);
    setH();
    window.addEventListener("resize", setH);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !panel.current || !toggleBtn.current) return;
      const items = [toggleBtn.current, ...panel.current.querySelectorAll<HTMLElement>("a[href]")];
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
    // Fermeture automatique si l'écran repasse en mode ordinateur.
    const mq = window.matchMedia("(min-width: 1081px)");
    const onMq = () => mq.matches && close(false);
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      html.style.overflow = prev;
      html.style.paddingRight = prevPad;
      window.removeEventListener("resize", setH);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [menuOpen, close]);

  return (
    <>
      <nav ref={navRef} className={`sitenav${menuOpen ? " is-open" : ""}`} aria-label="Navigation principale">
        <Link href="/" className="sitenav-brand" aria-label="Nova Lien, accueil" onClick={() => menuOpen && close(false)}>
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
            ref={toggleBtn}
            type="button"
            className="sitenav-hamburger"
            onClick={() => (menuOpen ? close() : setOpenOn(pathname))}
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>

        {/* Le menu s'ouvre sous l'en-tête, dans le même bloc : logo, nom et bouton ne bougent pas. */}
        <div id="menu-mobile" ref={panel} className="sitenav-menu" hidden={!menuOpen}>
          <div className="sitenav-menu-links">
            {PAGES.map((p) => (
              <Link key={p.label} href={p.href} onClick={() => close(false)} aria-current={isActive(p.href) ? "page" : undefined} className={isActive(p.href) ? "is-active" : undefined}>
                {p.label}
              </Link>
            ))}
          </div>

          <Link href="/contact" onClick={() => close(false)} className="sitenav-menu-cta">
            <span aria-hidden="true" className="sitenav-dot" />
            Premier contact
          </Link>
        </div>
      </nav>
    </>
  );
}
