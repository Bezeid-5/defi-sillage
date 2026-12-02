/**
 * Pictogrammes SVG intégrés (aucune police d'icônes ni ressource externe).
 * Tracés simples en 24 × 24, couleur héritée (`currentColor`).
 */
import type { SVGProps } from "react";

const PATHS = {
  logo: (
    <>
      <path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
      <path d="M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
      <path d="M6 11c1-4 4-7 9-7-2 2-3 4-3 7" />
    </>
  ),
  home: (
    <>
      <path d="M3 11 12 4l9 7" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l3 2M9 2h6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-5M12 16V8M16 16v-3M20 16V6" />
    </>
  ),
  wave: (
    <>
      <path d="M2 12c2 0 3-3 6-3s4 6 7 6 4-3 7-3" />
      <path d="M2 18c2 0 3-2 6-2s4 3 7 3 4-2 7-2" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8h11a3 3 0 1 0-3-3" />
      <path d="M3 12h16a3 3 0 1 1-3 3" />
      <path d="M3 16h7" />
    </>
  ),
  tide: (
    <>
      <path d="M12 3v10M8 7l4-4 4 4" />
      <path d="M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
      <path d="M2 21c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
    </>
  ),
  rain: (
    <>
      <path d="M7 15a5 5 0 1 1 1.5-9.8A6 6 0 0 1 20 9a3 3 0 0 1-1 6H7Z" />
      <path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" />
    </>
  ),
  drop: <path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12Z" />,
  alert: (
    <>
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17v.5" />
    </>
  ),
  play: <path d="M7 4v16l13-8L7 4Z" />,
  stop: <rect x="5" y="5" width="14" height="14" rx="2" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m4 12 5 5L20 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="M15 5 8 12l7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  camera: (
    <>
      <path d="M4 7h3l2-3h6l2 3h3v13H4V7Z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7 10l5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3" />
      <path d="M6 7l1 13h10l1-13" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  heart: <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z" />,
  // Affluence
  swimmer: (
    <>
      <circle cx="16" cy="7" r="2" />
      <path d="m4 13 5-3 3 3 4-2" />
      <path d="M2 18c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
    </>
  ),
  surfer: (
    <>
      <circle cx="13" cy="4.5" r="2" />
      <path d="m8 12 3-4 3 2 3-1M11 8l1 5-3 3M12 13l3 3" />
      <path d="M3 19c6 1 12 1 18-2" />
    </>
  ),
  boatFishing: (
    <>
      <path d="M3 15h18l-3 5H6l-3-5Z" />
      <path d="M12 15V4l-6 8M12 6l7 9" />
    </>
  ),
  boatLeisure: (
    <>
      <path d="M2 15h20l-3 5H5l-3-5Z" />
      <path d="M6 15v-4h9l3 4M9 11V8h4" />
    </>
  ),
  boatSail: (
    <>
      <path d="M4 17h16l-2 3H6l-2-3Z" />
      <path d="M12 3v14M12 3l7 12h-7M12 6l-5 9h5" />
    </>
  ),
  // Produits
  sunscreen: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
    </>
  ),
  perfume: (
    <>
      <rect x="6" y="9" width="12" height="12" rx="3" />
      <path d="M10 9V6h4v3M12 6V3M15 4h3" />
    </>
  ),
  moisturizer: (
    <>
      <path d="M8 3h8l-1 4H9L8 3Z" />
      <path d="M8 7h8v14H8z" />
      <path d="M10 12h4" />
    </>
  ),
  makeup: (
    <>
      <path d="M9 11V5l3-3 3 3v6" />
      <rect x="8" y="11" width="8" height="10" rx="1" />
    </>
  ),
  fuel: (
    <>
      <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16H5Z" />
      <path d="M5 10h10M15 8l3 2v8a1.5 1.5 0 0 0 3 0V9l-2-3" />
    </>
  ),
  cigarette: (
    <>
      <rect x="2" y="13" width="20" height="4" rx="1" />
      <path d="M17 13v4M18 10c0-2 2-2 2-4M15 10c0-2 2-2 2-4" />
    </>
  ),
  pesticide: (
    <>
      <path d="M9 8h6v13H9z" />
      <path d="M10 8V5h4v3M14 5h3M19 3v1M21 5h-1M19 7v-1" />
    </>
  ),
  paint: (
    <>
      <path d="M4 4h12v5H4z" />
      <path d="M16 6h3v5h-7v3" />
      <path d="M11 14h2v7h-2z" />
    </>
  ),
  other: (
    <>
      <circle cx="6" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="12" r="1.5" />
    </>
  ),
  // Pollutions
  waste: (
    <>
      <path d="M6 8h12l-1 13H7L6 8Z" />
      <path d="M4 8h16M10 5h4M10 12v5M14 12v5" />
    </>
  ),
  foam: (
    <>
      <circle cx="7" cy="14" r="3" />
      <circle cx="14" cy="10" r="4" />
      <circle cx="17" cy="17" r="2.5" />
      <path d="M2 21h20" />
    </>
  ),
  odor: (
    <>
      <path d="M7 20c-2-3 2-5 0-8s2-5 0-8" />
      <path d="M12 20c-2-3 2-5 0-8s2-5 0-8" />
      <path d="M17 20c-2-3 2-5 0-8s2-5 0-8" />
    </>
  ),
  turbid: (
    <>
      <path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12Z" />
      <circle cx="10" cy="14" r="1" />
      <circle cx="14" cy="16" r="1" />
      <circle cx="12" cy="11" r="1" />
    </>
  ),
  hydrocarbon: (
    <>
      <path d="M6 5h12v15H6z" />
      <path d="M6 9h12M6 16h12M12 11s-2 2-2 3a2 2 0 0 0 4 0c0-1-2-3-2-3Z" />
    </>
  ),
  sewage: (
    <>
      <path d="M2 6h10v6H2" />
      <path d="M12 7h3a3 3 0 0 1 3 3v2" />
      <path d="M16 15c0 1 1 2 2 2s2-1 2-2-2-3-2-3-2 2-2 3ZM2 20h20" />
    </>
  ),
  // Santé
  ear: (
    <>
      <path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0" />
      <path d="M10 10a2 2 0 0 1 4 0c0 1.5-2 2-2 3" />
    </>
  ),
  stomach: (
    <>
      <path d="M9 3v4c0 2-4 3-4 8a6 6 0 0 0 12 0c0-2 2-2 2-5a3 3 0 0 0-5-2" />
    </>
  ),
  skin: (
    <>
      <path d="M8 21v-6L5 11a1.5 1.5 0 0 1 2.5-2L9 11V4a1.5 1.5 0 0 1 3 0v6V3a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v10c0 3-2 6-5 6H8Z" />
    </>
  ),
  ok: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14c1 1.5 2.5 2 4 2s3-.5 4-2M9 9.5v.5M15 9.5v.5" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {PATHS[name]}
    </svg>
  );
}
