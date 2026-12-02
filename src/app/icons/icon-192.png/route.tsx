import { appIcon } from "@/lib/app-icon";

/** Icône PWA 192 × 192, générée au build. */
export function GET() {
  return appIcon(192);
}
