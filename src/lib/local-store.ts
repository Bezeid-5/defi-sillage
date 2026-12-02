"use client";

/**
 * Petit magasin localStorage côté navigateur, lu avec useSyncExternalStore
 * (pas de décalage d'hydratation : côté serveur la valeur vaut `null`).
 *
 * Clés utilisées :
 * - sillage.consent : date du consentement (ISO)
 * - sillage.anonId  : identifiant anonyme, créé au consentement
 * - sillage.session : session en cours (chrono + débrief)
 */
import { useSyncExternalStore } from "react";

export const KEYS = {
  consent: "sillage.consent",
  anonId: "sillage.anonId",
  session: "sillage.session",
} as const;

const CHANGE_EVENT = "sillage:storage";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // navigation privée stricte : on fonctionne sans persistance
  }
}

export function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // stockage indisponible : on ignore
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Valeur brute d'une clé localStorage, réactive. */
export function useStoredValue(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => readStorage(key),
    () => null,
  );
}

/** Vrai une fois l'application hydratée dans le navigateur. */
export function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Enregistre le consentement et crée l'identifiant anonyme. */
export function giveConsent(): string {
  const existing = readStorage(KEYS.anonId);
  const anonId = existing ?? crypto.randomUUID();
  writeStorage(KEYS.anonId, anonId);
  writeStorage(KEYS.consent, new Date().toISOString());
  return anonId;
}

/** Oublie l'identifiant (après suppression des données). */
export function forgetIdentity() {
  writeStorage(KEYS.anonId, null);
  writeStorage(KEYS.consent, null);
}

/** Horloge à la seconde, pour le chrono. Côté serveur : 0. */
function subscribeClock(callback: () => void) {
  const timer = window.setInterval(callback, 1000);
  return () => window.clearInterval(timer);
}
export function useNowSeconds() {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
}
