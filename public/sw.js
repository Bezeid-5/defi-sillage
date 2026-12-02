/*
 * Service worker de Sillage : l'application s'ouvre sans réseau, au bord de l'eau.
 *
 * - Pages (navigations) : réseau d'abord, copie en cache, repli sur la copie
 *   puis sur la page /hors-ligne.
 * - Fichiers statiques de Next.js (/_next/static, versionnés) : cache d'abord.
 * - Autres fichiers du site (icônes, manifeste) : cache, mis à jour en arrière-plan.
 * - API (/api/*) : jamais mise en cache (données de santé, données en direct).
 *   Les sessions saisies hors-ligne sont gardées par l'application (file
 *   d'attente localStorage) et envoyées au retour du réseau.
 */
const VERSION = "sillage-v2";
const PAGES_CACHE = `${VERSION}-pages`;
const ASSETS_CACHE = `${VERSION}-assets`;
const OFFLINE_URL = "/hors-ligne";

const PRECACHE = [OFFLINE_URL, "/", "/session", "/moi", "/icon.svg", "/icons/icon-192.png", "/manifest.webmanifest"];

/**
 * Met une page en cache avec les scripts et feuilles de style qu'elle référence :
 * sans eux, la page s'afficherait hors ligne mais resterait inerte.
 */
async function precachePage(url) {
  const response = await fetch(url);
  if (!response.ok) return;
  const html = await response.clone().text();
  await (await caches.open(PAGES_CACHE)).put(url, response);
  // Chemins /_next/static/… présents dans le HTML (balises et charge utile RSC échappée).
  const assets = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) ?? []);
  const cache = await caches.open(ASSETS_CACHE);
  await Promise.all([...assets].map((asset) => cache.add(asset).catch(() => undefined)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // Une page indisponible ne doit pas bloquer l'installation.
      await Promise.all(PRECACHE.map((url) => precachePage(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request)) ??
      (await cache.match(request, { ignoreSearch: true })) ??
      (await cache.match(OFFLINE_URL)) ??
      new Response("Hors ligne", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached ?? network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  } else if (!request.headers.has("RSC") && !url.searchParams.has("_rsc")) {
    // Les requêtes RSC (navigation côté client) passent au réseau : en cas
    // d'échec, Next.js recharge la page, servie alors par networkFirstPage.
    event.respondWith(staleWhileRevalidate(request));
  }
});
