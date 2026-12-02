"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { LEVEL_STYLES } from "@/components/water-badge";
import type { WaterLevel } from "@/lib/water-score";

export type MapSpot = {
  slug: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  level: WaterLevel;
  reason: string;
  sessions: number;
};

/**
 * Carte des spots. Marqueurs `CircleMarker` (dessinés en SVG) colorés selon le
 * Water Score : pas d'images de marqueur Leaflet à charger.
 */
export default function SpotMap({ spots }: { spots: MapSpot[] }) {
  return (
    <MapContainer
      bounds={spots.length > 0 ? spots.map((s) => [s.lat, s.lng] as [number, number]) : [[43.3, -4.8], [48.4, -1.1]]}
      boundsOptions={{ padding: [28, 28] }}
      scrollWheelZoom={false}
      className="h-[380px] w-full rounded-2xl md:h-[460px]"
      aria-label="Carte des spots et de leur Water Score"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {spots.map((spot) => {
        const style = LEVEL_STYLES[spot.level];
        return (
          <CircleMarker
            key={spot.slug}
            center={[spot.lat, spot.lng]}
            radius={11}
            pathOptions={{ color: "#030b18", weight: 3, fillColor: style.hex, fillOpacity: 1 }}
          >
            <Popup>
              <strong>{spot.name}</strong> · {spot.city}
              <br />
              <span style={{ color: style.hex, fontWeight: 700 }}>● {style.label}</span>
              <br />
              {spot.reason}
              <br />
              {spot.sessions} session{spot.sessions > 1 ? "s" : ""} sur la période
              <br />
              <Link href={`/spot/${spot.slug}`}>Voir le spot</Link>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
