/**
 * Water Score : indicateur simple de l'état de l'eau d'un spot.
 *
 * Calculé à partir des sessions des 48 dernières heures et de la pluie
 * cumulée sur 48 h (mesure Open-Meteo si disponible, sinon la valeur la plus
 * récente enregistrée avec une session).
 *
 * Règles, de la plus grave à la moins grave :
 * - ROUGE   : pluie sur 48 h ≥ 20 mm,
 *             ou au moins 2 signalements « eau polluée »,
 *             ou au moins 1 observation « égouts » ou « hydrocarbures ».
 * - ORANGE  : pluie sur 48 h ≥ 5 mm,
 *             ou au moins 1 signalement « eau douteuse » ou « eau polluée »,
 *             ou au moins 1 observation d'un autre type de pollution.
 * - VERT    : aucune des conditions ci-dessus, avec des données disponibles
 *             (au moins une session récente ou une pluie connue).
 * - INCONNU : aucune session récente et pluie inconnue.
 */
import { OBSERVATION_LABELS, type ObservationType } from "./constants";

export type WaterLevel = "green" | "orange" | "red" | "unknown";

export type WaterScore = {
  level: WaterLevel;
  /** Phrases courtes affichables, la plus importante en premier. */
  reasons: string[];
};

export type ScoreSession = {
  waterQuality: string;
  rain48hMm: number | null;
  endedAt: Date;
  observations: { type: string }[];
};

export const WINDOW_MS = 48 * 60 * 60 * 1000;
export const RAIN_RED_MM = 20;
export const RAIN_ORANGE_MM = 5;

const SEVERE_OBSERVATIONS: ObservationType[] = ["sewage", "hydrocarbon"];

function plural(n: number, singular: string, pluralForm: string) {
  return `${n} ${n > 1 ? pluralForm : singular}`;
}

function formatMm(mm: number) {
  return `${Math.round(mm)} mm de pluie en 48 h`;
}

/**
 * @param sessions sessions du spot (seules celles terminées dans les 48 h avant `now` sont prises en compte)
 * @param liveRain48hMm pluie mesurée sur 48 h, prioritaire sur les valeurs des sessions
 */
export function computeWaterScore(
  sessions: ScoreSession[],
  liveRain48hMm: number | null | undefined,
  now: number,
): WaterScore {
  const recent = sessions
    .filter((s) => now - s.endedAt.getTime() <= WINDOW_MS && s.endedAt.getTime() <= now)
    .sort((a, b) => b.endedAt.getTime() - a.endedAt.getTime());

  const rain = liveRain48hMm ?? recent.find((s) => s.rain48hMm !== null)?.rain48hMm ?? null;

  if (recent.length === 0 && rain === null) {
    return { level: "unknown", reasons: ["Pas de données sur les dernières 48 h"] };
  }

  const polluted = recent.filter((s) => s.waterQuality === "polluted").length;
  const doubtful = recent.filter((s) => s.waterQuality === "doubtful").length;

  const observationCounts = new Map<string, number>();
  for (const s of recent) {
    for (const o of s.observations) {
      observationCounts.set(o.type, (observationCounts.get(o.type) ?? 0) + 1);
    }
  }
  const severe = [...observationCounts].filter(([type]) =>
    SEVERE_OBSERVATIONS.includes(type as ObservationType),
  );
  const other = [...observationCounts].filter(
    ([type]) => !SEVERE_OBSERVATIONS.includes(type as ObservationType),
  );
  const describe = ([type, n]: [string, number]) =>
    `${OBSERVATION_LABELS[type as ObservationType] ?? type} : ${plural(n, "signalement", "signalements")}`;

  const red: string[] = [];
  const orange: string[] = [];

  if (rain !== null && rain >= RAIN_RED_MM) red.push(formatMm(rain));
  else if (rain !== null && rain >= RAIN_ORANGE_MM) orange.push(formatMm(rain));

  if (polluted >= 2) red.push(plural(polluted, "signalement d'eau polluée", "signalements d'eau polluée"));
  else if (polluted === 1) orange.push("1 signalement d'eau polluée");

  if (doubtful > 0) orange.push(plural(doubtful, "signalement d'eau douteuse", "signalements d'eau douteuse"));

  red.push(...severe.map(describe));
  orange.push(...other.map(describe));

  if (red.length > 0) return { level: "red", reasons: [...red, ...orange] };
  if (orange.length > 0) return { level: "orange", reasons: orange };

  const reasons: string[] = [];
  if (recent.length > 0) {
    reasons.push(`${plural(recent.length, "session", "sessions")} sans pollution signalée en 48 h`);
  }
  reasons.push(rain === null ? "Pluie des 48 h inconnue" : rain < 1 ? "Pas de pluie en 48 h" : formatMm(rain));
  return { level: "green", reasons };
}
