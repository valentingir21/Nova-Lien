/**
 * Persistance locale de la file d'attente (IndexedDB, repli localStorage).
 * Ne contient que des coches en attente : aucune autre donnée du dossier.
 */
import type { Op } from "./ops";

const DB = "nl-offline";
const STORE = "kv";
const KEY = "exercise-ops";

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadOps(): Promise<Op[]> {
  const db = await openDb();
  if (!db) {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Op[];
    } catch {
      return [];
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve((req.result as Op[] | undefined) ?? []);
    req.onerror = () => resolve([]);
  });
}

export async function saveOps(ops: Op[]): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(KEY, JSON.stringify(ops));
    } catch {
      /* stockage indisponible : la file reste en mémoire */
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(ops, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
