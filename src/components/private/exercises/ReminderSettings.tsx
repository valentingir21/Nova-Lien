"use client";

import { useEffect, useState, useTransition } from "react";
import { Bell, BellOff, Check, Smartphone } from "lucide-react";
import { removePushSubscription, saveReminderPrefs, savePushSubscription, sendTestPush } from "@/app/espace-client/exercise-actions";
import { WEEKDAYS } from "@/lib/domain/exercises";
import { useToast } from "@/components/private/ui/Toast";
import s from "./exercises.module.css";

type Prefs = { enabled: boolean; at_time: string; weekdays: number[]; via_push: boolean; via_email: boolean };

const TIMES = Array.from({ length: (22 - 7) * 4 + 1 }, (_, i) => {
  const m = 7 * 60 + i * 15;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

type PushState = "unsupported" | "ios-install" | "denied" | "off" | "on" | "loading";

/** Détection : iPhone / iPad hors PWA installée (les notifications web n'y existent qu'à partir d'iOS 16.4, app ajoutée à l'écran d'accueil). */
function iosNeedsInstall() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

/** Rappel d'entraînement : heure, jours, canal (notification sur cet appareil et / ou e-mail). */
export function ReminderSettings({ initial, readOnly, vapidKey }: { initial: Prefs; readOnly: boolean; vapidKey: string | null }) {
  const [p, setP] = useState<Prefs>(initial);
  const [push, setPush] = useState<PushState>("loading");
  const [pending, start] = useTransition();
  const toast = useToast();

  useEffect(() => {
    void (async () => {
      if (iosNeedsInstall() && !("PushManager" in window)) return setPush("ios-install");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window) || !vapidKey) return setPush("unsupported");
      if (Notification.permission === "denied") return setPush("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setPush(sub ? "on" : "off");
    })();
  }, [vapidKey]);

  const save = (next: Prefs) => {
    setP(next);
    start(async () => {
      const res = await saveReminderPrefs(next);
      if (!res.ok) toast(res.error, "error");
    });
  };

  const enablePush = async () => {
    if (!vapidKey) return;
    setPush("loading");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setPush(perm === "denied" ? "denied" : "off");
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) });
      const res = await savePushSubscription(sub.toJSON(), navigator.userAgent);
      if (!res.ok) {
        toast(res.error, "error");
        return setPush("off");
      }
      setPush("on");
      if (!p.via_push) save({ ...p, via_push: true });
      toast("Notifications activées sur cet appareil");
    } catch {
      toast("Les notifications n'ont pas pu être activées sur cet appareil.", "error");
      setPush("off");
    }
  };
  const disablePush = async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await removePushSubscription(sub.endpoint);
      await sub.unsubscribe().catch(() => {});
    }
    setPush("off");
    toast("Notifications coupées sur cet appareil");
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <label style={{ display: "flex", gap: 12, alignItems: "center", minHeight: 48, cursor: readOnly ? "default" : "pointer", fontWeight: 600 }}>
        <input type="checkbox" checked={p.enabled} disabled={readOnly || pending} onChange={(e) => save({ ...p, enabled: e.target.checked })} style={{ width: 22, height: 22 }} />
        Me rappeler de m&apos;entraîner
      </label>
      {p.enabled && (
        <>
          <label className={s.field} style={{ marginTop: 0 }}>
            À quelle heure ?
            <select className={s.select} value={p.at_time} disabled={readOnly} onChange={(e) => save({ ...p, at_time: e.target.value })}>
              {TIMES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(":", " h ")}
                </option>
              ))}
            </select>
          </label>
          <div className={s.field} style={{ marginTop: 0 }}>
            Quels jours ?
            <div className={s.chips}>
              {WEEKDAYS.map((d) => {
                const on = p.weekdays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    className={`${s.chip} ${on ? s.chipOn : ""}`}
                    aria-pressed={on}
                    aria-label={d.label}
                    disabled={readOnly}
                    onClick={() => {
                      const next = on ? p.weekdays.filter((x) => x !== d.value) : [...p.weekdays, d.value].sort();
                      if (next.length) save({ ...p, weekdays: next });
                    }}
                  >
                    {d.label.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>
          <div className={s.field} style={{ marginTop: 0 }}>
            Comment ?
            <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, fontWeight: 500 }}>
              <input type="checkbox" checked={p.via_push} disabled={readOnly} onChange={(e) => save({ ...p, via_push: e.target.checked })} style={{ width: 20, height: 20 }} />
              Une notification sur mon téléphone
            </label>
            <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, fontWeight: 500 }}>
              <input type="checkbox" checked={p.via_email} disabled={readOnly} onChange={(e) => save({ ...p, via_email: e.target.checked })} style={{ width: 20, height: 20 }} />
              Un e-mail
            </label>
          </div>
          {p.via_push && (
            <div className={s.box}>
              <h3>
                <Smartphone size={16} /> Sur cet appareil
              </h3>
              {push === "on" && (
                <>
                  <p>
                    <Check size={14} /> Les notifications sont activées ici.
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                    <button type="button" className={s.ghostBtn} onClick={() => start(async () => {
                      const res = await sendTestPush();
                      toast(res.ok ? "Notification de test envoyée" : res.error, res.ok ? undefined : "error");
                    })} disabled={readOnly || pending}>
                      <Bell size={16} /> M&apos;envoyer un essai
                    </button>
                    <button type="button" className={s.ghostBtn} onClick={() => void disablePush()} disabled={readOnly}>
                      <BellOff size={16} /> Couper sur cet appareil
                    </button>
                  </div>
                </>
              )}
              {push === "off" && (
                <>
                  <p>Autorisez les notifications pour recevoir le rappel sur ce téléphone.</p>
                  <button type="button" className={s.primary} style={{ marginTop: 10 }} onClick={() => void enablePush()} disabled={readOnly}>
                    <Bell size={17} /> Activer les notifications
                  </button>
                </>
              )}
              {push === "ios-install" && (
                <p>
                  Sur iPhone (iOS 16.4 ou plus récent), ajoutez d&apos;abord l&apos;espace à votre écran d&apos;accueil : bouton Partager, puis « Sur l&apos;écran d&apos;accueil ». Ouvrez ensuite NOVA LIEN depuis l&apos;icône et revenez ici.
                </p>
              )}
              {push === "denied" && <p>Les notifications sont bloquées pour ce site. Vous pouvez les réautoriser dans les réglages de votre navigateur, ou choisir l&apos;e-mail.</p>}
              {push === "unsupported" && <p>Ce navigateur ne permet pas les notifications. Choisissez plutôt l&apos;e-mail.</p>}
              {push === "loading" && <p>Vérification…</p>}
            </div>
          )}
          <p className={s.sectionHint}>Pas de rappel les jours de pause, ni quand tout est déjà fait.</p>
        </>
      )}
    </div>
  );
}
