/**
 * Accès à Open-Meteo (API gratuite, sans clé), uniquement côté serveur.
 *
 * - API météo  : précipitations horaires (2 jours passés) et vent.
 * - API marine : hauteur, période et direction de la houle, niveau de la mer
 *   (`sea_level_height_msl`) utilisé pour estimer la marée.
 *
 * Les réponses sont mises en cache 15 minutes. En cas de panne ou de délai
 * dépassé, les fonctions renvoient `null` : l'application ne plante jamais.
 */
import { cacheLife } from "next/cache";

// URL configurables (.env) : utile pour un miroir ou pour tester le mode dégradé.
const WEATHER_URL = process.env.OPEN_METEO_WEATHER_URL || "https://api.open-meteo.com/v1/forecast";
const MARINE_URL = process.env.OPEN_METEO_MARINE_URL || "https://marine-api.open-meteo.com/v1/marine";
const HOUR_MS = 60 * 60 * 1000;

type Hourly = { time: number[] } & Record<string, (number | null)[]>;
type OpenMeteoResponse = { hourly: Hourly };

async function fetchOpenMeteo(url: string): Promise<OpenMeteoResponse | OpenMeteoResponse[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error(`Open-Meteo a répondu ${response.status}`);
  return response.json();
}

async function safeFetch(url: string): Promise<OpenMeteoResponse[] | null> {
  try {
    const data = await fetchOpenMeteo(url);
    return Array.isArray(data) ? data : [data];
  } catch {
    return null;
  }
}

const coord = (n: number) => n.toFixed(4);

function buildUrl(base: string, points: { lat: number; lng: number }[], params: Record<string, string>) {
  const search = new URLSearchParams({
    latitude: points.map((p) => coord(p.lat)).join(","),
    longitude: points.map((p) => coord(p.lng)).join(","),
    timeformat: "unixtime",
    timezone: "GMT",
    ...params,
  });
  return `${base}?${search}`;
}

/** Cumul des précipitations horaires sur les 48 h précédant `now`. */
function sumRain48h(hourly: Hourly, now: number): number | null {
  const precipitation = hourly.precipitation;
  if (!precipitation) return null;
  let total = 0;
  let known = 0;
  hourly.time.forEach((t, i) => {
    const ms = t * 1000;
    const value = precipitation[i];
    if (ms <= now && ms > now - 48 * HOUR_MS && value !== null) {
      total += value;
      known++;
    }
  });
  return known > 0 ? Math.round(total * 10) / 10 : null;
}

/** Pluie sur 48 h pour plusieurs points, en un seul appel. */
export async function getRain48h(points: { lat: number; lng: number }[], now: number) {
  if (points.length === 0) return [];
  const data = await safeFetch(
    buildUrl(WEATHER_URL, points, { hourly: "precipitation", past_days: "2", forecast_days: "1" }),
  );
  return points.map((_, i) => (data?.[i] ? sumRain48h(data[i].hourly, now) : null));
}

export type ForecastHour = {
  time: number;
  waveHeightM: number | null;
  wavePeriodS: number | null;
  waveDirection: number | null;
  windKmh: number | null;
  gustKmh: number | null;
  windDirection: number | null;
  precipitationMm: number | null;
};

export type TideEvent = { kind: "high" | "low"; time: number };

export type SpotForecast = {
  rain48hMm: number | null;
  hours: ForecastHour[];
  tide: { rising: boolean; events: TideEvent[] } | null;
  weatherAvailable: boolean;
  marineAvailable: boolean;
};

function valueAt(hourly: Hourly | undefined, key: string, time: number): number | null {
  if (!hourly?.[key]) return null;
  const index = hourly.time.indexOf(time);
  return index === -1 ? null : (hourly[key][index] ?? null);
}

/** Repère les pleines et basses mers dans la série horaire du niveau de la mer. */
function findTide(hourly: Hourly | undefined, now: number): SpotForecast["tide"] {
  const level = hourly?.sea_level_height_msl;
  if (!hourly || !level) return null;
  const points = hourly.time
    .map((t, i) => ({ time: t * 1000, value: level[i] }))
    .filter((p): p is { time: number; value: number } => p.value !== null);
  const currentIndex = points.findIndex((p) => p.time >= now - HOUR_MS / 2);
  if (currentIndex < 0 || currentIndex + 1 >= points.length) return null;

  const events: TideEvent[] = [];
  for (let i = Math.max(1, currentIndex); i < points.length - 1 && events.length < 3; i++) {
    const [prev, cur, next] = [points[i - 1].value, points[i].value, points[i + 1].value];
    if (points[i].time <= now) continue;
    if (cur > prev && cur >= next) events.push({ kind: "high", time: points[i].time });
    if (cur < prev && cur <= next) events.push({ kind: "low", time: points[i].time });
  }
  const rising = points[currentIndex + 1].value > points[currentIndex].value;
  return { rising, events };
}

/** Prévisions des prochaines heures et pluie des 48 dernières heures pour un spot. */
export async function getSpotForecast(lat: number, lng: number, now: number, hoursAhead = 12): Promise<SpotForecast> {
  const [weather, marine] = await Promise.all([
    safeFetch(
      buildUrl(WEATHER_URL, [{ lat, lng }], {
        hourly: "precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m",
        past_days: "2",
        forecast_days: "2",
      }),
    ),
    safeFetch(
      buildUrl(MARINE_URL, [{ lat, lng }], {
        hourly: "wave_height,wave_period,wave_direction,sea_level_height_msl",
        forecast_days: "3",
      }),
    ),
  ]);
  const w = weather?.[0]?.hourly;
  const m = marine?.[0]?.hourly;

  const startHour = Math.floor(now / HOUR_MS) * HOUR_MS;
  const hours: ForecastHour[] = [];
  for (let i = 0; i < hoursAhead; i++) {
    const time = (startHour + i * HOUR_MS) / 1000;
    hours.push({
      time: time * 1000,
      waveHeightM: valueAt(m, "wave_height", time),
      wavePeriodS: valueAt(m, "wave_period", time),
      waveDirection: valueAt(m, "wave_direction", time),
      windKmh: valueAt(w, "wind_speed_10m", time),
      gustKmh: valueAt(w, "wind_gusts_10m", time),
      windDirection: valueAt(w, "wind_direction_10m", time),
      precipitationMm: valueAt(w, "precipitation", time),
    });
  }

  return {
    rain48hMm: w ? sumRain48h(w, now) : null,
    hours,
    tide: findTide(m, now),
    weatherAvailable: Boolean(w),
    marineAvailable: Boolean(m),
  };
}

/** Conditions au moment d'une session, enregistrées avec elle. */
export async function getSessionConditions(lat: number, lng: number, now: number) {
  const forecast = await getSpotForecast(lat, lng, now, 1);
  const hour = forecast.hours[0];
  return {
    rain48hMm: forecast.rain48hMm,
    waveHeightM: hour?.waveHeightM ?? null,
    windKmh: hour?.windKmh ?? null,
  };
}
