import { ImageResponse } from "next/og";
import { z } from "zod";
import { searchParamsToObject, validationError } from "@/lib/schemas";

/**
 * GET /api/wrapped.png?year=&sessions=&hours=&spots=&top=&reports=
 *
 * Carte de partage « Sillage Wrapped » (1080 × 1350, format portrait des
 * réseaux sociaux). Elle est dessinée uniquement à partir des chiffres passés
 * dans l'URL : aucun identifiant ni accès à la base, l'image peut donc être
 * partagée publiquement sans rien révéler d'autre que ce qu'elle affiche.
 */
const wrappedSchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  sessions: z.coerce.number().int().min(0).max(9999),
  hours: z.coerce.number().int().min(0).max(99999),
  spots: z.coerce.number().int().min(0).max(999),
  reports: z.coerce.number().int().min(0).max(9999).default(0),
  top: z.string().trim().max(40).optional(),
});

const NAVY = "#06162d";
const ABYSS = "#030b18";
const LAGOON = "#2ee6d6";
const FOAM = "#eef5ff";
const MIST = "#a9bedb";

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);
const number = (n: number) => n.toLocaleString("fr-FR").replace(/ | /g, " ");

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <div style={{ fontSize: 108, fontWeight: 800, color: FOAM, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 34, color: MIST, marginTop: 10 }}>{label}</div>
    </div>
  );
}

export async function GET(request: Request) {
  const parsed = wrappedSchema.safeParse(searchParamsToObject(new URL(request.url).searchParams));
  if (!parsed.success) return validationError(parsed.error);
  const { year, sessions, hours, spots, reports, top } = parsed.data;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "80px 84px",
          background: `linear-gradient(160deg, ${NAVY} 0%, ${ABYSS} 70%)`,
          color: FOAM,
          position: "relative",
        }}
      >
        {/* Vagues décoratives en bas de carte */}
        <svg
          width="1080"
          height="260"
          viewBox="0 0 1080 260"
          style={{ position: "absolute", left: 0, bottom: 0 }}
          fill="none"
        >
          <path d="M0 120 C 180 60, 360 180, 540 120 S 900 60, 1080 120 V260 H0Z" fill="#0b2141" />
          <path d="M0 170 C 180 110, 360 230, 540 170 S 900 110, 1080 170 V260 H0Z" fill="#112c54" />
          <path d="M0 120 C 180 60, 360 180, 540 120 S 900 60, 1080 120" stroke={LAGOON} strokeWidth="6" opacity="0.7" />
        </svg>

        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="76" height="76" viewBox="0 0 24 24" fill="none">
            <g stroke={LAGOON} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.5s7.5 8 7.5 12.8a7.5 7.5 0 0 1-15 0C4.5 10.5 12 2.5 12 2.5Z" />
              <path d="M7.5 15.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2" />
            </g>
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44, fontWeight: 800 }}>Sillage</div>
            <div style={{ fontSize: 30, color: LAGOON, fontWeight: 700, letterSpacing: 4 }}>{`WRAPPED ${year}`}</div>
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.1, marginTop: 72 }}>
          Mon année dans l&apos;eau
        </div>

        <div style={{ display: "flex", marginTop: 64 }}>
          <Stat value={number(sessions)} label={plural(sessions, "session", "sessions")} />
          <Stat value={`${number(hours)} h`} label="dans l'eau" />
        </div>
        <div style={{ display: "flex", marginTop: 56 }}>
          <Stat value={number(spots)} label={plural(spots, "spot", "spots")} />
          <Stat value={number(reports)} label={plural(reports, "pollution signalée", "pollutions signalées")} />
        </div>

        {top && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 64,
              padding: "28px 36px",
              borderRadius: 28,
              border: `3px solid ${LAGOON}`,
              background: "rgba(46, 230, 214, 0.1)",
            }}
          >
            <div style={{ fontSize: 30, color: MIST }}>Mon spot préféré</div>
            <div style={{ fontSize: 56, fontWeight: 800, marginTop: 6 }}>{top}</div>
          </div>
        )}

        <div style={{ display: "flex", fontSize: 32, color: MIST, marginTop: "auto", marginBottom: 120, lineHeight: 1.35 }}>
          Mes données de terrain aident Surfrider Foundation Europe à surveiller l&apos;eau toute l&apos;année.
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      headers: { "Cache-Control": "public, max-age=86400, immutable" },
    },
  );
}
