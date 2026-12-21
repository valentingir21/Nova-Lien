"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { markNotificationsRead } from "@/app/espace-client/request-actions";
import { Sheet } from "@/components/private/exercises/Sheet";
import s from "./shell.module.css";

export type Notif = { id: string; title: string; body: string | null; url: string | null; created_at: string; read_at: string | null };

/** Jour civil à Paris (AAAA-MM-JJ), pour dire « aujourd'hui » ou « hier » selon le calendrier, pas par tranches de 24 h. */
const parisDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  if (parisDay(d) === parisDay(today)) return `aujourd'hui à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}`;
  if (parisDay(d) === parisDay(yesterday)) return "hier";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(d);
};

/** Cloche : nouveautés de l'espace (compte rendu, rendez-vous, réponse d'Amandine, ressource, niveau). */
export function NotificationBell({ items, readOnly }: { items: Notif[]; readOnly: boolean }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const router = useRouter();
  const unread = items.filter((n) => !n.read_at).length;
  const read = (ids: string[] | "all") =>
    !readOnly &&
    start(async () => {
      await markNotificationsRead(ids);
      router.refresh();
    });
  return (
    <>
      <button type="button" className={s.bell} onClick={() => setOpen(true)} aria-label={unread ? `Notifications, ${unread} nouvelle${unread > 1 ? "s" : ""}` : "Notifications"}>
        <Bell size={21} strokeWidth={1.6} aria-hidden="true" />
        {unread > 0 && <span className={s.bellDot} aria-hidden="true" />}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Notifications">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <h2 style={{ fontSize: 20 }}>Les nouveautés</h2>
          {unread > 0 && (
            <button type="button" className={s.bellAll} onClick={() => read("all")} disabled={readOnly}>
              <CheckCheck size={16} /> Tout marquer comme lu
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <p style={{ color: "var(--nl-muted)", fontSize: 15, padding: "12px 0" }}>Rien de nouveau pour l&apos;instant. Les comptes rendus, rendez-vous et réponses d&apos;Amandine apparaîtront ici.</p>
        ) : (
          <ul className={s.notifList}>
            {items.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.url ?? "/espace-client"}
                  className={`${s.notif} ${n.read_at ? "" : s.notifNew}`}
                  onClick={() => {
                    if (!n.read_at) read([n.id]);
                    setOpen(false);
                  }}
                >
                  {!n.read_at && <span className={s.notifDot} aria-label="Nouveau" />}
                  <span style={{ minWidth: 0 }}>
                    <span className={s.notifTitle}>{n.title}</span>
                    {n.body && <span className={s.notifBody}>{n.body}</span>}
                    <span className={s.notifWhen}>{when(n.created_at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </>
  );
}
