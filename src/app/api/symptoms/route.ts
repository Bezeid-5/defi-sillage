import { prisma } from "@/lib/db";
import { symptomInputSchema, validationError } from "@/lib/schemas";

const DAY_MS = 24 * 60 * 60 * 1000;

/** POST /api/symptoms : enregistre ou met à jour le suivi santé J+1 / J+2 d'une session. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Le corps de la requête doit être du JSON." }, { status: 400 });
  }
  const parsed = symptomInputSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const { sessionId, anonId, dayOffset, status } = parsed.data;

  const session = await prisma.session.findUnique({ where: { id: sessionId }, select: { anonId: true, endedAt: true } });
  // Même réponse si la session n'existe pas ou appartient à un autre identifiant.
  if (!session || session.anonId !== anonId) {
    return Response.json({ error: "Session introuvable." }, { status: 404 });
  }
  if (Date.now() - session.endedAt.getTime() < dayOffset * DAY_MS) {
    return Response.json(
      { error: `Le suivi J+${dayOffset} sera disponible ${dayOffset * 24} h après la fin de la session.` },
      { status: 409 },
    );
  }

  const check = await prisma.symptomCheck.upsert({
    where: { sessionId_dayOffset: { sessionId, dayOffset } },
    create: { sessionId, dayOffset, status },
    update: { status },
  });
  return Response.json({ check }, { status: 201 });
}
