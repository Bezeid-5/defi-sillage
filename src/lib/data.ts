/**
 * Accès aux données partagé par les pages (composants serveur) et les routes API.
 *
 * Avec Cache Components, ces lectures sont dynamiques : chaque fonction
 * appelle `connection()` avant de lire l'heure courante ou la base, et les
 * composants qui les utilisent sont placés sous un <Suspense>.
 */
import type { Prisma } from "@prisma/client";
import { connection } from "next/server";
import {
  OBSERVATION_LABELS,
  OBSERVATION_TYPES,
  PRACTICE_LABELS,
  PRODUCT_LABELS,
  RAIN_DAY_THRESHOLD_MM,
  SYMPTOM_LABELS,
  WATER_QUALITY_LABELS,
  type ObservationType,
  type Practice,
  type Product,
  type SymptomStatus,
  type WaterQuality,
} from "./constants";
import { prisma } from "./db";
import { demoRain48h, isDemoMode } from "./demo";
import { isoParts } from "./format";
import type { StatsFilter } from "./schemas";
import { computeWaterScore, WINDOW_MS, type WaterScore } from "./water-score";
import { getRain48h, getSpotForecast } from "./weather";

// ---------------------------------------------------------------------------
// Spots et Water Score
// ---------------------------------------------------------------------------

const recentSessionSelect = (since: Date) =>
  ({
    where: { endedAt: { gte: since } },
    select: { waterQuality: true, rain48hMm: true, endedAt: true, observations: { select: { type: true } } },
  }) satisfies Prisma.Spot$sessionsArgs;

export type SpotWithScore = {
  id: string;
  slug: string;
  name: string;
  city: string;
  region: string;
  lat: number;
  lng: number;
  recentSessions: number;
  rain48hMm: number | null;
  /** Origine de la pluie retenue : mesure Open-Meteo, scénario du mode démo ou déclarations des sessions. */
  rainSource: "live" | "demo" | "reports" | null;
  score: WaterScore;
};

function withScore(
  spot: Prisma.SpotGetPayload<{ include: { sessions: ReturnType<typeof recentSessionSelect> } }>,
  liveRain: number | null,
  now: number,
  demo = false,
): SpotWithScore {
  const { sessions } = spot;
  const reportedRain =
    [...sessions].sort((a, b) => b.endedAt.getTime() - a.endedAt.getTime()).find((s) => s.rain48hMm !== null)
      ?.rain48hMm ?? null;
  const rain48hMm = liveRain ?? reportedRain;
  return {
    id: spot.id,
    slug: spot.slug,
    name: spot.name,
    city: spot.city,
    region: spot.region,
    lat: spot.lat,
    lng: spot.lng,
    recentSessions: sessions.length,
    rain48hMm,
    rainSource: liveRain !== null ? (demo ? "demo" : "live") : reportedRain !== null ? "reports" : null,
    score: computeWaterScore(sessions, liveRain, now),
  };
}

/**
 * Pluie sur 48 h retenue pour chaque spot : scénario figé en mode démo,
 * sinon mesure Open-Meteo (null si l'API est indisponible).
 */
async function measuredRain(spots: { lat: number; lng: number; region: string }[], now: number) {
  if (isDemoMode()) return spots.map((s) => demoRain48h(s.region));
  return getRain48h(spots, now);
}

/** Tous les spots, du sud au nord, avec leur Water Score. */
export async function getSpotsWithScores(): Promise<SpotWithScore[]> {
  await connection();
  const now = Date.now();
  const spots = await prisma.spot.findMany({
    orderBy: { lat: "asc" },
    include: { sessions: recentSessionSelect(new Date(now - WINDOW_MS)) },
  });
  const liveRain = await measuredRain(spots, now);
  const demo = isDemoMode();
  return spots.map((spot, i) => withScore(spot, liveRain[i], now, demo));
}

/**
 * Un spot avec son Water Score.
 * @param liveRain pluie mesurée si l'appelant l'a déjà (évite un second appel).
 */
export async function getSpotWithScore(slug: string, liveRain?: number | null): Promise<SpotWithScore | null> {
  await connection();
  const now = Date.now();
  const spot = await prisma.spot.findUnique({
    where: { slug },
    include: { sessions: recentSessionSelect(new Date(now - WINDOW_MS)) },
  });
  if (!spot) return null;
  const rain = liveRain !== undefined ? liveRain : (await measuredRain([spot], now))[0];
  return withScore(spot, rain, now, isDemoMode());
}

async function getSpotBySlug(slug: string) {
  await connection();
  return prisma.spot.findUnique({ where: { slug } });
}

/** Liste courte des spots (sélecteur de la page session). */
export async function getSpotOptions() {
  await connection();
  return prisma.spot.findMany({ orderBy: { lat: "asc" }, select: { slug: true, name: true, city: true } });
}

/** Données de la page spot : prévisions Open-Meteo et Water Score (avec la pluie mesurée). */
export async function getSpotDetails(slug: string) {
  const spot = await getSpotBySlug(slug);
  if (!spot) return null;
  const forecast = await getSpotForecast(spot.lat, spot.lng, Date.now());
  // Mode démo : pluie du scénario. Sinon mesure Open-Meteo (null si indisponible :
  // le score retombe alors sur la pluie déclarée avec les sessions).
  const rain = isDemoMode() ? demoRain48h(spot.region) : forecast.rain48hMm;
  const scored = await getSpotWithScore(slug, rain);
  return scored ? { spot: scored, forecast } : null;
}

/** Compteur d'impact de l'accueil. */
export async function getImpact() {
  await connection();
  const [aggregate, spots] = await Promise.all([
    prisma.session.aggregate({ _sum: { durationMin: true }, _count: true }),
    prisma.spot.count(),
  ]);
  return {
    sessions: aggregate._count,
    exposureHours: Math.round((aggregate._sum.durationMin ?? 0) / 60),
    spots,
  };
}

// ---------------------------------------------------------------------------
// Statistiques du tableau de bord Surfrider
// ---------------------------------------------------------------------------

function sessionWhere(filter: StatsFilter): Prisma.SessionWhereInput {
  const where: Prisma.SessionWhereInput = {};
  if (filter.spot) where.spot = { slug: filter.spot };
  if (filter.from || filter.to) {
    where.startedAt = {};
    if (filter.from) where.startedAt.gte = new Date(`${filter.from}T00:00:00`);
    if (filter.to) where.startedAt.lte = new Date(`${filter.to}T23:59:59.999`);
  }
  if (filter.type) where.observations = { some: { type: filter.type } };
  return where;
}

const statsInclude = {
  spot: { select: { slug: true, name: true, city: true, region: true } },
  observations: { select: { type: true, note: true } },
  symptoms: { select: { dayOffset: true, status: true } },
} satisfies Prisma.SessionInclude;

type StatsSession = Prisma.SessionGetPayload<{ include: typeof statsInclude }>;

export type RainBucket = { checks: number; symptomatic: number; rate: number | null };
export type RainVsSymptoms = { withRain: RainBucket; withoutRain: RainBucket };

function emptyRainVsSymptoms(): RainVsSymptoms {
  return {
    withRain: { checks: 0, symptomatic: 0, rate: null },
    withoutRain: { checks: 0, symptomatic: 0, rate: null },
  };
}

/** Ajoute les suivis santé d'une session au bon groupe (avec / sans pluie). */
function addSymptoms(target: RainVsSymptoms, session: StatsSession) {
  if (session.rain48hMm === null) return; // pluie inconnue : on ne classe pas
  const bucket = session.rain48hMm >= RAIN_DAY_THRESHOLD_MM ? target.withRain : target.withoutRain;
  for (const check of session.symptoms) {
    bucket.checks++;
    if (check.status !== "ok") bucket.symptomatic++;
  }
}

function finalizeRates(value: RainVsSymptoms) {
  for (const bucket of [value.withRain, value.withoutRain]) {
    bucket.rate = bucket.checks > 0 ? Math.round((bucket.symptomatic / bucket.checks) * 10000) / 10000 : null;
  }
  return value;
}

export type Stats = Awaited<ReturnType<typeof getStats>>;

export async function getStats(filter: StatsFilter) {
  await connection();
  const sessions = await prisma.session.findMany({
    where: sessionWhere(filter),
    include: statsInclude,
    orderBy: { startedAt: "asc" },
  });

  const waterQuality: Record<WaterQuality, number> = { clear: 0, doubtful: 0, polluted: 0 };
  const observations = Object.fromEntries(OBSERVATION_TYPES.map((t) => [t, 0])) as Record<ObservationType, number>;
  const symptomsByType: Record<SymptomStatus, number> = { ok: 0, ear: 0, stomach: 0, skin: 0 };
  const rainVsSymptoms = emptyRainVsSymptoms();
  const bySpot = new Map<string, { slug: string; name: string; city: string; sessions: number; rainVsSymptoms: RainVsSymptoms }>();
  const monthly = new Map<string, { month: string; sessions: number; hours: number }>();
  let minutes = 0;

  for (const session of sessions) {
    minutes += session.durationMin;
    if (session.waterQuality in waterQuality) waterQuality[session.waterQuality as WaterQuality]++;
    for (const o of session.observations) {
      if (o.type in observations) observations[o.type as ObservationType]++;
    }
    for (const s of session.symptoms) {
      if (s.status in symptomsByType) symptomsByType[s.status as SymptomStatus]++;
    }
    addSymptoms(rainVsSymptoms, session);

    let spot = bySpot.get(session.spot.slug);
    if (!spot) {
      spot = { ...session.spot, sessions: 0, rainVsSymptoms: emptyRainVsSymptoms() };
      bySpot.set(session.spot.slug, spot);
    }
    spot.sessions++;
    addSymptoms(spot.rainVsSymptoms, session);

    const month = isoParts(session.startedAt).date.slice(0, 7);
    const entry = monthly.get(month) ?? { month, sessions: 0, hours: 0 };
    entry.sessions++;
    entry.hours += session.durationMin / 60;
    monthly.set(month, entry);
  }

  const total = sessions.length;
  return {
    filter,
    totals: {
      sessions: total,
      exposureHours: Math.round(minutes / 60),
      spots: bySpot.size,
      degradedShare: total > 0 ? (waterQuality.doubtful + waterQuality.polluted) / total : null,
    },
    waterQuality,
    observations,
    symptomsByType,
    rainVsSymptoms: finalizeRates(rainVsSymptoms),
    bySpot: [...bySpot.values()]
      .map((s) => ({ ...s, rainVsSymptoms: finalizeRates(s.rainVsSymptoms) }))
      .sort((a, b) => b.sessions - a.sessions),
    monthly: [...monthly.values()].map((m) => ({ ...m, hours: Math.round(m.hours) })),
    rainThresholdMm: RAIN_DAY_THRESHOLD_MM,
  };
}

// ---------------------------------------------------------------------------
// Export CSV (aucun identifiant de pratiquant)
// ---------------------------------------------------------------------------

const CSV_COLUMNS = [
  "spot",
  "ville",
  "region",
  "date",
  "heure_debut",
  "duree_min",
  "pratique",
  "baigneurs",
  "pratiquants_nautiques",
  "bateaux_peche",
  "bateaux_loisir",
  "bateaux_voile",
  "produits",
  "perception_eau",
  "pluie_48h_mm",
  "houle_m",
  "vent_kmh",
  "observations",
  "notes",
  "symptomes_j1",
  "symptomes_j2",
];

function csvCell(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function parseProducts(json: string): string[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

const decimal = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));

export async function buildCsv(filter: StatsFilter): Promise<string> {
  await connection();
  const sessions = await prisma.session.findMany({
    where: sessionWhere(filter),
    include: statsInclude,
    orderBy: { startedAt: "asc" },
  });

  const rows = sessions.map((s) => {
    const { date, time } = isoParts(s.startedAt);
    const symptom = (day: number) => {
      const status = s.symptoms.find((c) => c.dayOffset === day)?.status as SymptomStatus | undefined;
      return status ? SYMPTOM_LABELS[status] : "";
    };
    return [
      s.spot.name,
      s.spot.city,
      s.spot.region,
      date,
      time,
      s.durationMin,
      PRACTICE_LABELS[s.practice as Practice] ?? s.practice,
      s.swimmers,
      s.waterUsers,
      s.boatsFishing,
      s.boatsLeisure,
      s.boatsSail,
      parseProducts(s.products)
        .map((p) => PRODUCT_LABELS[p as Product] ?? p)
        .join(", "),
      WATER_QUALITY_LABELS[s.waterQuality as WaterQuality] ?? s.waterQuality,
      decimal(s.rain48hMm),
      decimal(s.waveHeightM),
      decimal(s.windKmh),
      s.observations.map((o) => OBSERVATION_LABELS[o.type as ObservationType] ?? o.type).join(", "),
      s.observations
        .map((o) => o.note)
        .filter(Boolean)
        .join(" / "),
      symptom(1),
      symptom(2),
    ]
      .map(csvCell)
      .join(";");
  });

  // BOM UTF-8 pour qu'Excel lise correctement les accents ; « ; » comme séparateur (Excel FR).
  return "﻿" + [CSV_COLUMNS.join(";"), ...rows].join("\r\n") + "\r\n";
}

// ---------------------------------------------------------------------------
// Sessions d'un pratiquant (profil et suivi santé)
// ---------------------------------------------------------------------------

export async function getSessionsForAnon(anonId: string) {
  await connection();
  const sessions = await prisma.session.findMany({
    where: { anonId },
    orderBy: { startedAt: "desc" },
    include: {
      spot: { select: { slug: true, name: true, city: true } },
      observations: { select: { type: true, note: true, photoUrl: true } },
      symptoms: { select: { dayOffset: true, status: true, createdAt: true } },
    },
  });
  return sessions.map(({ products, ...s }) => ({ ...s, products: parseProducts(products) }));
}
