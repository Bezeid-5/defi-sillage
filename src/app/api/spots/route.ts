import { getSpotsWithScores } from "@/lib/data";

/** GET /api/spots : liste des spots avec leur Water Score. */
export async function GET() {
  const spots = await getSpotsWithScores();
  return Response.json({ spots });
}
