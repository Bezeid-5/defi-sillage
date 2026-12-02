import { buildCsv } from "@/lib/data";
import { searchParamsToObject, statsFilterSchema, validationError } from "@/lib/schemas";

/** GET /api/export.csv : une ligne par session, sans identifiant de pratiquant. */
export async function GET(request: Request) {
  const parsed = statsFilterSchema.safeParse(searchParamsToObject(new URL(request.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  const csv = await buildCsv(parsed.data);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="sillage-sessions.csv"',
      "Cache-Control": "no-store",
    },
  });
}
