"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Counter, PrimaryButton, SecondaryButton, ToggleTile } from "@/components/ui";
import { WaterBadge } from "@/components/water-badge";
import {
  OBSERVATION_LABELS,
  OBSERVATION_TYPES,
  PRACTICE_LABELS,
  PRACTICES,
  PRODUCT_LABELS,
  PRODUCTS,
  type ObservationType,
  type Practice,
  type Product,
  type WaterQuality,
} from "@/lib/constants";
import { formatDuration } from "@/lib/format";
import { enqueueSession } from "@/lib/outbox";
import { giveConsent, KEYS, readStorage, useNowSeconds, useStoredValue, writeStorage } from "@/lib/local-store";
import type { WaterScore } from "@/lib/water-score";
import { ConsentScreen } from "./consent-screen";

type SpotOption = { slug: string; name: string; city: string };

type Counts = { swimmers: number; waterUsers: number; boatsFishing: number; boatsLeisure: number; boatsSail: number };

/** Session en cours, conservée dans localStorage pour survivre à un rechargement. */
type Draft = {
  spotSlug: string;
  practice: Practice;
  startedAt: string;
  endedAt?: string;
  step: 1 | 2 | 3;
  counts: Counts;
  products: Product[];
  observations: ObservationType[];
  note: string;
  photoRef?: string;
  waterQuality?: WaterQuality;
};

/** `score` vaut null quand la session est partie en file d'attente (pas de réseau). */
type Result = { spotName: string; spotSlug: string; durationMin: number; score: WaterScore | null };

const EMPTY_COUNTS: Counts = { swimmers: 0, waterUsers: 0, boatsFishing: 0, boatsLeisure: 0, boatsSail: 0 };

const COUNTERS: { key: keyof Counts; label: string; icon: IconName }[] = [
  { key: "swimmers", label: "Baigneurs", icon: "swimmer" },
  { key: "waterUsers", label: "Surfeurs et autres pratiquants", icon: "surfer" },
  { key: "boatsFishing", label: "Bateaux de pêche", icon: "boatFishing" },
  { key: "boatsLeisure", label: "Bateaux de loisir", icon: "boatLeisure" },
  { key: "boatsSail", label: "Voiliers", icon: "boatSail" },
];

const QUALITY_CHOICES: { value: WaterQuality; label: string; hint: string; style: string }[] = [
  { value: "clear", label: "Claire", hint: "Rien d'anormal", style: "border-good text-good bg-good/10" },
  { value: "doubtful", label: "Douteuse", hint: "Couleur, odeur ou aspect inhabituel", style: "border-warn text-warn bg-warn/10" },
  { value: "polluted", label: "Polluée", hint: "Pollution évidente", style: "border-bad text-bad bg-bad/10" },
];

const QUICK_DURATIONS = [45, 60, 90, 120, 180];

function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Draft;
  } catch {
    return null;
  }
}

const saveDraft = (draft: Draft | null) => writeStorage(KEYS.session, draft ? JSON.stringify(draft) : null);

/** Modifie le brouillon à partir de sa version la plus récente (clics rapides successifs). */
function updateDraft(change: (current: Draft) => Partial<Draft>) {
  const current = parseDraft(readStorage(KEYS.session));
  if (current) saveDraft({ ...current, ...change(current) });
}

type Update = typeof updateDraft;

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export function SessionFlow({ spots, initialSpot }: { spots: SpotOption[]; initialSpot?: string }) {
  const draft = parseDraft(useStoredValue(KEYS.session));
  const anonId = useStoredValue(KEYS.anonId);
  const consent = useStoredValue(KEYS.consent);
  const [result, setResult] = useState<Result | null>(null);
  const [askConsent, setAskConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spotName = (slug: string) => spots.find((s) => s.slug === slug)?.name ?? slug;

  async function send(current: Draft, id: string) {
    setSending(true);
    setError(null);
    const observations = current.observations.map((type) => ({ type }));
    const note = current.note.trim();
    if ((note || current.photoRef) && observations.length === 0) observations.push({ type: "other" });
    const [first, ...rest] = observations;
    const payload = {
      anonId: id,
      spotSlug: current.spotSlug,
      practice: current.practice,
      startedAt: current.startedAt,
      endedAt: current.endedAt,
      ...current.counts,
      products: current.products,
      waterQuality: current.waterQuality,
      // La note et la référence photo accompagnent la première observation.
      observations: first
        ? [{ ...first, note: note || undefined, photoUrl: current.photoRef }, ...rest]
        : [],
    };
    const name = spotName(current.spotSlug);
    const durationMin = Math.max(1, Math.round((Date.parse(current.endedAt!) - Date.parse(current.startedAt)) / 60000));
    // Pas de réseau (ou serveur indisponible) : la session part en file d'attente
    // et sera envoyée automatiquement au retour de la connexion.
    const queue = () => {
      enqueueSession(payload, name);
      setResult({ spotName: name, spotSlug: current.spotSlug, durationMin, score: null });
      saveDraft(null);
    };
    try {
      if (!navigator.onLine) {
        queue();
        return;
      }
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status >= 500) {
        queue();
        return;
      }
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "L'envoi a échoué.");
        return;
      }
      setResult({
        spotName: data.spot?.name ?? name,
        spotSlug: current.spotSlug,
        durationMin: data.session.durationMin,
        score: data.spot?.score ?? null,
      });
      saveDraft(null);
    } catch {
      queue();
    } finally {
      setSending(false);
    }
  }

  if (result) return <ThankYou result={result} />;

  if (askConsent && draft) {
    return (
      <ConsentScreen
        onAccept={() => {
          setAskConsent(false);
          void send(draft, giveConsent());
        }}
        onDecline={() => setAskConsent(false)}
      />
    );
  }

  if (!draft) return <StartScreen spots={spots} initialSpot={initialSpot} />;
  if (!draft.endedAt) return <RunningScreen draft={draft} spotName={spotName(draft.spotSlug)} />;

  const submit = () => {
    if (!consent || !anonId) setAskConsent(true);
    else void send(draft, anonId);
  };

  return (
    <Debrief
      draft={draft}
      spotName={spotName(draft.spotSlug)}
      update={updateDraft}
      onSubmit={submit}
      sending={sending}
      error={error}
    />
  );
}

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------

function StartScreen({ spots, initialSpot }: { spots: SpotOption[]; initialSpot?: string }) {
  // L'URL du navigateur prime : hors ligne, la page servie par le cache a pu
  // être rendue pour un autre spot.
  const requested = useSearchParams().get("spot") ?? initialSpot;
  const [spotSlug, setSpotSlug] = useState(
    spots.some((s) => s.slug === requested) ? requested! : (spots[0]?.slug ?? ""),
  );
  const [practice, setPractice] = useState<Practice>("surf");
  const [showPast, setShowPast] = useState(false);

  const start = (startedAt: Date, endedAt?: Date) =>
    saveDraft({
      spotSlug,
      practice,
      startedAt: startedAt.toISOString(),
      endedAt: endedAt?.toISOString(),
      step: 1,
      counts: EMPTY_COUNTS,
      products: [],
      observations: [],
      note: "",
    });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black tracking-tight">Nouvelle session</h1>

      <label className="block">
        <span className="mb-2 block font-bold">Spot</span>
        <select
          value={spotSlug}
          onChange={(e) => setSpotSlug(e.target.value)}
          className="tap w-full rounded-2xl border-2 border-line bg-surface px-4 text-lg font-semibold text-foam"
        >
          {spots.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name} · {s.city}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="mb-2 font-bold">Pratique</legend>
        <div className="flex flex-wrap gap-2">
          {PRACTICES.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={practice === p}
              onClick={() => setPractice(p)}
              className={`tap rounded-2xl border-2 px-4 font-semibold ${
                practice === p ? "border-lagoon bg-lagoon/15 text-foam" : "border-line text-mist"
              }`}
            >
              {PRACTICE_LABELS[p]}
            </button>
          ))}
        </div>
      </fieldset>

      <PrimaryButton className="min-h-[72px] text-xl" disabled={!spotSlug} onClick={() => start(new Date())}>
        <Icon name="play" size={28} /> Démarrer le chrono
      </PrimaryButton>

      <div className="card p-4">
        <button
          type="button"
          aria-expanded={showPast}
          onClick={() => setShowPast(!showPast)}
          className="tap flex w-full items-center justify-between text-left font-semibold text-mist"
        >
          Déjà sorti de l&apos;eau ? Saisir une session terminée
          <Icon name="next" className={`transition-transform ${showPast ? "rotate-90" : ""}`} />
        </button>
        {showPast && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            {QUICK_DURATIONS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                disabled={!spotSlug}
                onClick={() => {
                  const end = new Date();
                  start(new Date(end.getTime() - minutes * 60_000), end);
                }}
                className="tap rounded-xl border-2 border-line font-bold hover:border-lagoon"
              >
                {formatDuration(minutes)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Chrono
// ---------------------------------------------------------------------------

function RunningScreen({ draft, spotName }: { draft: Draft; spotName: string }) {
  const nowSeconds = useNowSeconds();
  const elapsed = nowSeconds ? Math.max(0, nowSeconds - Math.floor(Date.parse(draft.startedAt) / 1000)) : 0;
  const hh = Math.floor(elapsed / 3600);
  const mm = Math.floor((elapsed % 3600) / 60);
  const ss = elapsed % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 text-center">
      <div>
        <p className="text-lg text-mist">
          {PRACTICE_LABELS[draft.practice]} à <strong className="text-foam">{spotName}</strong>
        </p>
        <p
          role="timer"
          aria-label="Durée de la session"
          className="mt-4 font-mono text-7xl font-black text-lagoon tabular-nums drop-shadow-[0_0_24px_rgb(46_230_214/0.35)]"
        >
          {pad(hh)}:{pad(mm)}
          <span className="text-4xl text-mist">:{pad(ss)}</span>
        </p>
        <p className="mt-3 text-sm text-mist">Le chrono continue même si tu fermes l&apos;app.</p>
      </div>
      <PrimaryButton
        className="min-h-[80px] max-w-sm text-xl"
        onClick={() => saveDraft({ ...draft, endedAt: new Date().toISOString(), step: 1 })}
      >
        <Icon name="stop" size={28} /> Terminer la session
      </PrimaryButton>
      <button
        type="button"
        className="tap px-4 font-semibold text-mist underline"
        onClick={() => {
          if (window.confirm("Annuler cette session ? Elle ne sera pas enregistrée.")) saveDraft(null);
        }}
      >
        Annuler la session
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Débrief en 3 étapes
// ---------------------------------------------------------------------------

const STEP_TITLES = { 1: "Affluence", 2: "Pollution observée", 3: "Perception de l'eau" } as const;

function Debrief({
  draft,
  spotName,
  update,
  onSubmit,
  sending,
  error,
}: {
  draft: Draft;
  spotName: string;
  update: Update;
  onSubmit: () => void;
  sending: boolean;
  error: string | null;
}) {
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const duration = Math.round((Date.parse(draft.endedAt!) - Date.parse(draft.startedAt)) / 60000);
  const step = draft.step;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-mist">
          {spotName} · {formatDuration(Math.max(1, duration))}
        </p>
        <div className="mt-2 flex items-center gap-3">
          <ol className="flex flex-1 gap-1.5" aria-label={`Étape ${step} sur 3`}>
            {[1, 2, 3].map((n) => (
              <li key={n} className={`h-2 flex-1 rounded-full ${n <= step ? "bg-lagoon" : "bg-raised"}`} />
            ))}
          </ol>
          <span className="text-sm font-bold text-mist">{step}/3</span>
        </div>
        <h1 className="mt-3 text-3xl font-black tracking-tight">{STEP_TITLES[step]}</h1>
      </header>

      {step === 1 && (
        <>
          <section aria-label="Fréquentation" className="space-y-2">
            {COUNTERS.map(({ key, label, icon }) => (
              <Counter
                key={key}
                label={label}
                icon={icon}
                value={draft.counts[key]}
                onStep={(delta) =>
                  update((d) => ({ counts: { ...d.counts, [key]: Math.min(999, Math.max(0, d.counts[key] + delta)) } }))
                }
              />
            ))}
          </section>
          <section aria-labelledby="products-title">
            <h2 id="products-title" className="mb-2 text-lg font-bold">
              Produits sur toi aujourd&apos;hui
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {PRODUCTS.map((p) => (
                <ToggleTile
                  key={p}
                  label={PRODUCT_LABELS[p]}
                  icon={p}
                  pressed={draft.products.includes(p)}
                  onToggle={() => update((d) => ({ products: toggle(d.products, p) }))}
                />
              ))}
            </div>
          </section>
        </>
      )}

      {step === 2 && (
        <>
          <p className="text-mist">Touche ce que tu as vu. Rien vu ? Passe à la suite.</p>
          <div className="grid grid-cols-3 gap-2">
            {OBSERVATION_TYPES.map((type) => (
              <ToggleTile
                key={type}
                label={OBSERVATION_LABELS[type]}
                icon={type}
                pressed={draft.observations.includes(type)}
                onToggle={() => update((d) => ({ observations: toggle(d.observations, type) }))}
              />
            ))}
          </div>
          <label className="block">
            <span className="mb-2 block font-bold">Note (facultatif)</span>
            <textarea
              value={draft.note}
              maxLength={280}
              rows={2}
              onChange={(e) => {
                const note = e.target.value;
                update(() => ({ note }));
              }}
              placeholder="Ex. : mousse brune près de l'embouchure"
              className="w-full rounded-2xl border-2 border-line bg-surface p-4 text-lg text-foam placeholder:text-mist/60"
            />
          </label>
          <div>
            <label className="tap flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line px-4 font-bold text-mist hover:border-lagoon">
              <Icon name="camera" />
              {draft.photoRef ? "Changer la photo" : "Ajouter une photo (facultatif)"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  // On ne conserve qu'une référence : aucune image n'est envoyée ni stockée.
                  update(() => ({ photoRef: `photo:${file.name.slice(0, 120)}:${file.size}` }));
                  setPhotoPreview(URL.createObjectURL(file));
                }}
              />
            </label>
            {draft.photoRef && (
              <div className="mt-2 flex items-center gap-3 text-sm text-mist">
                {photoPreview && (
                  // eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:), non optimisable
                  <img src={photoPreview} alt="Aperçu de la photo" className="size-16 rounded-xl object-cover" />
                )}
                <span className="flex-1">Photo notée (seule une référence est enregistrée, pas l&apos;image).</span>
                <button
                  type="button"
                  className="tap font-semibold underline"
                  onClick={() => {
                    update(() => ({ photoRef: undefined }));
                    setPhotoPreview(null);
                  }}
                >
                  Retirer
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {step === 3 && (
        <div className="space-y-3" role="radiogroup" aria-label="Perception de l'eau">
          {QUALITY_CHOICES.map((choice) => {
            const selected = draft.waterQuality === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => update(() => ({ waterQuality: choice.value }))}
                className={`flex min-h-[84px] w-full items-center gap-4 rounded-2xl border-2 px-5 text-left transition-all ${
                  selected ? `${choice.style} scale-[1.02] border-[3px]` : "border-line bg-surface text-foam"
                }`}
              >
                <Icon name={selected ? "check" : "drop"} size={32} />
                <span>
                  <span className="block text-2xl font-black">{choice.label}</span>
                  <span className="text-sm text-mist">{choice.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-2xl border-2 border-bad bg-bad/10 p-4 font-semibold text-foam">
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        {step > 1 && (
          <SecondaryButton onClick={() => update(() => ({ step: (step - 1) as Draft["step"] }))} aria-label="Étape précédente">
            <Icon name="back" />
          </SecondaryButton>
        )}
        {step < 3 ? (
          <PrimaryButton onClick={() => update(() => ({ step: (step + 1) as Draft["step"] }))}>
            Suivant <Icon name="next" />
          </PrimaryButton>
        ) : (
          <PrimaryButton onClick={onSubmit} disabled={!draft.waterQuality || sending}>
            {sending ? "Envoi…" : "Envoyer"} <Icon name="check" />
          </PrimaryButton>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Remerciement
// ---------------------------------------------------------------------------

function ThankYou({ result }: { result: Result }) {
  return (
    <div className="space-y-6 pt-4 text-center">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-lagoon text-abyss">
        <Icon name="heart" size={40} />
      </span>
      <div>
        <h1 className="text-3xl font-black">Merci !</h1>
        <p className="mt-2 text-mist">
          Tes {formatDuration(result.durationMin)} à {result.spotName} rejoignent la surveillance des eaux de Surfrider.
        </p>
      </div>
      {result.score ? (
        <section className="card p-5 text-left" aria-label="Nouveau Water Score">
          <p className="text-sm font-semibold tracking-wide text-mist uppercase">Water Score de {result.spotName}</p>
          <div className="mt-3">
            <WaterBadge level={result.score.level} size="lg" />
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {result.score.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="card flex gap-3 p-5 text-left" aria-label="Session en attente d'envoi">
          <Icon name="timer" size={32} className="shrink-0 text-lagoon" />
          <p>
            <strong className="block text-lg">Pas de réseau : session gardée sur ce téléphone.</strong>
            <span className="text-mist">
              Elle partira toute seule au retour de la connexion. Rien d&apos;autre à faire !
            </span>
          </p>
        </section>
      )}
      <p className="text-sm text-mist">Demain, un suivi santé de 5 secondes t&apos;attendra dans l&apos;onglet « Moi ».</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href={`/spot/${result.spotSlug}`}
          className="tap flex items-center justify-center rounded-2xl bg-lagoon px-5 text-lg font-black text-abyss"
        >
          Voir le spot
        </Link>
        <Link
          href="/moi"
          className="tap flex items-center justify-center rounded-2xl border-2 border-line px-5 text-lg font-bold"
        >
          Mon profil
        </Link>
      </div>
    </div>
  );
}
