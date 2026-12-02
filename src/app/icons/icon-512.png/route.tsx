import { appIcon } from "@/lib/app-icon";

/** Icône PWA 512 × 512, générée au build. */
export function GET() {
  return appIcon(512);
}
