import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons";
import { OBSERVATION_LABELS, OBSERVATION_TYPES } from "@/lib/constants";
import { getSpotOptions, getSpotsWithScores, getStats, type RainVsSymptoms, type Stats } from "@/lib/data";
import { formatDate, formatInteger, formatPercent } from "@/lib/format";
import { statsFilterSchema, type StatsFilter } from "@/lib/schemas";
import { DRY_COLOR, MonthlyChart, ObservationChart, RAIN_COLOR, SpotRainChart } from "./charts";
import { MapLoader } from "./map-loader";

export const metadata: Metadata = { title: "Tableau de bord Surfrider" };

/** Seuil sous lequel on signale qu'un taux repose sur trop peu de réponses. */
const FEW_ANSWERS = 30;

export default function SurfriderPage({ searchParams }: PageProps<"/surfrider">) {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold tracking-wide text-lagoon uppercase">Surfrider Foundation Europe</p>
        <h1 className="text-3xl font-black tracking-tight">Tableau de bord</h1>
        <p className="mt-1 text-mist">
          Données de terrain anonymes collectées toute l&apos;année par les pratiquants.
        </p>
      </header>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function parseFilter(raw: Record<string, string | string[] | undefined>): StatsFilter {
  const entries = Object.entries(raw).filter(
    (e): e is [string, string] => typeof e[1] === "string" && e[1] !== "",
  );
  const parsed = statsFilterSchema.safeParse(Object.fromEntries(entries));
  return parsed.success ? parsed.data : {};
}

async function Dashboard({ searchParams }: Pick<PageProps<"/surfrider">, "searchParams">) {
  const filter = parseFilter(await searchParams);
  const [stats, spots, options] = await Promise.all([getStats(filter), getSpotsWithScores(), getSpotOptions()]);
  const query = new URLSearchParams(filter as Record<string, string>).toString();
  const sessionsBySpot = new Map(stats.bySpot.map((s) => [s.slug, s.sessions]));

  return (
    <>
      <Filters filter={filter} spots={options} />

      <section aria-label="Chiffres clés" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi icon="timer" label="Sessions" value={formatInteger(stats.totals.sessions)} />
        <Kpi icon="drop" label="Heures d'exposition" value={`${formatInteger(stats.totals.exposureHours)} h`} />
        <Kpi icon="pin" label="Spots couverts" value={formatInteger(stats.totals.spots)} />
        <Kpi
          icon="alert"
          label="Eau douteuse ou polluée"
          value={formatPercent(stats.totals.degradedShare)}
        />
      </section>

      <RainSection stats={stats} />

      <section aria-labelledby="map-title" className="card space-y-3 p-4">
        <h2 id="map-title" className="text-xl font-bold">
          Water Score des spots (48 dernières heures)
        </h2>
        <MapLoader
          spots={spots.map((s) => ({
            slug: s.slug,
            name: s.name,
            city: s.city,
            lat: s.lat,
            lng: s.lng,
            level: s.score.level,
            reason: s.score.reasons[0] ?? "",
            sessions: sessionsBySpot.get(s.slug) ?? 0,
          }))}
        />
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mist" aria-label="Légende de la carte">
          <li><span className="mr-1 inline-block size-3 rounded-full bg-good" />Eau saine</li>
          <li><span className="mr-1 inline-block size-3 rounded-full bg-warn" />Vigilance</li>
          <li><span className="mr-1 inline-block size-3 rounded-full bg-bad" />Risque élevé</li>
          <li><span className="mr-1 inline-block size-3 rounded-full bg-unknown" />Pas de données</li>
        </ul>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="monthly-title" className="card space-y-3 p-4">
          <h2 id="monthly-title" className="text-xl font-bold">
            Sessions par mois
          </h2>
          {stats.monthly.length > 0 ? (
            <MonthlyChart
              rows={stats.monthly.map((m) => ({
                label: formatDate(`${m.month}-15T12:00:00Z`, { day: undefined, month: "short" }),
                sessions: m.sessions,
                hours: m.hours,
              }))}
            />
          ) : (
            <Empty />
          )}
        </section>

        <section aria-labelledby="obs-title" className="card space-y-3 p-4">
          <h2 id="obs-title" className="text-xl font-bold">
            Pollutions observées
          </h2>
          {Object.values(stats.observations).some((n) => n > 0) ? (
            <ObservationChart
              rows={OBSERVATION_TYPES.map((t) => ({ label: OBSERVATION_LABELS[t], count: stats.observations[t] })).sort(
                (a, b) => b.count - a.count,
              )}
            />
          ) : (
            <Empty />
          )}
        </section>
      </div>

      <a
        href={`/api/export.csv${query ? `?${query}` : ""}`}
        download
        className="tap flex items-center justify-center gap-2 rounded-2xl bg-lagoon px-5 text-lg font-black text-abyss shadow-[0_8px_30px_rgb(46_230_214/0.3)] hover:bg-lagoon-deep"
      >
        <Icon name="download" /> Exporter les données (CSV)
      </a>
      <p className="text-center text-sm text-mist">
        Une ligne par session, filtres appliqués. Aucun identifiant de pratiquant n&apos;est exporté.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------
// Graphique principal : symptômes avec / sans pluie
// ---------------------------------------------------------------------------

/** Phrase de lecture générée à partir des chiffres. */
function readingSentence(value: RainVsSymptoms, threshold: number) {
  const { withRain, withoutRain } = value;
  if (withRain.rate === null || withoutRain.rate === null) {
    return "Pas assez de suivis santé sur cette sélection pour comparer les jours de pluie et les jours secs.";
  }
  let sentence = `Après ${threshold} mm de pluie ou plus en 48 h, ${formatPercent(withRain.rate)} des suivis santé signalent un symptôme (oreille, ventre ou peau), contre ${formatPercent(withoutRain.rate)} par temps sec`;
  if (withoutRain.rate > 0 && withRain.rate > withoutRain.rate) {
    const ratio = withRain.rate / withoutRain.rate;
    sentence += ` : un risque ${ratio.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} fois plus élevé`;
  }
  sentence += ".";
  if (withRain.checks < FEW_ANSWERS || withoutRain.checks < FEW_ANSWERS) {
    sentence += " Attention : peu de réponses, ce résultat est à interpréter avec prudence.";
  }
  return sentence;
}

function RainSection({ stats }: { stats: Stats }) {
  const { withRain, withoutRain } = stats.rainVsSymptoms;
  const max = Math.max(withRain.rate ?? 0, withoutRain.rate ?? 0, 0.01);
  const rows = stats.bySpot
    .filter((s) => s.rainVsSymptoms.withRain.checks + s.rainVsSymptoms.withoutRain.checks > 0)
    .map((s) => ({
      name: s.name,
      dry: s.rainVsSymptoms.withoutRain.rate,
      rain: s.rainVsSymptoms.withRain.rate,
      dryChecks: s.rainVsSymptoms.withoutRain.checks,
      rainChecks: s.rainVsSymptoms.withRain.checks,
    }));

  return (
    <section aria-labelledby="rain-title" className="card space-y-5 border-lagoon/40 p-4 md:p-6">
      <div>
        <h2 id="rain-title" className="text-2xl font-black">
          Taux de symptômes avec et sans pluie
        </h2>
        <p className="mt-1 text-sm text-mist">
          Part des suivis santé (J+1 et J+2) signalant une otite, une gastro-entérite ou une irritation cutanée.
          « Avec pluie » : au moins {stats.rainThresholdMm} mm dans les 48 h avant la session.
        </p>
      </div>

      <p className="rounded-2xl bg-raised p-4 text-lg leading-snug font-semibold">
        {readingSentence(stats.rainVsSymptoms, stats.rainThresholdMm)}
      </p>

      <div className="space-y-4" role="group" aria-label="Taux global">
        {[
          { label: "Sans pluie", bucket: withoutRain, color: DRY_COLOR, icon: "drop" as IconName },
          { label: "Avec pluie", bucket: withRain, color: RAIN_COLOR, icon: "rain" as IconName },
        ].map(({ label, bucket, color, icon }) => (
          <div key={label}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="flex items-center gap-2 font-bold">
                <Icon name={icon} size={22} style={{ color }} /> {label}
              </span>
              <span className="text-sm text-mist">{formatInteger(bucket.checks)} réponses</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 flex-1 rounded-r-lg">
                <div
                  className="h-full rounded-r-[4px]"
                  style={{ width: `${((bucket.rate ?? 0) / max) * 100}%`, minWidth: 4, background: color }}
                  title={`${label} : ${formatPercent(bucket.rate, 1)} (${bucket.symptomatic} / ${bucket.checks})`}
                />
              </div>
              <span className="w-16 text-right text-2xl font-black tabular-nums">{formatPercent(bucket.rate)}</span>
            </div>
          </div>
        ))}
      </div>

      {rows.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-bold">Par spot</h3>
          <SpotRainChart rows={rows} />
          <details className="text-sm">
            <summary className="tap flex cursor-pointer items-center font-semibold text-mist">
              Voir les données en tableau
            </summary>
            <div className="scroll-x overflow-x-auto">
              <table className="w-full min-w-[480px] text-left">
                <thead className="text-mist">
                  <tr>
                    <th className="py-2">Spot</th>
                    <th className="py-2">Sans pluie</th>
                    <th className="py-2">Avec pluie</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {rows.map((r) => (
                    <tr key={r.name} className="border-t border-line">
                      <td className="py-2 font-semibold">{r.name}</td>
                      <td className="py-2">
                        {formatPercent(r.dry, 1)} <span className="text-mist">({r.dryChecks} rép.)</span>
                      </td>
                      <td className="py-2">
                        {formatPercent(r.rain, 1)} <span className="text-mist">({r.rainChecks} rép.)</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Filtres (formulaire GET : fonctionne sans JavaScript)
// ---------------------------------------------------------------------------

function Filters({ filter, spots }: { filter: StatsFilter; spots: { slug: string; name: string }[] }) {
  const field = "tap w-full rounded-xl border-2 border-line bg-surface px-3 text-foam";
  return (
    <form method="get" action="/surfrider" className="card grid grid-cols-2 gap-3 p-4 md:grid-cols-[1.4fr_1fr_1fr_1.2fr_auto] md:items-end">
      <label className="col-span-2 md:col-span-1">
        <span className="mb-1 block text-sm font-semibold text-mist">Spot</span>
        <select name="spot" defaultValue={filter.spot ?? ""} className={field}>
          <option value="">Tous les spots</option>
          {spots.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="mb-1 block text-sm font-semibold text-mist">Du</span>
        <input type="date" name="from" defaultValue={filter.from ?? ""} className={field} />
      </label>
      <label>
        <span className="mb-1 block text-sm font-semibold text-mist">Au</span>
        <input type="date" name="to" defaultValue={filter.to ?? ""} className={field} />
      </label>
      <label className="col-span-2 md:col-span-1">
        <span className="mb-1 block text-sm font-semibold text-mist">Type de pollution</span>
        <select name="type" defaultValue={filter.type ?? ""} className={field}>
          <option value="">Tous</option>
          {OBSERVATION_TYPES.map((t) => (
            <option key={t} value={t}>
              {OBSERVATION_LABELS[t]}
            </option>
          ))}
        </select>
      </label>
      <div className="col-span-2 flex gap-2 md:col-span-1">
        <button type="submit" className="tap flex-1 rounded-xl bg-lagoon px-4 font-black text-abyss">
          Filtrer
        </button>
        <a href="/surfrider" className="tap grid place-items-center rounded-xl border-2 border-line px-3" aria-label="Réinitialiser les filtres">
          <Icon name="close" />
        </a>
      </div>
    </form>
  );
}

function Kpi({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="card p-4">
      <Icon name={icon} size={22} className="text-lagoon" />
      <p className="mt-2 text-3xl font-black tabular-nums">{value}</p>
      <p className="text-sm text-mist">{label}</p>
    </div>
  );
}

function Empty() {
  return <p className="py-8 text-center text-mist">Aucune donnée pour ces filtres.</p>;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-label="Chargement du tableau de bord">
      <div className="h-24 animate-pulse rounded-2xl bg-surface" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}
