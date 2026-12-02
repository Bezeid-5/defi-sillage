/**
 * Mode démo : scénario de pluie figé pour une présentation fiable.
 *
 * Activé par `SILLAGE_DEMO_MODE=1` dans `.env` (lu côté serveur, au moment de
 * la requête). La pluie mesurée par Open-Meteo est alors remplacée par le
 * scénario ci-dessous, partagé avec `prisma/seed.ts` : gros orage au Pays
 * basque (Water Score rouge + alerte « Après la pluie »), averses dans les
 * Landes (orange), temps sec plus au nord (vert). Houle, vent et marée restent
 * réels.
 *
 * Ce fichier n'importe rien de Next.js : le script de seed peut l'utiliser.
 */

export const DEMO_REGIONS = ["Pays basque", "Landes", "Gironde", "Vendée", "Bretagne"] as const;
export type DemoRegion = (typeof DEMO_REGIONS)[number];

/** Pluie (mm) de la veille et du jour J, par région. */
export const DEMO_RECENT_RAIN: Record<DemoRegion, [yesterday: number, today: number]> = {
  "Pays basque": [15, 11],
  Landes: [4, 3],
  Gironde: [1, 0],
  Vendée: [0, 0],
  Bretagne: [0, 0],
};

export function isDemoMode(): boolean {
  const value = process.env.SILLAGE_DEMO_MODE?.trim().toLowerCase();
  return value === "1" || value === "true" || value === "oui";
}

/** Pluie cumulée sur 48 h du scénario pour une région (null si région inconnue). */
export function demoRain48h(region: string): number | null {
  const rain = DEMO_RECENT_RAIN[region as DemoRegion];
  return rain ? rain[0] + rain[1] : null;
}
