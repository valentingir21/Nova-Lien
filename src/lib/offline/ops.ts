/**
 * File d'attente hors ligne des coches (logique pure, testée).
 * Chaque action porte un identifiant unique (op) : rejouée deux fois, elle
 * ne crée jamais de doublon côté serveur (contrainte unique op_id + upsert
 * sur jour et créneau). En local, les actions qui s'annulent sont fusionnées.
 */
import type { Feeling } from "@/lib/domain/exercises";
import { logKey } from "@/lib/domain/exercises";

export type LogOp = {
  kind: "log";
  op: string;
  exerciseId: string;
  dogId: string;
  day: string;
  /** null : créneau attribué par le serveur (exercice « en situation »). */
  slot: number | null;
  source: "check" | "guided" | "walk" | "situation";
  feeling?: Feeling | null;
  note?: string | null;
  doneBy?: string | null;
  at?: number;
};
export type UnlogOp = {
  kind: "unlog";
  op: string;
  exerciseId: string;
  dogId: string;
  day: string;
  slot: number | null;
  /** Pour retirer une coche « en situation » encore identifiée par son op. */
  targetOp?: string | null;
  at?: number;
};
/** Complète une coche déjà faite (ressenti, note, « fait par ») en la désignant par son op. */
export type PatchOp = {
  kind: "patch";
  op: string;
  targetOp: string;
  exerciseId: string;
  dogId: string;
  day: string;
  slot: null;
  feeling?: Feeling | null;
  note?: string | null;
  doneBy?: string | null;
  at?: number;
};
export type Op = LogOp | UnlogOp | PatchOp;

const keyOf = (o: Op) => (o.kind === "patch" || o.slot == null ? null : logKey(o.exerciseId, o.day, o.slot));

/**
 * Fusionne une nouvelle action dans la file :
 * - coche puis décoche du même créneau, toutes deux en attente : elles s'annulent ;
 * - deux coches du même créneau : la seconde complète la première (ressenti, note…) ;
 * - une action déjà présente (même op) n'est jamais ajoutée deux fois.
 */
export function enqueue(queue: Op[], next: Op): Op[] {
  if (queue.some((o) => o.op === next.op)) return queue;
  if (next.kind === "patch") {
    const idx = queue.findIndex((o) => o.kind === "log" && o.op === next.targetOp);
    if (idx >= 0) {
      const prev = queue[idx] as LogOp;
      const merged: LogOp = {
        ...prev,
        feeling: next.feeling ?? prev.feeling ?? null,
        note: next.note ?? prev.note ?? null,
        doneBy: next.doneBy ?? prev.doneBy ?? null,
      };
      return queue.map((o, i) => (i === idx ? merged : o));
    }
    return [...queue, next];
  }
  const k = keyOf(next);
  if (next.kind === "unlog") {
    const idx = queue.findIndex(
      (o) => o.kind === "log" && ((k && keyOf(o) === k) || (next.targetOp && o.op === next.targetOp)),
    );
    if (idx >= 0) return queue.filter((_, i) => i !== idx);
    return [...queue, next];
  }
  if (k) {
    const idx = queue.findIndex((o) => o.kind === "log" && keyOf(o) === k);
    if (idx >= 0) {
      const prev = queue[idx] as LogOp;
      const merged: LogOp = {
        ...prev,
        source: next.source === "guided" ? "guided" : prev.source,
        feeling: next.feeling ?? prev.feeling ?? null,
        note: next.note ?? prev.note ?? null,
        doneBy: next.doneBy ?? prev.doneBy ?? null,
      };
      return queue.map((o, i) => (i === idx ? merged : o));
    }
    // Une décoche en attente suivie d'une coche du même créneau : on garde les deux, dans l'ordre.
  }
  return [...queue, next];
}

/** Retire les actions confirmées par le serveur. */
export function acknowledge(queue: Op[], done: string[]): Op[] {
  const set = new Set(done);
  return queue.filter((o) => !set.has(o.op));
}

/** Créneaux cochés après application des actions en attente (affichage optimiste). */
export function overlay(serverKeys: Iterable<string>, queue: Op[]): Set<string> {
  const out = new Set(serverKeys);
  for (const o of queue) {
    const k = keyOf(o);
    if (!k) continue;
    if (o.kind === "log") out.add(k);
    else out.delete(k);
  }
  return out;
}

/** Nombre de coches « en situation » en attente pour un exercice et un jour. */
export function pendingSituations(queue: Op[], exerciseId: string, day?: string): number {
  let n = 0;
  for (const o of queue) {
    if (o.kind === "patch" || o.exerciseId !== exerciseId || o.slot != null || (day && o.day !== day)) continue;
    n += o.kind === "log" ? 1 : -1;
  }
  return n;
}

export function newOpId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Repli (vieux navigateurs) : UUID v4 pseudo-aléatoire.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * Journal « effectif » : journal du serveur + actions en attente.
 * Sert à recalculer la checklist du jour côté client, même hors ligne.
 */
export function applyToLogs<L extends { exercise_id: string; day: string; slot: number; feeling?: string | null }>(logs: L[], queue: Op[]): (L | { exercise_id: string; day: string; slot: number; feeling: string | null; pending: true })[] {
  let out: (L | { exercise_id: string; day: string; slot: number; feeling: string | null; pending: true })[] = [...logs];
  let synthetic = 1000;
  for (const o of queue) {
    if (o.kind === "patch") continue;
    if (o.kind === "log") {
      if (o.slot == null) {
        out.push({ exercise_id: o.exerciseId, day: o.day, slot: synthetic++, feeling: o.feeling ?? null, pending: true });
      } else if (!out.some((l) => l.exercise_id === o.exerciseId && l.day === o.day && l.slot === o.slot)) {
        out.push({ exercise_id: o.exerciseId, day: o.day, slot: o.slot, feeling: o.feeling ?? null, pending: true });
      }
    } else if (o.slot != null) {
      out = out.filter((l) => !(l.exercise_id === o.exerciseId && l.day === o.day && l.slot === o.slot));
    }
  }
  return out;
}

/**
 * Ajoute une action sans toucher aux `frozen` premières, déjà en cours d'envoi :
 * fusionner un ressenti dans une coche en vol le perdrait (elle serait confirmée sans lui).
 */
export function enqueueAfterInflight(queue: Op[], frozen: number, next: Op): Op[] {
  if (queue.some((o) => o.op === next.op)) return queue;
  const n = Math.max(0, Math.min(frozen, queue.length));
  return [...queue.slice(0, n), ...enqueue(queue.slice(n), next)];
}
