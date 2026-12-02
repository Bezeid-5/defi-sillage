"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { LEVEL_STYLES } from "@/components/water-badge";
import {
  OBSERVATION_LABELS,
  PRACTICE_LABELS,
  SYMPTOM_LABELS,
  SYMPTOM_STATUSES,
  type ObservationType,
  type Practice,
  type SymptomStatus,
  type WaterQuality,
  WATER_QUALITY_LABELS,
} from "@/lib/constants";
import { formatDate, formatDuration, formatHour, formatInteger } from "@/lib/format";
import { forgetIdentity, KEYS, useIsClient, useStoredValue } from "@/lib/local-store";
import { WrappedCard } from "./wrapped-card";

type MySession = {
  id: string;
  practice: string;
  startedAt: string;
  endedAt: string;
  durationMin: number;
  waterQuality: string;
  rain48hMm: number | null;
  spot: { slug: string; name: string; city: string };
  observations: { type: string; note: string | null }[];
  symptoms: { dayOffset: number; status: string }[];
  products: string[];
};

type Loaded = { sessions: MySession[]; fetchedAt: number };

const DAY_MS = 24 * 60 * 60 * 1000;
/** On ne relance le suivi santé que pour les sessions de la dernière semaine. */
const FOLLOW_UP_WINDOW_MS = 7 * DAY_MS;

const QUALITY_LEVEL = { clear: "green", doubtful: "orange", polluted: "red" } as const;

const SYMPTOM_ICONS: Record<SymptomStatus, IconName> = { ok: "ok", ear: "ear", stomach: "stomach", skin: "skin" };

export function MyProfile() {
  const anonId = useStoredValue(KEYS.anonId);
  const isClient = useIsClient();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    if (!anonId) return;
    let cancelled = false;
    fetch(`/api/sessions?anonId=${encodeURIComponent(anonId)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((json: { sessions: MySession[] }) => {
        if (!cancelled) {
          setData({ sessions: json.sessions, fetchedAt: Date.now() });
          setError(null);
        }
      })
      .catch(() => !cancelled && setError("Impossible de charger tes données. Vérifie ta connexion."));
    return () => {
      cancelled = true;
    };
  }, [anonId, version]);

  if (!isClient) return <Skeleton />;

  if (!anonId) {
    return (
      <div className="space-y-5">
        <h1 className="text-3xl font-black tracking-tight">Moi</h1>
        <div className="card space-y-3 p-5">
          <Icon name="shield" size={36} className="text-lagoon" />
          <p className="text-lg font-bold">Aucune donnée sur ce téléphone.</p>
          <p className="text-mist">
            Sillage ne crée ni compte ni profil nominatif. Après ta première session envoyée, tu retrouveras ici ton
            historique, ton suivi santé et la possibilité d&apos;exporter ou de supprimer tes données.
          </p>
          <Link
            href="/session"
            className="tap flex items-center justify-center gap-2 rounded-2xl bg-lagoon px-5 text-lg font-black text-abyss"
          >
            <Icon name="play" /> Démarrer une session
          </Link>
        </div>
      </div>
    );
  }

  if (error) return <p role="alert" className="card p-5 text-foam">{error}</p>;
  if (!data) return <Skeleton />;

  const { sessions, fetchedAt } = data;
  const todos = sessions.flatMap((s) => {
    const ended = Date.parse(s.endedAt);
    if (fetchedAt - ended > FOLLOW_UP_WINDOW_MS) return [];
    return ([1, 2] as const)
      .filter((day) => fetchedAt - ended >= day * DAY_MS && !s.symptoms.some((c) => c.dayOffset === day))
      .map((day) => ({ session: s, day }));
  });
  const hours = sessions.reduce((sum, s) => sum + s.durationMin, 0) / 60;
  const spots = new Set(sessions.map((s) => s.spot.slug)).size;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black tracking-tight">Moi</h1>

      <FollowUps todos={todos} anonId={anonId} onDone={reload} />

      <section aria-label="Mes chiffres" className="grid grid-cols-3 gap-3">
        <Stat value={formatInteger(sessions.length)} label={sessions.length > 1 ? "sessions" : "session"} />
        <Stat value={`${formatInteger(Math.round(hours))} h`} label="dans l'eau" />
        <Stat value={formatInteger(spots)} label={spots > 1 ? "spots" : "spot"} />
      </section>

      <WrappedCard sessions={sessions} year={new Date(fetchedAt).getFullYear()} />

      <section aria-labelledby="history-title" className="space-y-3">
        <h2 id="history-title" className="text-lg font-bold">
          Historique
        </h2>
        {sessions.length === 0 ? (
          <p className="card p-4 text-mist">Aucune session pour l&apos;instant.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => (
              <SessionItem key={s.id} session={s} />
            ))}
          </ul>
        )}
      </section>

      <MyData anonId={anonId} sessions={sessions} />
    </div>
  );
}

// ---------------------------------------------------------------------------

function FollowUps({
  todos,
  anonId,
  onDone,
}: {
  todos: { session: MySession; day: 1 | 2 }[];
  anonId: string;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (todos.length === 0) {
    return (
      <p className="card flex items-center gap-3 p-4 text-mist">
        <Icon name="check" className="shrink-0 text-good" /> Aucun suivi santé en attente.
      </p>
    );
  }

  async function answer(sessionId: string, dayOffset: 1 | 2, status: SymptomStatus) {
    setBusy(`${sessionId}-${dayOffset}`);
    setError(null);
    try {
      const response = await fetch("/api/symptoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, anonId, dayOffset, status }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "L'envoi a échoué.");
        return;
      }
      onDone();
    } catch {
      setError("Pas de réseau pour le moment, réessaie plus tard.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="followup-title" className="space-y-3">
      <h2 id="followup-title" className="flex items-center gap-2 text-lg font-bold">
        <Icon name="heart" className="text-lagoon" /> Suivi santé
        <span className="rounded-full bg-lagoon px-2 text-sm font-black text-abyss">{todos.length}</span>
      </h2>
      {error && (
        <p role="alert" className="rounded-2xl border-2 border-bad bg-bad/10 p-3">
          {error}
        </p>
      )}
      {todos.map(({ session, day }) => {
        const key = `${session.id}-${day}`;
        return (
          <div key={key} className="card space-y-3 border-lagoon/50 p-4">
            <p>
              <strong>Comment te sens-tu {day === 1 ? "1 jour" : "2 jours"} après</strong> ta session à{" "}
              {session.spot.name} du {formatDate(session.startedAt, { weekday: "long" })} ?
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SYMPTOM_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={busy === key}
                  onClick={() => answer(session.id, day, status)}
                  className={`tap flex items-center justify-center gap-2 rounded-2xl border-2 px-3 text-lg font-bold disabled:opacity-50 ${
                    status === "ok"
                      ? "col-span-2 border-good bg-good/15 text-foam"
                      : "border-line bg-surface text-foam hover:border-warn"
                  }`}
                >
                  <Icon name={SYMPTOM_ICONS[status]} size={26} className={status === "ok" ? "text-good" : "text-warn"} />
                  {SYMPTOM_LABELS[status]}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <p className="text-sm text-mist">
        Ces réponses, même « Tout va bien », permettent à Surfrider de comparer les jours de pluie et les jours secs.
      </p>
    </section>
  );
}

function SessionItem({ session: s }: { session: MySession }) {
  const quality = s.waterQuality as WaterQuality;
  const level = LEVEL_STYLES[QUALITY_LEVEL[quality] ?? "unknown"];
  const symptoms = s.symptoms
    .filter((c) => c.status !== "ok")
    .map((c) => `J+${c.dayOffset} : ${SYMPTOM_LABELS[c.status as SymptomStatus] ?? c.status}`);
  return (
    <li className="card flex gap-3 p-4">
      <span aria-hidden="true" className={`mt-1.5 size-3 shrink-0 rounded-full ${level.dot}`} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-2">
          <Link href={`/spot/${s.spot.slug}`} className="font-bold hover:text-lagoon">
            {s.spot.name}
          </Link>
          <span className="text-sm text-mist">
            {formatDate(s.startedAt)} · {formatHour(new Date(s.startedAt))}
          </span>
        </p>
        <p className="text-sm text-mist">
          {PRACTICE_LABELS[s.practice as Practice] ?? s.practice} · {formatDuration(s.durationMin)} · eau{" "}
          <span className={`font-semibold ${level.text}`}>
            {(WATER_QUALITY_LABELS[quality] ?? s.waterQuality).toLowerCase()}
          </span>
        </p>
        {s.observations.length > 0 && (
          <p className="mt-1 text-sm">
            {s.observations.map((o) => OBSERVATION_LABELS[o.type as ObservationType] ?? o.type).join(", ")}
          </p>
        )}
        {symptoms.length > 0 && <p className="mt-1 text-sm text-warn">{symptoms.join(" · ")}</p>}
      </div>
    </li>
  );
}

function MyData({ anonId, sessions }: { anonId: string; sessions: MySession[] }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function exportJson() {
    const blob = new Blob([JSON.stringify({ anonId, exportedAt: new Date().toISOString(), sessions }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sillage-mes-donnees.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAll() {
    if (!window.confirm("Supprimer définitivement toutes tes sessions et ton suivi santé ? Cette action est irréversible.")) {
      return;
    }
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch(`/api/sessions?anonId=${encodeURIComponent(anonId)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      forgetIdentity();
    } catch {
      setError("La suppression a échoué. Réessaie avec du réseau.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section aria-labelledby="data-title" className="card space-y-3 p-4">
      <h2 id="data-title" className="flex items-center gap-2 text-lg font-bold">
        <Icon name="shield" className="text-lagoon" /> Mes données
      </h2>
      <p className="text-sm text-mist">
        Identifiant anonyme de ce téléphone : <code className="break-all text-foam">{anonId}</code>
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={exportJson}
          className="tap flex items-center justify-center gap-2 rounded-2xl border-2 border-line px-4 font-bold hover:border-lagoon"
        >
          <Icon name="download" /> Exporter mes données
        </button>
        <button
          type="button"
          onClick={deleteAll}
          disabled={deleting}
          className="tap flex items-center justify-center gap-2 rounded-2xl border-2 border-bad px-4 font-bold text-bad hover:bg-bad/10 disabled:opacity-50"
        >
          <Icon name="trash" /> {deleting ? "Suppression…" : "Supprimer mes données"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-bad">
          {error}
        </p>
      )}
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="card p-3 text-center">
      <p className="text-2xl font-black tabular-nums">{value}</p>
      <p className="text-sm text-mist">{label}</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4" aria-label="Chargement">
      <div className="h-10 w-1/3 animate-pulse rounded-xl bg-surface" />
      <div className="h-40 animate-pulse rounded-2xl bg-surface" />
      <div className="h-64 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}
