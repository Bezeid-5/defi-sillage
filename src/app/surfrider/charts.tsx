"use client";

/**
 * Graphiques du tableau de bord (Recharts).
 * Couleurs validées (contraste, daltonisme) sur la surface #0b2141 :
 * « sans pluie » turquoise #1aaa9f, « avec pluie » violet #8f80ff.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useIsClient } from "@/lib/local-store";

export const DRY_COLOR = "#1aaa9f";
export const RAIN_COLOR = "#8f80ff";

const AXIS = { stroke: "#1d3d68", tick: { fill: "#a9bedb", fontSize: 13 } };
const TOOLTIP_STYLE = {
  contentStyle: { background: "#0b2141", border: "1px solid #1d3d68", borderRadius: 12, color: "#eef5ff" },
  labelStyle: { color: "#eef5ff", fontWeight: 700 },
  itemStyle: { color: "#eef5ff" },
  cursor: { fill: "rgb(46 230 214 / 0.08)" },
};

const pct = (v: number | null | undefined) =>
  v === null || v === undefined ? "–" : `${(v * 100).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} %`;

function ChartFrame({ height, children, label }: { height: number; children: React.ReactElement; label: string }) {
  const isClient = useIsClient();
  return (
    <div role="img" aria-label={label} style={{ height }} className="w-full">
      {isClient ? (
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      ) : (
        <div className="h-full animate-pulse rounded-xl bg-raised/50" />
      )}
    </div>
  );
}

export type SpotRainRow = {
  name: string;
  dry: number | null;
  rain: number | null;
  dryChecks: number;
  rainChecks: number;
};

/** Taux de symptômes avec / sans pluie, par spot (barres horizontales groupées). */
export function SpotRainChart({ rows }: { rows: SpotRainRow[] }) {
  const data = rows.map((r) => ({ ...r, dryPct: (r.dry ?? 0) * 100, rainPct: (r.rain ?? 0) * 100 }));
  return (
    <ChartFrame height={Math.max(260, rows.length * 64 + 70)} label="Taux de symptômes avec et sans pluie, par spot">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 44, bottom: 4, left: 0 }} barGap={2} barCategoryGap="22%">
        <CartesianGrid horizontal={false} stroke="#1d3d68" strokeDasharray="2 4" />
        <XAxis
          type="number"
          domain={[0, (max: number) => Math.max(10, Math.ceil(max / 10) * 10)]}
          tickFormatter={(v: number) => `${Math.round(v)} %`}
          {...AXIS}
        />
        <YAxis type="category" dataKey="name" width={118} {...AXIS} tickLine={false} />
        <Tooltip
          {...TOOLTIP_STYLE}
          formatter={(_value, name, item) => {
            const row = item.payload as SpotRainRow;
            return name === "Avec pluie"
              ? [`${pct(row.rain)} (${row.rainChecks} réponses)`, name]
              : [`${pct(row.dry)} (${row.dryChecks} réponses)`, name];
          }}
        />
        <Legend wrapperStyle={{ color: "#eef5ff", fontSize: 14 }} />
        <Bar dataKey="dryPct" name="Sans pluie" fill={DRY_COLOR} radius={[0, 4, 4, 0]} maxBarSize={18}>
          <LabelList dataKey="dryPct" position="right" fill="#eef5ff" fontSize={12} formatter={(v) => `${Math.round(Number(v))} %`} />
        </Bar>
        <Bar dataKey="rainPct" name="Avec pluie" fill={RAIN_COLOR} radius={[0, 4, 4, 0]} maxBarSize={18}>
          <LabelList dataKey="rainPct" position="right" fill="#eef5ff" fontSize={12} formatter={(v) => `${Math.round(Number(v))} %`} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

/** Sessions par mois. */
export function MonthlyChart({ rows }: { rows: { label: string; sessions: number; hours: number }[] }) {
  return (
    <ChartFrame height={240} label="Nombre de sessions par mois">
      <BarChart data={rows} margin={{ top: 20, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid vertical={false} stroke="#1d3d68" strokeDasharray="2 4" />
        <XAxis dataKey="label" {...AXIS} tickLine={false} />
        <YAxis allowDecimals={false} {...AXIS} tickLine={false} />
        <Tooltip
          {...TOOLTIP_STYLE}
          formatter={(value, _name, item) => [
            `${value} sessions · ${(item.payload as { hours: number }).hours} h`,
            "Activité",
          ]}
        />
        <Bar dataKey="sessions" name="Sessions" fill={DRY_COLOR} radius={[4, 4, 0, 0]} maxBarSize={36}>
          <LabelList dataKey="sessions" position="top" fill="#a9bedb" fontSize={12} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}

/** Observations de pollution par type. */
export function ObservationChart({ rows }: { rows: { label: string; count: number }[] }) {
  return (
    <ChartFrame height={rows.length * 40 + 30} label="Observations de pollution par type">
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" width={118} {...AXIS} tickLine={false} axisLine={false} />
        <Tooltip {...TOOLTIP_STYLE} formatter={(value) => [`${value} signalements`, "Observations"]} />
        <Bar dataKey="count" fill={DRY_COLOR} radius={[0, 4, 4, 0]} maxBarSize={22}>
          <LabelList dataKey="count" position="right" fill="#eef5ff" fontSize={13} />
        </Bar>
      </BarChart>
    </ChartFrame>
  );
}
