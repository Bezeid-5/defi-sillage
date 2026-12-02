import { getSessionsForAnon, getSpotWithScore } from "@/lib/data";
import { prisma } from "@/lib/db";
import { demoRain48h, isDemoMode } from "@/lib/demo";
import { anonIdQuerySchema, searchParamsToObject, sessionInputSchema, validationError } from "@/lib/schemas";
import { getSessionConditions } from "@/lib/weather";

/** Tolérance d'horloge entre le téléphone et le serveur. */
const CLOCK_SKEW_MS = 5 * 60 * 1000;

/** GET /api/sessions?anonId=… : sessions d'un pratiquant anonyme. */
export async function GET(request: Request) {
  const parsed = anonIdQuerySchema.safeParse(searchParamsToObject(new URL(request.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  const sessions = await getSessionsForAnon(parsed.data.anonId);
  return Response.json({ sessions });
}

/** POST /api/sessions : enregistre une session et ses observations. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Le corps de la requête doit être du JSON." }, { status: 400 });
  }
  const parsed = sessionInputSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  const now = Date.now();
  if (input.endedAt.getTime() > now + CLOCK_SKEW_MS) {
    return Response.json({ error: "La session ne peut pas se terminer dans le futur." }, { status: 400 });
  }

  const spot = await prisma.spot.findUnique({ where: { slug: input.spotSlug } });
  if (!spot) return Response.json({ error: "Spot introuvable." }, { status: 404 });

  // Contexte météo : valeurs fournies par l'utilisateur, sinon Open-Meteo.
  let { rain48hMm, waveHeightM, windKmh } = input;
  let liveRain: number | null = null;
  if (rain48hMm === undefined || waveHeightM === undefined || windKmh === undefined) {
    const conditions = await getSessionConditions(spot.lat, spot.lng, now);
    // Mode démo : la pluie enregistrée suit le scénario, comme le Water Score.
    if (isDemoMode()) conditions.rain48hMm = demoRain48h(spot.region);
    liveRain = conditions.rain48hMm;
    rain48hMm ??= conditions.rain48hMm ?? undefined;
    waveHeightM ??= conditions.waveHeightM ?? undefined;
    windKmh ??= conditions.windKmh ?? undefined;
  }

  const session = await prisma.session.create({
    data: {
      spotId: spot.id,
      anonId: input.anonId,
      practice: input.practice,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationMin: Math.max(1, Math.round((input.endedAt.getTime() - input.startedAt.getTime()) / 60000)),
      swimmers: input.swimmers,
      waterUsers: input.waterUsers,
      boatsFishing: input.boatsFishing,
      boatsLeisure: input.boatsLeisure,
      boatsSail: input.boatsSail,
      products: JSON.stringify([...new Set(input.products)]),
      waterQuality: input.waterQuality,
      rain48hMm: rain48hMm ?? null,
      waveHeightM: waveHeightM ?? null,
      windKmh: windKmh ?? null,
      observations: { create: input.observations },
    },
    include: { observations: true },
  });

  const updatedSpot = await getSpotWithScore(spot.slug, liveRain ?? undefined);
  return Response.json({ session, spot: updatedSpot }, { status: 201 });
}

/** DELETE /api/sessions?anonId=… : efface toutes les données d'un pratiquant. */
export async function DELETE(request: Request) {
  const parsed = anonIdQuerySchema.safeParse(searchParamsToObject(new URL(request.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  // Les observations et suivis santé sont supprimés en cascade.
  const { count } = await prisma.session.deleteMany({ where: { anonId: parsed.data.anonId } });
  return Response.json({ deleted: count });
}
