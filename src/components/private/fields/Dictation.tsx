"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, MicOff } from "lucide-react";
import s from "./fields.module.css";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

const noop = () => () => {};
const supported = () => typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

/**
 * Dictée vocale (Web Speech API, en français) pour les longs champs texte.
 * Bouton micro discret ; si le navigateur ne la gère pas, rien ne s'affiche.
 */
export function Dictation({ onText, label }: { onText: (t: string) => void; label: string }) {
  const ok = useSyncExternalStore(noop, supported, () => false);
  const [on, setOn] = useState(false);
  const rec = useRef<Rec | null>(null);
  useEffect(() => () => rec.current?.stop(), []);
  if (!ok) return null;
  const toggle = () => {
    if (on) {
      rec.current?.stop();
      return;
    }
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "fr-FR";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let txt = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) txt += e.results[i][0].transcript;
      if (txt.trim()) onText(txt.trim());
    };
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r;
    r.start();
    setOn(true);
  };
  return (
    <button type="button" className={`${s.mic} ${on ? s.micOn : ""}`} onClick={toggle} aria-pressed={on} aria-label={on ? `Arrêter la dictée : ${label}` : `Dicter : ${label}`} title={on ? "Arrêter la dictée" : "Dicter"}>
      {on ? <MicOff size={16} strokeWidth={1.8} /> : <Mic size={16} strokeWidth={1.8} />}
    </button>
  );
}
