import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons";
import { LEVEL_STYLES, WaterBadge } from "@/components/water-badge";
import { getSpotDetails } from "@/lib/data";
import { cardinal, formatHour, formatNumber } from "@/lib/format";
import { RAIN_RED_MM } from "@/lib/water-score";
import type { SpotForecast } from "@/lib/weather";

export default function SpotPage({ params }: PageProps<"/spot/[slug]">) {
  return (
    <>
      <Link href="/" className="tap -ml-2 inline-flex items-center gap-1 px-2 font-semibold text-mist hover:text-foam">
        <Icon name="back" /> Spots
      </Link>
      <Suspense fallback={<SpotSkeleton />}>
        {params.then(({ slug }) => (
          <SpotContent slug={slug} />
        ))}
      </Suspense>
    </>
  );
}

async function SpotContent({ slug }: { slug: string }) {
  const details = await getSpotDetails(slug);
  if (!details) notFound();
  const { spot, forecast } = details;
  const { score, rain48hMm, rainSource } = spot;
  const level = LEVEL_STYLES[score.level];

  return (
    <article className="space-y-5">
      <header>
        <h1 className="text-3xl font-black tracking-tight">{spot.name}</h1>
        <p className="flex items-center gap-1 text-mist">
          <Icon name="pin" size={18} /> {spot.city} · {spot.region}
        </p>
      </header>

      {rain48hMm !== null && rain48hMm >= RAIN_RED_MM && (
        <div role="alert" className="flex gap-3 rounded-2xl border-2 border-bad bg-bad/15 p-4">
          <Icon name="alert" size={32} className="shrink-0 text-bad" />
          <div>
            <p className="text-lg font-black text-bad">Après la pluie : risque bactériologique élevé</p>
            <p className="mt-1 text-sm text-foam">
              {formatNumber(rain48hMm)} mm de pluie en 48 h. Les rejets d&apos;eaux usées et pluviales peuvent
              contaminer l&apos;eau : évite de boire la tasse et rince-toi à l&apos;eau douce.
            </p>
          </div>
        </div>
      )}

      <section aria-labelledby="score-title" className={`rounded-3xl border-2 p-5 ${level.ring}`}>
        <h2 id="score-title" className="text-sm font-semibold tracking-wide text-mist uppercase">
          Water Score · 48 dernières heures
        </h2>
        <div className="mt-3">
          <WaterBadge level={score.level} size="lg" />
        </div>
        <ul className="mt-4 space-y-2">
          {score.reasons.map((reason) => (
            <li key={reason} className="flex items-start gap-2">
              <span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${level.dot}`} />
              {reason}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-mist">
          Calculé à partir de {spot.recentSessions} session{spot.recentSessions > 1 ? "s" : ""} récente
          {spot.recentSessions > 1 ? "s" : ""} et de la pluie
          {rainSource === "live"
            ? " mesurée (Open-Meteo)"
            : rainSource === "demo"
              ? " simulée (mode démo)"
              : rainSource === "reports"
                ? " déclarée avec les sessions"
                : " (inconnue)"}
          .
        </p>
      </section>

      <Conditions forecast={forecast} rain48hMm={rain48hMm} demo={rainSource === "demo"} />

      <div className="fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[999] px-4 md:static md:px-0">
        <Link
          href={`/session?spot=${spot.slug}`}
          className="tap mx-auto flex max-w-3xl items-center justify-center gap-2 rounded-2xl bg-lagoon px-6 text-lg font-black text-abyss shadow-[0_8px_30px_rgb(46_230_214/0.35)] hover:bg-lagoon-deep"
        >
          <Icon name="play" /> Démarrer une session
        </Link>
      </div>
    </article>
  );
}

function Conditions({
  forecast,
  rain48hMm,
  demo,
}: {
  forecast: SpotForecast;
  rain48hMm: number | null;
  demo: boolean;
}) {
  const now = forecast.hours[0];
  const nextTide = forecast.tide?.events[0];

  return (
    <section aria-labelledby="forecast-title" className="space-y-3 pb-20 md:pb-0">
      <h2 id="forecast-title" className="text-lg font-bold">
        Conditions
      </h2>

      {(!forecast.weatherAvailable || !forecast.marineAvailable) && (
        <p className="card flex gap-2 p-4 text-sm text-mist">
          <Icon name="alert" className="shrink-0 text-warn" />
          {!forecast.weatherAvailable && !forecast.marineAvailable
            ? "Prévisions indisponibles pour le moment (Open-Meteo ne répond pas). Le Water Score reste calculé à partir des signalements."
            : !forecast.marineAvailable
              ? "Prévisions de houle et de marée indisponibles pour le moment."
              : "Prévisions de vent et de pluie indisponibles pour le moment."}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile icon="wave" label="Houle">
          {now?.waveHeightM != null ? `${formatNumber(now.waveHeightM)} m` : "–"}
          {now?.wavePeriodS != null && (
            <small>
              {Math.round(now.wavePeriodS)} s · {cardinal(now.waveDirection)}
            </small>
          )}
        </Tile>
        <Tile icon="wind" label="Vent">
          {now?.windKmh != null ? `${Math.round(now.windKmh)} km/h` : "–"}
          {now?.windKmh != null && (
            <small>
              {cardinal(now.windDirection)}
              {now.gustKmh != null && ` · rafales ${Math.round(now.gustKmh)}`}
            </small>
          )}
        </Tile>
        <Tile icon="rain" label="Pluie 48 h">
          {rain48hMm !== null ? `${formatNumber(rain48hMm)} mm` : "–"}
          <small>
            {rain48hMm === null ? "inconnue" : rain48hMm >= 20 ? "forte" : rain48hMm >= 5 ? "modérée" : "faible"}
            {demo && " · simulée"}
          </small>
        </Tile>
        <Tile icon="tide" label="Marée">
          {forecast.tide ? (forecast.tide.rising ? "Montante" : "Descendante") : "–"}
          {nextTide && (
            <small>
              {nextTide.kind === "high" ? "Pleine mer" : "Basse mer"} vers {formatHour(nextTide.time)}
            </small>
          )}
        </Tile>
      </div>

      {forecast.marineAvailable || forecast.weatherAvailable ? (
        <div className="card scroll-x overflow-x-auto p-3">
          <table className="w-full min-w-[560px] text-center text-sm">
            <caption className="sr-only">Prévisions heure par heure</caption>
            <thead className="text-mist">
              <tr>
                <th scope="row" className="py-1 text-left font-semibold">
                  Heure
                </th>
                {forecast.hours.map((h) => (
                  <th key={h.time} scope="col" className="py-1 font-semibold tabular-nums">
                    {formatHour(h.time).replace(":00", " h")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <Row label="Houle (m)" values={forecast.hours.map((h) => h.waveHeightM)} />
              <Row label="Période (s)" values={forecast.hours.map((h) => h.wavePeriodS)} digits={0} />
              <Row label="Vent (km/h)" values={forecast.hours.map((h) => h.windKmh)} digits={0} />
              {/* En mode démo, la pluie est simulée : on n'affiche pas la pluie réelle prévue. */}
              {!demo && <Row label="Pluie (mm)" values={forecast.hours.map((h) => h.precipitationMm)} />}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="text-xs text-mist">Prévisions : Open-Meteo (modèles météo et marine), mises à jour toutes les 15 min.</p>
    </section>
  );
}

function Tile({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="flex items-center gap-1.5 text-sm text-mist">
        <Icon name={icon} size={20} className="text-lagoon" /> {label}
      </p>
      <p className="mt-1 flex flex-col text-2xl font-black [&_small]:text-sm [&_small]:font-medium [&_small]:text-mist">
        {children}
      </p>
    </div>
  );
}

function Row({ label, values, digits = 1 }: { label: string; values: (number | null)[]; digits?: number }) {
  return (
    <tr className="border-t border-line">
      <th scope="row" className="py-2 pr-2 text-left font-medium whitespace-nowrap text-mist">
        {label}
      </th>
      {values.map((v, i) => (
        <td key={i} className="py-2">
          {v === null ? "–" : v.toLocaleString("fr-FR", { maximumFractionDigits: digits })}
        </td>
      ))}
    </tr>
  );
}

function SpotSkeleton() {
  return (
    <div className="space-y-4" aria-label="Chargement du spot">
      <div className="h-10 w-2/3 animate-pulse rounded-xl bg-surface" />
      <div className="h-44 animate-pulse rounded-3xl bg-surface" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
    </div>
  );
}
