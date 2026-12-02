@AGENTS.md

# Sillage — contexte projet

Application web mobile-first réalisée pour la **Nuit de l'Info 2020**, défi **Surfrider Foundation Europe** :
« Suivre l'activité des surfeurs et l'exposition à leur milieu ». Le code source est un livrable noté.

## Le défi

- Un tiers des surfeurs déclarent otite, gastro ou irritation cutanée après une session.
- L'UE n'impose qu'une surveillance estivale des eaux ; Surfrider veut des données toute l'année
  (fréquence de pratique, temps d'exposition, observations du milieu).
- Collecte actuelle sur fiches papier : on la remplace par un débrief de 30 secondes.
- Trois enjeux : **motiver** (agréger météo / houle / vent / marée), **collecter** sans friction,
  **restituer** (visualisation + export CSV pour le plaidoyer).

## Le concept

Réciprocité : le surfeur donne 30 s de données, il reçoit l'**état de l'eau** de son spot.
Trio de démo : **Water Score** (pastille), **débrief rapide**, **tableau de bord Surfrider**
avec la courbe « taux de symptômes avec / sans pluie ».

## Stack

- Next.js 16 (App Router, TypeScript, Tailwind v4, `src/`), **Cache Components activé**
  (`cacheComponents: true`, `partialPrefetching: true`).
- Prisma 6 + SQLite (`prisma/dev.db`), zod 4 pour la validation.
- Leaflet / react-leaflet (carte), Recharts (graphiques).
- Open-Meteo (API météo + API marine), appelée uniquement côté serveur.

## Conventions

- Interface en français, mobile-first (390 px), cibles tactiles ≥ 56 px, fort contraste.
- Aucune ressource externe côté navigateur (polices système, SVG inline) sauf tuiles OSM.
- Composants serveur par défaut ; `"use client"` seulement pour l'interactif.
- Valeurs « énumérées » stockées en `String`, validées par zod (`src/lib/schemas.ts`)
  et listées dans `src/lib/constants.ts` (libellés FR inclus).
- Cache Components : tout accès base de données ou `fetch` dynamique se fait dans un composant
  async enveloppé dans `<Suspense>` ; les fonctions d'accès aux données appellent
  `await connection()` avant d'utiliser `Date.now()`. Les routes API GET appellent aussi
  `connection()`.
- Commits courts en français, un commit + push par étape.

## Décisions prises

- **Pluie** : cumul des précipitations horaires Open-Meteo sur les 48 dernières heures
  (`past_days=2`). Cache serveur de 15 min via `use cache` + `cacheLife`.
- **Marée** : l'API marine fournit `sea_level_height_msl` (hauteur d'eau modélisée) ; on l'affiche
  comme tendance de marée (montante / descendante) quand elle est disponible.
- **Water Score** : la pluie retenue est la mesure Open-Meteo en direct (un seul appel groupé pour
  tous les spots) ; si l'API est indisponible, la valeur la plus récente déclarée avec une session
  des 48 h. Les URL Open-Meteo sont surchargeables dans `.env` (`OPEN_METEO_WEATHER_URL`,
  `OPEN_METEO_MARINE_URL`), ce qui permet aussi de tester le mode dégradé.
- **Suivi santé** : `POST /api/symptoms` exige aussi l'`anonId` propriétaire de la session (sinon
  n'importe qui pourrait modifier un suivi) et refuse un J+1 / J+2 avant 24 h / 48 h (409).
- **Suppression** : `DELETE /api/sessions?anonId=…` (observations et suivis supprimés en cascade).
- **Page spot** : paramètres lus sous `<Suspense>` (pas de `generateStaticParams`, la liste des spots
  vit en base). La barre de navigation lit `usePathname()` sous `<Suspense>` pour la même raison.
- **Suivi santé à faire** (`/moi`) : seulement pour les sessions terminées depuis moins de 7 jours,
  pour ne pas relancer indéfiniment.
- **Filtres du tableau de bord** : formulaire GET (fonctionne sans JavaScript) ; un paramètre
  invalide fait ignorer les filtres. Couleurs « sans pluie » `#1aaa9f` / « avec pluie » `#8f80ff`
  validées (contraste, daltonisme) sur la surface sombre.
- **Session déjà terminée** : l'écran de démarrage permet de saisir une durée (45 min à 3 h) si
  le chrono n'a pas été lancé.
- **Jour « avec pluie »** (stats) : `rain48hMm ≥ 10`. « Symptomatique » : `status !== "ok"`.
- **Photo** : l'image est lue côté navigateur, seule une référence (`photo:<nom>:<taille>`)
  est envoyée ; aucun fichier n'est stocké.
- **Identifiant anonyme** : `crypto.randomUUID()` en `localStorage` (`sillage.anonId`), créé
  seulement après consentement.
- **Export CSV** : séparateur `;` (Excel FR), UTF-8 avec BOM, sans `anonId`.
- **Seed** : générateur pseudo-aléatoire `mulberry32` à graine fixe ; dates relatives à la date
  d'exécution.
- **Mode démo** : `SILLAGE_DEMO_MODE=1` dans `.env` remplace la pluie Open-Meteo par le scénario
  de `src/lib/demo.ts` (partagé avec le seed) : Pays basque 26 mm (rouge + alerte), Landes 7 mm
  (orange), nord sec. Houle, vent et marée restent réels ; la ligne « Pluie (mm) » des prévisions
  est masquée et un bandeau signale la simulation. Lu à la requête : pas besoin de rebuild.
- **PWA** : manifeste `src/app/manifest.ts`, icônes PNG générées avec `next/og`
  (`src/app/icons/*`), service worker écrit à la main (`public/sw.js`, enregistré en production
  seulement par `OutboxSync`). Pages : réseau d'abord puis cache puis `/hors-ligne` ; `/`, `/session`
  et `/moi` sont pré-cachées avec leurs scripts ; `/api/*` n'est jamais mise en cache.
- **File d'attente** : sans réseau (ou erreur 5xx), la session va dans `localStorage`
  (`sillage.outbox`) et part au chargement, à l'événement `online`, puis toutes les 30 s. Une
  session refusée en 4xx est retirée (elle ne passerait jamais). Pas de Background Sync : l'envoi
  a lieu à la prochaine ouverture de l'app.
- **Sillage Wrapped** : `GET /api/wrapped.png` dessine la carte (1080 × 1350, `next/og`) à partir
  des seuls chiffres passés dans l'URL (année, sessions, heures, spots, signalements, spot préféré) :
  pas d'`anonId`, pas d'accès base, l'image est partageable sans fuite. Chiffres calculés dans le
  navigateur (`/moi`) sur l'année civile en cours. Partage via Web Share API, sinon téléchargement.
