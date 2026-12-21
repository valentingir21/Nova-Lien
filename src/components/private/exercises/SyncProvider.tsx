"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw } from "lucide-react";
import { acknowledge, enqueue as enqueueOp, enqueueAfterInflight, type Op } from "@/lib/offline/ops";
import { loadOps, saveOps } from "@/lib/offline/store";
import { syncExerciseOps } from "@/app/espace-client/exercise-actions";
import { useToast } from "@/components/private/ui/Toast";
import s from "./exercises.module.css";

type Ctx = {
  pending: Op[];
  online: boolean;
  syncing: boolean;
  readOnly: boolean;
  /** Ajoute une action à la file (persistée), puis tente l'envoi. */
  push: (op: Op) => void;
  /** Envoie la file maintenant ; vrai si elle est vide ensuite. */
  flushNow: () => Promise<boolean>;
};

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

const SyncCtx = createContext<Ctx>({ pending: [], online: true, syncing: false, readOnly: true, push: () => {}, flushNow: async () => false });
export const useExerciseSync = () => useContext(SyncCtx);

/**
 * File d'attente des coches : fonctionne sans réseau (balade, campagne).
 * Les actions sont stockées dans IndexedDB et envoyées dès le retour du réseau.
 */
export function ExerciseSyncProvider({ readOnly, children }: { readOnly: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState<Op[]>([]);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [syncing, setSyncing] = useState(false);
  const queue = useRef<Op[]>([]);
  const busy = useRef(false);
  /** Nombre d'actions en tête de file actuellement envoyées au serveur. */
  const inflight = useRef(0);
  const loaded = useRef(false);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const commit = useCallback((next: Op[]) => {
    queue.current = next;
    setPending(next);
    void saveOps(next);
  }, []);

  const flush = useCallback(async () => {
    if (readOnly || busy.current || queue.current.length === 0) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    busy.current = true;
    setSyncing(true);
    try {
      const batch = queue.current.slice(0, 50);
      inflight.current = batch.length;
      const res = await syncExerciseOps(batch);
      if (res.ok) {
        const ack = [...res.done, ...res.rejected.map((r) => r.op)];
        commit(acknowledge(queue.current, ack));
        if (res.rejected.length) toast(res.rejected[0].error, "error");
        if (res.done.length) router.refresh();
      }
    } catch {
      // Réseau indisponible : on réessaiera au prochain retour en ligne.
    } finally {
      inflight.current = 0;
      busy.current = false;
      setSyncing(false);
    }
    if (queue.current.length && navigator.onLine) setTimeout(() => void flushRef.current(), 4000);
  }, [commit, readOnly, router, toast]);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  useEffect(() => {
    let alive = true;
    void loadOps().then((ops) => {
      if (!alive) return;
      loaded.current = true;
      // Fusion avec ce qui aurait été ajouté avant la fin du chargement.
      const merged = queue.current.reduce(enqueueOp, ops);
      queue.current = merged;
      setPending(merged);
      void flush();
    });
    const up = () => void flush();
    const vis = () => document.visibilityState === "visible" && void flush();
    window.addEventListener("online", up);
    document.addEventListener("visibilitychange", vis);
    return () => {
      alive = false;
      window.removeEventListener("online", up);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [flush]);

  const push = useCallback(
    (op: Op) => {
      if (readOnly) return;
      const next = enqueueAfterInflight(queue.current, inflight.current, { ...op, at: op.at ?? Date.now() });
      if (loaded.current) commit(next);
      else {
        queue.current = next;
        setPending(next);
      }
      void flush();
    },
    [commit, flush, readOnly],
  );

  const flushNow = useCallback(async () => {
    for (let i = 0; i < 3 && queue.current.length; i++) {
      while (busy.current) await new Promise((r) => setTimeout(r, 150));
      await flush();
    }
    return queue.current.length === 0;
  }, [flush]);

  const value = useMemo(() => ({ pending, online, syncing, readOnly, push, flushNow }), [pending, online, syncing, readOnly, push, flushNow]);
  return <SyncCtx.Provider value={value}>{children}</SyncCtx.Provider>;
}

/** Indicateur discret « En attente de synchronisation ». */
export function SyncIndicator() {
  const { pending, online, syncing } = useExerciseSync();
  if (pending.length === 0 && online) return null;
  return (
    <div className={s.sync} role="status" aria-live="polite">
      {online ? <RefreshCw size={14} strokeWidth={1.8} className={syncing ? "nl-spin" : undefined} /> : <CloudOff size={14} strokeWidth={1.8} />}
      {pending.length > 0
        ? `En attente de synchronisation (${pending.length})`
        : "Hors connexion : vos coches seront envoyées au retour du réseau"}
    </div>
  );
}
