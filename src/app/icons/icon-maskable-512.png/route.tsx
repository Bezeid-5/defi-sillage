import { appIcon } from "@/lib/app-icon";

/** Icône PWA 512 × 512 (masquable), générée au build. */
export function GET() {
  return appIcon(512, true);
}
