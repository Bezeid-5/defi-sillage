"use client";

import dynamic from "next/dynamic";
import type { MapSpot } from "./spot-map";

// Leaflet a besoin de `window` : la carte n'est rendue que dans le navigateur.
const SpotMap = dynamic(() => import("./spot-map"), {
  ssr: false,
  loading: () => <div className="h-[380px] animate-pulse rounded-2xl bg-surface md:h-[460px]" />,
});

export function MapLoader({ spots }: { spots: MapSpot[] }) {
  return <SpotMap spots={spots} />;
}
