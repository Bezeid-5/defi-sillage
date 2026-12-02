import { ImageResponse } from "next/og";

/**
 * Icône de l'application en PNG (manifeste PWA), dessinée avec next/og.
 * `maskable` laisse une marge de sécurité pour les icônes découpées en cercle.
 */
export function appIcon(size: number, maskable = false) {
  const inner = maskable ? size * 0.62 : size * 0.78;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#06162d",
          borderRadius: maskable ? 0 : size * 0.22,
        }}
      >
        <svg width={inner} height={inner} viewBox="0 0 24 24" fill="none">
          <g stroke="#2ee6d6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.5s7.5 8 7.5 12.8a7.5 7.5 0 0 1-15 0C4.5 10.5 12 2.5 12 2.5Z" />
            <path d="M7.5 15.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2" />
          </g>
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
