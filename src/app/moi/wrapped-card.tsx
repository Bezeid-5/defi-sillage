"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

type WrappedSession = {
  startedAt: string;
  durationMin: number;
  spot: { slug: string; name: string };
  observations: unknown[];
};

/** Chiffres de l'année en cours, calculés dans le navigateur. */
export function wrappedStats(sessions: WrappedSession[], year: number) {
  const ofYear = sessions.filter((s) => new Date(s.startedAt).getFullYear() === year);
  const bySpot = new Map<string, { name: string; count: number }>();
  for (const s of ofYear) {
    const entry = bySpot.get(s.spot.slug) ?? { name: s.spot.name, count: 0 };
    entry.count++;
    bySpot.set(s.spot.slug, entry);
  }
  const top = [...bySpot.values()].sort((a, b) => b.count - a.count)[0]?.name;
  return {
    year,
    sessions: ofYear.length,
    hours: Math.round(ofYear.reduce((sum, s) => sum + s.durationMin, 0) / 60),
    spots: bySpot.size,
    reports: ofYear.reduce((sum, s) => sum + s.observations.length, 0),
    top,
  };
}

/**
 * Carte « Sillage Wrapped » : aperçu, partage (Web Share API) ou téléchargement.
 * L'URL de l'image ne contient que les chiffres affichés, jamais l'identifiant.
 */
export function WrappedCard({ sessions, year }: { sessions: WrappedSession[]; year: number }) {
  const [status, setStatus] = useState<string | null>(null);
  const stats = wrappedStats(sessions, year);
  if (stats.sessions === 0) return null;

  const params = new URLSearchParams({
    year: String(stats.year),
    sessions: String(stats.sessions),
    hours: String(stats.hours),
    spots: String(stats.spots),
    reports: String(stats.reports),
    ...(stats.top ? { top: stats.top } : {}),
  });
  const src = `/api/wrapped.png?${params}`;
  const fileName = `sillage-wrapped-${stats.year}.png`;

  async function share() {
    setStatus(null);
    let blob: Blob;
    try {
      blob = await (await fetch(src)).blob();
    } catch {
      setStatus("Partage impossible pour le moment : vérifie ta connexion.");
      return;
    }
    const file = new File([blob], fileName, { type: "image/png" });
    const text = `Mon année ${stats.year} avec Sillage : ${stats.sessions} sessions, ${stats.hours} h dans l'eau, au service de la qualité des eaux.`;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Sillage Wrapped", text });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return; // partage annulé par l'utilisateur
        // Partage refusé par le navigateur : on bascule sur le téléchargement.
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    setStatus("Image téléchargée : tu peux la partager où tu veux.");
  }

  return (
    <section aria-labelledby="wrapped-title" className="card space-y-3 p-4">
      <h2 id="wrapped-title" className="flex items-center gap-2 text-lg font-bold">
        <Icon name="heart" className="text-lagoon" /> Mon Sillage Wrapped {stats.year}
      </h2>
      {/* eslint-disable-next-line @next/next/no-img-element -- image générée à la volée, déjà dimensionnée */}
      <img
        src={src}
        alt={`Sillage Wrapped ${stats.year} : ${stats.sessions} sessions, ${stats.hours} h dans l'eau, ${stats.spots} spots${stats.top ? `, spot préféré ${stats.top}` : ""}.`}
        width={1080}
        height={1350}
        loading="lazy"
        className="mx-auto h-auto w-full max-w-sm rounded-2xl border border-line"
      />
      <button
        type="button"
        onClick={share}
        className="tap flex w-full items-center justify-center gap-2 rounded-2xl bg-lagoon px-5 text-lg font-black text-abyss"
      >
        <Icon name="download" /> Partager ma carte
      </button>
      <p className="text-center text-sm text-mist">
        {status ?? "La carte ne contient que ces chiffres : ni identifiant, ni date, ni santé."}
      </p>
    </section>
  );
}
