"use client";

/**
 * File d'attente d'envoi (« boîte d'envoi ») pour les sessions saisies sans réseau.
 *
 * Les sessions sont gardées dans localStorage (`sillage.outbox`) puis envoyées
 * à `POST /api/sessions` au retour de la connexion (voir OutboxSync).
 */
import { useSyncExternalStore } from "react";
import { readStorage, useStoredValue, writeStorage } from "./local-store";

export const OUTBOX_KEY = "sillage.outbox";

export type OutboxItem = {
  id: string;
  spotName: string;
  queuedAt: string;
  /** Corps prêt à envoyer à POST /api/sessions. */
  payload: Record<string, unknown>;
};

function parse(raw: string | null): OutboxItem[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? (value as OutboxItem[]) : [];
  } catch {
    return [];
  }
}

const save = (items: OutboxItem[]) => writeStorage(OUTBOX_KEY, items.length ? JSON.stringify(items) : null);

export function enqueueSession(payload: Record<string, unknown>, spotName: string) {
  const items = parse(readStorage(OUTBOX_KEY));
  items.push({ id: crypto.randomUUID(), spotName, queuedAt: new Date().toISOString(), payload });
  save(items);
}

export function useOutbox(): OutboxItem[] {
  // Valeur brute (chaîne) comme instantané stable, analysée à chaque rendu.
  return parse(useStoredValue(OUTBOX_KEY));
}

let flushing = false;

/**
 * Envoie les sessions en attente, dans l'ordre. S'arrête à la première erreur
 * réseau ou serveur (5xx) pour réessayer plus tard. Une session refusée pour
 * données invalides (4xx) ne passera jamais : elle est retirée de la file.
 */
export async function flushOutbox(): Promise<{ sent: number; rejected: number }> {
  if (flushing) return { sent: 0, rejected: 0 };
  flushing = true;
  let sent = 0;
  let rejected = 0;
  try {
    for (const item of parse(readStorage(OUTBOX_KEY))) {
      let response: Response;
      try {
        response = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.payload),
        });
      } catch {
        break; // toujours hors ligne
      }
      if (response.status >= 500) break;
      if (response.ok) sent++;
      else rejected++;
      save(parse(readStorage(OUTBOX_KEY)).filter((i) => i.id !== item.id));
    }
  } finally {
    flushing = false;
  }
  return { sent, rejected };
}

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/** État de connexion du navigateur (vrai côté serveur). */
export function useOnline() {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}
