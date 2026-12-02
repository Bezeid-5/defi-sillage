// Valeurs énumérées (stockées en String en base) et leurs libellés français.

export const PRACTICES = [
  "surf",
  "kitesurf",
  "bodyboard",
  "windsurf",
  "paddle",
  "swim",
  "other",
] as const;
export type Practice = (typeof PRACTICES)[number];

export const PRODUCTS = [
  "sunscreen",
  "perfume",
  "moisturizer",
  "makeup",
  "fuel",
  "cigarette",
  "pesticide",
  "paint",
  "other",
] as const;
export type Product = (typeof PRODUCTS)[number];

export const WATER_QUALITIES = ["clear", "doubtful", "polluted"] as const;
export type WaterQuality = (typeof WATER_QUALITIES)[number];

export const OBSERVATION_TYPES = [
  "waste",
  "foam",
  "odor",
  "turbid",
  "hydrocarbon",
  "sewage",
  "other",
] as const;
export type ObservationType = (typeof OBSERVATION_TYPES)[number];

export const SYMPTOM_STATUSES = ["ok", "ear", "stomach", "skin"] as const;
export type SymptomStatus = (typeof SYMPTOM_STATUSES)[number];

/** Seuil (mm sur 48 h) au-delà duquel une session compte comme « avec pluie » dans les stats. */
export const RAIN_DAY_THRESHOLD_MM = 10;

export const PRACTICE_LABELS: Record<Practice, string> = {
  surf: "Surf",
  kitesurf: "Kitesurf",
  bodyboard: "Bodyboard",
  windsurf: "Planche à voile",
  paddle: "Paddle",
  swim: "Nage",
  other: "Autre",
};

export const PRODUCT_LABELS: Record<Product, string> = {
  sunscreen: "Crème solaire",
  perfume: "Parfum",
  moisturizer: "Crème hydratante",
  makeup: "Maquillage",
  fuel: "Carburant",
  cigarette: "Cigarette",
  pesticide: "Pesticide",
  paint: "Peinture",
  other: "Autre",
};

export const WATER_QUALITY_LABELS: Record<WaterQuality, string> = {
  clear: "Claire",
  doubtful: "Douteuse",
  polluted: "Polluée",
};

export const OBSERVATION_LABELS: Record<ObservationType, string> = {
  waste: "Déchets",
  foam: "Mousse",
  odor: "Odeur",
  turbid: "Eau trouble",
  hydrocarbon: "Hydrocarbures",
  sewage: "Égouts",
  other: "Autre",
};

export const SYMPTOM_LABELS: Record<SymptomStatus, string> = {
  ok: "Tout va bien",
  ear: "Oreille",
  stomach: "Ventre",
  skin: "Peau",
};
