"use client";

import { useEffect, useState } from "react";
import { flushOutbox, useOnline, useOutbox } from "@/lib/outbox";
import { Icon } from "./icons";

const RETRY_MS = 30_000;

/**
 * Enregistre le service worker (production) et envoie les sessions en attente
 * au chargement, au retour du réseau, puis toutes les 30 s tant qu'il en reste.
 * Affiche un bandeau discret : hors ligne / sessions en attente / envoi réussi.
 */
export function OutboxSync() {
  const pending = useOutbox().length;
  const online = useOnline();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!online || pending === 0) return;
    let timer: number | undefined;
    const run = async () => {
      const { sent, rejected } = await flushOutbox();
      if (sent > 0) {
        setMessage(`${sent} session${sent > 1 ? "s" : ""} en attente envoyée${sent > 1 ? "s" : ""}. Merci !`);
        window.setTimeout(() => setMessage(null), 5000);
      } else if (rejected > 0) {
        setMessage("Une session en attente contenait des données invalides et a été écartée.");
        window.setTimeout(() => setMessage(null), 6000);
      }
      timer = window.setTimeout(run, RETRY_MS);
    };
    void run();
    return () => window.clearTimeout(timer);
  }, [online, pending]);

  let content: React.ReactNode = null;
  if (message) {
    content = (
      <>
        <Icon name="check" size={20} className="shrink-0 text-good" /> {message}
      </>
    );
  } else if (!online) {
    content = (
      <>
        <Icon name="alert" size={20} className="shrink-0 text-warn" />
        Hors ligne{pending > 0 ? ` · ${pending} session${pending > 1 ? "s" : ""} en attente d'envoi` : " · tes sessions seront gardées"}
      </>
    );
  } else if (pending > 0) {
    content = (
      <>
        <Icon name="timer" size={20} className="shrink-0 text-lagoon" />
        {pending} session{pending > 1 ? "s" : ""} en attente d&apos;envoi…
      </>
    );
  }
  if (!content) return null;

  return (
    <div
      role="status"
      className="sticky top-0 z-[1001] mx-auto flex max-w-3xl items-center gap-2 border-b border-line bg-navy/95 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-sm font-semibold backdrop-blur md:top-[60px] md:rounded-b-2xl md:border-x"
    >
      {content}
    </div>
  );
}
