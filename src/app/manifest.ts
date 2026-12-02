import type { MetadataRoute } from "next";

/** Manifeste PWA : Sillage s'installe sur l'écran d'accueil et s'ouvre en plein écran. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sillage · l'état de l'eau de ton spot",
    short_name: "Sillage",
    description:
      "30 secondes de débrief après ta session, en échange de l'état de l'eau de ton spot. Données anonymes pour Surfrider Foundation Europe.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#030b18",
    theme_color: "#030b18",
    categories: ["sports", "health", "weather"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Démarrer une session", short_name: "Session", url: "/session" },
      { name: "Suivi santé", short_name: "Moi", url: "/moi" },
    ],
  };
}
