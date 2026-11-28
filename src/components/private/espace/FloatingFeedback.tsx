"use client";

import { useEffect, useState } from "react";
import { MessageSquareHeart } from "lucide-react";
import s from "./pages.module.css";

/** Rappel discret « Mon retour » tant qu'il est attendu ; disparaît quand le bloc est à l'écran. */
export function FloatingFeedback() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = document.getElementById("mon-retour");
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (!visible) return null;
  return (
    <a href="#mon-retour" className={s.floatFeedback}>
      <MessageSquareHeart size={18} strokeWidth={1.7} aria-hidden="true" /> Remplir mon retour
    </a>
  );
}
