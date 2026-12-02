import { getStats } from "@/lib/data";
import { searchParamsToObject, statsFilterSchema, validationError } from "@/lib/schemas";

/** GET /api/stats?spot=&from=&to=&type= : agrégats pour le tableau de bord Surfrider. */
export async function GET(request: Request) {
  const parsed = statsFilterSchema.safeParse(searchParamsToObject(new URL(request.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  return Response.json(await getStats(parsed.data));
}
