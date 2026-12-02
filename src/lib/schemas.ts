import { z } from "zod";
import {
  OBSERVATION_TYPES,
  PRACTICES,
  PRODUCTS,
  SYMPTOM_STATUSES,
  WATER_QUALITIES,
} from "./constants";

// Messages d'erreur zod en français.
z.config(z.locales.fr());

const isoDate = z.iso
  .datetime({ offset: true, error: "Date et heure attendues au format ISO 8601." })
  .transform((value) => new Date(value));

const count = z.number().int().min(0).max(999).default(0);

export const observationInputSchema = z.object({
  type: z.enum(OBSERVATION_TYPES),
  note: z.string().trim().max(280).optional(),
  photoUrl: z.string().trim().max(300).optional(),
});

export const sessionInputSchema = z
  .object({
    anonId: z.uuid(),
    spotSlug: z.string().min(1).max(80),
    practice: z.enum(PRACTICES).default("surf"),
    startedAt: isoDate,
    endedAt: isoDate,
    swimmers: count,
    waterUsers: count,
    boatsFishing: count,
    boatsLeisure: count,
    boatsSail: count,
    products: z.array(z.enum(PRODUCTS)).max(PRODUCTS.length).default([]),
    waterQuality: z.enum(WATER_QUALITIES).default("clear"),
    observations: z.array(observationInputSchema).max(OBSERVATION_TYPES.length).default([]),
    rain48hMm: z.number().min(0).max(1000).optional(),
    waveHeightM: z.number().min(0).max(30).optional(),
    windKmh: z.number().min(0).max(300).optional(),
  })
  .refine((s) => s.endedAt > s.startedAt, {
    message: "La fin de session doit être postérieure au début.",
    path: ["endedAt"],
  })
  .refine((s) => s.endedAt.getTime() - s.startedAt.getTime() <= 12 * 60 * 60 * 1000, {
    message: "Une session ne peut pas dépasser 12 heures.",
    path: ["endedAt"],
  });
export type SessionInput = z.infer<typeof sessionInputSchema>;

export const anonIdQuerySchema = z.object({ anonId: z.uuid() });

export const symptomInputSchema = z.object({
  sessionId: z.string().min(1).max(40),
  anonId: z.uuid(),
  dayOffset: z.union([z.literal(1), z.literal(2)]),
  status: z.enum(SYMPTOM_STATUSES),
});

/** Filtres du tableau de bord et de l'export CSV (paramètres d'URL). */
export const statsFilterSchema = z.object({
  spot: z.string().min(1).max(80).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  type: z.enum(OBSERVATION_TYPES).optional(),
});
export type StatsFilter = z.infer<typeof statsFilterSchema>;

/** Convertit une erreur zod en réponse lisible. */
export function validationError(error: z.ZodError) {
  return Response.json(
    { error: "Données invalides.", details: z.flattenError(error).fieldErrors },
    { status: 400 },
  );
}

/** Lit les paramètres d'URL non vides sous forme d'objet. */
export function searchParamsToObject(params: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of params) if (value !== "") result[key] = value;
  return result;
}
