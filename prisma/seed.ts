/**
 * Jeu de données de démonstration de Sillage.
 *
 * - Générateur pseudo-aléatoire déterministe (mulberry32, graine fixe) :
 *   le contenu est identique à chaque exécution, seules les dates sont
 *   calculées à partir du jour d'exécution pour rester « récentes ».
 * - ~180 jours de sessions, 40 pratiquants anonymes, 10 spots réels.
 * - La pluie augmente la probabilité d'eau douteuse ou polluée,
 *   d'observations (égouts, turbidité, mousse) et de symptômes.
 *   Les spots urbains ou proches d'embouchures réagissent plus fort.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Aléatoire déterministe
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20201203);
const chance = (p: number) => rand() < p;
const between = (min: number, max: number) => min + rand() * (max - min);
const intBetween = (min: number, max: number) => Math.floor(between(min, max + 1));

function weighted<T>(items: readonly T[], weights: readonly number[]): T {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function fakeUuid(): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(rand() * 16).toString(16)).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
}

// ---------------------------------------------------------------------------
// Spots réels de la côte atlantique
// ---------------------------------------------------------------------------

type Region = "Pays basque" | "Landes" | "Gironde" | "Vendée" | "Bretagne";

const SPOTS: {
  slug: string;
  name: string;
  city: string;
  region: Region;
  lat: number;
  lng: number;
  /** Sensibilité à la pluie (zone urbaine, embouchure, émissaires). */
  sensitivity: number;
  popularity: number;
}[] = [
  { slug: "cote-des-basques", name: "Côte des Basques", city: "Biarritz", region: "Pays basque", lat: 43.4785, lng: -1.5682, sensitivity: 1.7, popularity: 1.4 },
  { slug: "la-barre", name: "La Barre", city: "Anglet", region: "Pays basque", lat: 43.5275, lng: -1.5245, sensitivity: 1.8, popularity: 1.2 },
  { slug: "parlementia", name: "Parlementia", city: "Guéthary", region: "Pays basque", lat: 43.4262, lng: -1.6125, sensitivity: 1.0, popularity: 0.8 },
  { slug: "la-graviere", name: "La Gravière", city: "Hossegor", region: "Landes", lat: 43.6705, lng: -1.4447, sensitivity: 1.0, popularity: 1.3 },
  { slug: "la-piste", name: "La Piste", city: "Capbreton", region: "Landes", lat: 43.6284, lng: -1.4492, sensitivity: 1.6, popularity: 1.0 },
  { slug: "mimizan-plage", name: "Mimizan Plage", city: "Mimizan", region: "Landes", lat: 44.2133, lng: -1.2985, sensitivity: 1.1, popularity: 0.7 },
  { slug: "lacanau-ocean", name: "Lacanau Océan", city: "Lacanau", region: "Gironde", lat: 45.0012, lng: -1.2026, sensitivity: 0.9, popularity: 1.1 },
  { slug: "tanchet", name: "Tanchet", city: "Les Sables-d'Olonne", region: "Vendée", lat: 46.4855, lng: -1.7725, sensitivity: 1.6, popularity: 0.9 },
  { slug: "la-torche", name: "La Torche", city: "Plomeur", region: "Bretagne", lat: 47.8375, lng: -4.3497, sensitivity: 0.8, popularity: 1.0 },
  { slug: "la-palue", name: "La Palue", city: "Crozon", region: "Bretagne", lat: 48.2063, lng: -4.5540, sensitivity: 0.7, popularity: 0.6 },
];

const REGIONS: Region[] = ["Pays basque", "Landes", "Gironde", "Vendée", "Bretagne"];

/**
 * Scénario des deux derniers jours (veille, jour J) pour que la démo montre
 * les trois couleurs du Water Score : gros orage au Pays basque, averses
 * dans les Landes, temps sec plus au nord.
 */
const RECENT_RAIN: Record<Region, [number, number]> = {
  "Pays basque": [15, 11],
  Landes: [4, 3],
  Gironde: [1, 0],
  Vendée: [0, 0],
  Bretagne: [0, 0],
};

const DAYS = 180;
const SURFERS = 40;
const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Météo : pluie journalière par région, plus fréquente en automne et en hiver
// ---------------------------------------------------------------------------

function rainProbability(month: number): number {
  // month : 0 = janvier
  if ([9, 10, 11, 0, 1].includes(month)) return 0.5;
  if ([2, 3, 4].includes(month)) return 0.33;
  return 0.14;
}

function buildRain(today: Date): Map<Region, number[]> {
  // rain[region][k] = pluie (mm) du jour « today - k »
  const rain = new Map<Region, number[]>();
  for (const region of REGIONS) rain.set(region, new Array(DAYS + 2).fill(0));

  for (let k = DAYS + 1; k >= 0; k--) {
    const date = new Date(today.getTime() - k * DAY_MS);
    const month = date.getMonth();
    const stormDay = chance(rainProbability(month));
    const winter = [10, 11, 0, 1].includes(month);
    for (const region of REGIONS) {
      // Les perturbations touchent souvent toute la façade, avec des variations locales.
      const raining = stormDay ? chance(0.8) : chance(0.06);
      const mm = raining ? -Math.log(1 - rand()) * (winter ? 11 : 7) : 0;
      rain.get(region)![k] = Math.round(mm * 10) / 10;
    }
  }
  for (const region of REGIONS) {
    const [yesterday, todayMm] = RECENT_RAIN[region];
    rain.get(region)![1] = yesterday;
    rain.get(region)![0] = todayMm;
  }
  return rain;
}

// ---------------------------------------------------------------------------
// Génération
// ---------------------------------------------------------------------------

const PRACTICES = ["surf", "bodyboard", "kitesurf", "windsurf", "paddle", "swim", "other"] as const;
const PRACTICE_WEIGHTS = [64, 10, 7, 4, 7, 5, 3];

const NOTES: Record<string, string[]> = {
  waste: ["Plastiques sur la plage", "Filet de pêche échoué", "Mégots au bord de l'eau"],
  foam: ["Mousse brunâtre en bord de plage", "Écume épaisse après le coup de vent"],
  odor: ["Odeur d'égout à marée basse", "Odeur forte près de l'embouchure"],
  turbid: ["Eau marron après la pluie", "Eau très chargée"],
  hydrocarbon: ["Irisations sur l'eau", "Boulettes de fioul sur le sable"],
  sewage: ["Rejet visible au déversoir", "Émissaire pluvial qui coule"],
  other: ["Algues en grande quantité", "Méduses nombreuses"],
};

type SessionRow = {
  id: string;
  spotId: string;
  anonId: string;
  practice: string;
  startedAt: Date;
  endedAt: Date;
  durationMin: number;
  swimmers: number;
  waterUsers: number;
  boatsFishing: number;
  boatsLeisure: number;
  boatsSail: number;
  products: string;
  waterQuality: string;
  rain48hMm: number;
  waveHeightM: number;
  windKmh: number;
  createdAt: Date;
};

async function main() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  await prisma.symptomCheck.deleteMany();
  await prisma.observation.deleteMany();
  await prisma.session.deleteMany();
  await prisma.spot.deleteMany();

  const spots = await Promise.all(
    SPOTS.map(({ slug, name, city, region, lat, lng }) =>
      prisma.spot.create({ data: { slug, name, city, region, lat, lng } }),
    ),
  );
  const spotIdBySlug = new Map(spots.map((s) => [s.slug, s.id]));

  const surfers = Array.from({ length: SURFERS }, () => ({
    anonId: fakeUuid(),
    home: SPOTS[Math.floor(rand() * SPOTS.length)],
    activity: between(0.3, 1.5),
  }));

  const rain = buildRain(today);
  const sessions: SessionRow[] = [];
  const observations: { sessionId: string; type: string; note: string | null; createdAt: Date }[] = [];
  const symptoms: { sessionId: string; dayOffset: number; status: string; createdAt: Date }[] = [];

  for (let k = DAYS - 1; k >= 0; k--) {
    const day = new Date(today.getTime() - k * DAY_MS);
    const month = day.getMonth();
    const summer = [5, 6, 7, 8].includes(month);
    const count = intBetween(4, 11);

    for (let i = 0; i < count; i++) {
      const surfer = weighted(surfers, surfers.map((s) => s.activity));
      const spot = chance(0.75) ? surfer.home : weighted(SPOTS, SPOTS.map((s) => s.popularity));

      const durationMin = intBetween(9, 36) * 5; // 45 min à 3 h
      const startedAt = new Date(day.getTime() + between(7, 18) * 60 * 60 * 1000);
      const endedAt = new Date(startedAt.getTime() + durationMin * 60 * 1000);
      if (endedAt > now) continue; // pas de session dans le futur

      const regionRain = rain.get(spot.region)!;
      const rain48hMm = Math.round((regionRain[k] + regionRain[k + 1]) * 10) / 10;
      // Indice de pollution 0..1 : pluie pondérée par la sensibilité du spot.
      const pollution = Math.min(1, (Math.max(0, rain48hMm - 4) / 25) * spot.sensitivity);

      const r = rand();
      const waterQuality =
        r < 0.015 + 0.45 * pollution ? "polluted" : r < 0.07 + 0.75 * pollution ? "doubtful" : "clear";

      const products: string[] = [];
      if (chance(summer ? 0.6 : 0.15)) products.push("sunscreen");
      if (chance(0.06)) products.push("moisturizer");
      if (chance(0.04)) products.push("perfume");
      if (chance(0.03)) products.push("makeup");
      if (chance(0.05)) products.push("cigarette");
      if (chance(0.02)) products.push("fuel");
      if (chance(0.01)) products.push("paint");
      if (chance(0.01)) products.push("pesticide");

      const id = `seed-${String(sessions.length + 1).padStart(5, "0")}`;
      sessions.push({
        id,
        spotId: spotIdBySlug.get(spot.slug)!,
        anonId: surfer.anonId,
        practice: weighted(PRACTICES, PRACTICE_WEIGHTS),
        startedAt,
        endedAt,
        durationMin,
        swimmers: summer ? intBetween(5, 60) : intBetween(0, 4),
        waterUsers: intBetween(summer ? 10 : 2, summer ? 50 : 25),
        boatsFishing: chance(0.3) ? intBetween(1, 3) : 0,
        boatsLeisure: summer && chance(0.4) ? intBetween(1, 5) : 0,
        boatsSail: chance(summer ? 0.3 : 0.05) ? intBetween(1, 4) : 0,
        products: JSON.stringify(products),
        waterQuality,
        rain48hMm,
        waveHeightM: Math.round(between(summer ? 0.5 : 1, summer ? 1.8 : 3.5) * 10) / 10,
        windKmh: Math.round(between(5, summer ? 25 : 45)),
        createdAt: endedAt,
      });

      // Observations
      const observationOdds: [string, number][] = [
        ["sewage", 0.005 + 0.3 * pollution],
        ["turbid", 0.02 + 0.45 * pollution],
        ["foam", 0.04 + 0.3 * pollution],
        ["odor", 0.01 + 0.2 * pollution],
        ["waste", 0.1 + 0.15 * pollution],
        ["hydrocarbon", 0.006],
        ["other", 0.02],
      ];
      for (const [type, p] of observationOdds) {
        if (!chance(p)) continue;
        const note = chance(0.4) ? NOTES[type][Math.floor(rand() * NOTES[type].length)] : null;
        observations.push({ sessionId: id, type, note, createdAt: endedAt });
      }

      // Suivi santé (J+1 ~70 %, J+2 ~55 %), « ok » majoritaire.
      const symptomProbability = Math.min(
        0.5,
        0.025 + 0.012 * Math.max(0, rain48hMm - 5) * spot.sensitivity + (waterQuality === "polluted" ? 0.06 : 0),
      );
      const pickSymptom = () => weighted(["ear", "stomach", "skin"], [45, 35, 20]);
      let day1Status: string | null = null;
      if (now.getTime() - endedAt.getTime() >= DAY_MS && chance(0.7)) {
        day1Status = chance(symptomProbability) ? pickSymptom() : "ok";
        symptoms.push({ sessionId: id, dayOffset: 1, status: day1Status, createdAt: new Date(endedAt.getTime() + DAY_MS) });
      }
      if (now.getTime() - endedAt.getTime() >= 2 * DAY_MS && chance(day1Status ? 0.75 : 0.25)) {
        const status =
          day1Status && day1Status !== "ok"
            ? chance(0.7)
              ? day1Status
              : "ok"
            : chance(symptomProbability * 0.6)
              ? pickSymptom()
              : "ok";
        symptoms.push({ sessionId: id, dayOffset: 2, status, createdAt: new Date(endedAt.getTime() + 2 * DAY_MS) });
      }
    }
  }

  await prisma.session.createMany({ data: sessions });
  await prisma.observation.createMany({ data: observations });
  await prisma.symptomCheck.createMany({ data: symptoms });

  // Contrôle rapide de la corrélation pluie / symptômes.
  const rainBySession = new Map(sessions.map((s) => [s.id, s.rain48hMm]));
  const tally = { withRain: [0, 0], withoutRain: [0, 0] };
  for (const s of symptoms) {
    const bucket = rainBySession.get(s.sessionId)! >= 10 ? tally.withRain : tally.withoutRain;
    bucket[0]++;
    if (s.status !== "ok") bucket[1]++;
  }
  const pct = ([n, k]: number[]) => (n ? ((k / n) * 100).toFixed(1) : "0");

  console.log(`Spots       : ${spots.length}`);
  console.log(`Sessions    : ${sessions.length}`);
  console.log(`Observations: ${observations.length}`);
  console.log(`Suivis santé: ${symptoms.length}`);
  console.log(`Symptômes avec pluie (≥ 10 mm / 48 h) : ${pct(tally.withRain)} % sur ${tally.withRain[0]} réponses`);
  console.log(`Symptômes sans pluie                  : ${pct(tally.withoutRain)} % sur ${tally.withoutRain[0]} réponses`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
