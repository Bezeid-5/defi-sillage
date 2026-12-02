import type { WaterLevel } from "@/lib/water-score";

export const LEVEL_STYLES: Record<WaterLevel, { label: string; dot: string; text: string; ring: string; hex: string }> = {
  green: { label: "Eau saine", dot: "bg-good", text: "text-good", ring: "border-good/50 bg-good/10", hex: "#3ddc84" },
  orange: { label: "Vigilance", dot: "bg-warn", text: "text-warn", ring: "border-warn/50 bg-warn/10", hex: "#ffad3b" },
  red: { label: "Risque élevé", dot: "bg-bad", text: "text-bad", ring: "border-bad/60 bg-bad/10", hex: "#ff5d63" },
  unknown: {
    label: "Pas de données",
    dot: "bg-unknown",
    text: "text-unknown",
    ring: "border-unknown/40 bg-unknown/10",
    hex: "#8fa3c0",
  },
};

/** Pastille Water Score : couleur + libellé (jamais la couleur seule). */
export function WaterBadge({ level, size = "md" }: { level: WaterLevel; size?: "md" | "lg" }) {
  const style = LEVEL_STYLES[level];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border font-bold ${style.ring} ${style.text} ${
        size === "lg" ? "px-4 py-2 text-base" : "px-3 py-1 text-sm"
      }`}
    >
      <span
        aria-hidden="true"
        className={`rounded-full ${style.dot} ${size === "lg" ? "size-3.5" : "size-2.5"} shadow-[0_0_12px_currentColor]`}
      />
      {style.label}
    </span>
  );
}
