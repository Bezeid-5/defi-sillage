import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { WaterBadge } from "@/components/water-badge";
import { getImpact, getSpotsWithScores } from "@/lib/data";
import { formatInteger } from "@/lib/format";

export default function HomePage() {
  return (
    <>
      <header className="mb-6">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-lagoon/15 text-lagoon">
            <Icon name="logo" size={30} />
          </span>
          <div>
            <h1 className="text-3xl font-black tracking-tight">Sillage</h1>
            <p className="text-sm text-mist">L&apos;état de l&apos;eau de ton spot</p>
          </div>
        </div>
        <Suspense fallback={<ImpactCard />}>
          <Impact />
        </Suspense>
      </header>

      <section aria-labelledby="spots-title">
        <h2 id="spots-title" className="mb-3 text-lg font-bold">
          Spots
        </h2>
        <Suspense fallback={<SpotListSkeleton />}>
          <SpotList />
        </Suspense>
      </section>
    </>
  );
}

async function Impact() {
  const impact = await getImpact();
  return <ImpactCard hours={impact.exposureHours} sessions={impact.sessions} />;
}

function ImpactCard({ hours, sessions }: { hours?: number; sessions?: number }) {
  return (
    <div className="card mt-5 flex items-center gap-4 p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lagoon text-abyss">
        <Icon name="drop" size={26} />
      </span>
      <p className="text-mist">
        <strong className="block text-3xl font-black text-foam tabular-nums">
          {hours === undefined ? "…" : formatInteger(hours)} h
        </strong>
        d&apos;exposition collectées pour la qualité des eaux
        {sessions !== undefined && <> · {formatInteger(sessions)} sessions</>}
      </p>
    </div>
  );
}

async function SpotList() {
  const spots = await getSpotsWithScores();
  if (spots.length === 0) {
    return (
      <p className="card p-4 text-mist">
        Aucun spot pour le moment. Lance <code>npm run db:seed</code> pour charger les données de démonstration.
      </p>
    );
  }
  const demo = spots.some((spot) => spot.rainSource === "demo");
  return (
    <>
      {demo && (
        <p className="mb-3 flex items-center gap-2 rounded-2xl border border-warn/50 bg-warn/10 px-4 py-3 text-sm font-semibold">
          <Icon name="rain" className="shrink-0 text-warn" /> Mode démo : pluie simulée (scénario de présentation).
        </p>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {spots.map((spot) => (
          <li key={spot.slug}>
            <Link
              href={`/spot/${spot.slug}`}
              className="card flex min-h-[88px] items-center gap-3 p-4 transition-colors hover:border-lagoon/60 active:bg-raised"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{spot.name}</p>
                <p className="truncate text-sm text-mist">{spot.city}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <WaterBadge level={spot.score.level} />
                  <span className="truncate text-sm text-mist">{spot.score.reasons[0]}</span>
                </div>
              </div>
              <Icon name="next" className="shrink-0 text-mist" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function SpotListSkeleton() {
  return (
    <ul className="grid gap-3 md:grid-cols-2" aria-label="Chargement des spots">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="card h-[104px] animate-pulse" />
      ))}
    </ul>
  );
}
