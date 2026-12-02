// Formats d'affichage en français (fuseau des spots : Europe/Paris).

export const TIME_ZONE = "Europe/Paris";

const numberFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const integerFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

export const formatNumber = (n: number) => numberFormat.format(n);
export const formatInteger = (n: number) => integerFormat.format(n);

export function formatPercent(rate: number | null, digits = 0) {
  if (rate === null) return "–";
  return `${(rate * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits })} %`;
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

export function formatDate(date: Date | number | string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    ...options,
  }).format(new Date(date));
}

export function formatHour(date: Date | number) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" }).format(
    new Date(date),
  );
}

/** Date et heure locales au format machine (AAAA-MM-JJ, HH:MM), pour l'export. */
export function isoParts(date: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

const CARDINALS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
/** Direction en degrés vers point cardinal (O pour Ouest). */
export function cardinal(degrees: number | null) {
  if (degrees === null) return "";
  return CARDINALS[Math.round(degrees / 45) % 8];
}
