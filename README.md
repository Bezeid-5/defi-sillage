# Sillage

> 30 secondes de débrief après ta session, en échange de l'état de l'eau de ton spot.

Application web mobile-first réalisée pour la **Nuit de l'Info 2020**, défi proposé par
**Surfrider Foundation Europe** : *« Suivre l'activité des surfeurs et l'exposition à leur milieu »*.

## Le défi

- Un tiers des surfeurs déclarent avoir eu une otite, une gastro-entérite ou une irritation cutanée
  après une session. Les eaux subissent des pollutions bactériologiques, chimiques et des déchets.
- L'Union européenne n'impose qu'une surveillance **estivale** des eaux de baignade. Surfrider
  demande une surveillance **toute l'année** et a besoin de données de terrain : fréquence de
  pratique, temps d'exposition, observations sur le milieu.
- Aujourd'hui, ces données sont collectées sur fiches papier : fastidieux et impossible à grande échelle.

## Le concept : la réciprocité

Le surfeur consulte déjà webcam, houle, vent et marée avant d'aller à l'eau. Sillage lui donne ces
prévisions **et** ce qu'aucune app ne lui donne : **l'état de l'eau** de son spot, calculé à partir des
signalements des autres pratiquants et de la pluie récente. En échange, il donne 30 secondes de
débrief après sa session.

| Pour le pratiquant | Pour Surfrider |
| --- | --- |
| Water Score vert / orange / rouge par spot | Temps d'exposition et fréquence de pratique, toute l'année |
| Houle, période, vent, marée, pluie des 48 h | Observations de pollution géolocalisées par spot |
| Alerte « après la pluie » | Taux de symptômes avec / sans pluie, export CSV |

## Fonctionnalités

- **Accueil** (`/`) : compteur d'impact collectif et liste des spots avec leur Water Score.
- **Page spot** (`/spot/[slug]`) : Water Score détaillé (raisons), alerte « Après la pluie : risque
  bactériologique élevé » au-delà de 20 mm en 48 h, prévisions des 12 prochaines heures
  (Open-Meteo, météo + marine) et repli propre si l'API ne répond pas.
- **Session** (`/session`) : chrono conservé même après rechargement, puis débrief en 3 écrans
  (affluence et produits, pollution observée avec note et photo, perception de l'eau). Écran de
  consentement avant le premier envoi. La pluie, la houle et le vent sont ajoutés automatiquement.
- **Moi** (`/moi`) : suivi santé à J+1 et J+2 (« Tout va bien », « Oreille », « Ventre », « Peau »),
  chiffres personnels, historique, export JSON et suppression de toutes ses données.
- **Sillage Wrapped** (dans `/moi`) : carte de partage de l'année (sessions, heures dans l'eau, spots,
  pollutions signalées, spot préféré), générée avec `next/og` et partageable depuis le téléphone.
  L'image ne contient que ces chiffres, jamais l'identifiant anonyme.
- **Hors ligne (PWA)** : l'application s'installe sur l'écran d'accueil. Sans réseau, les pages déjà
  visitées, le chrono et le débrief fonctionnent ; les sessions sont gardées dans une file d'attente
  et envoyées automatiquement au retour de la connexion (bandeau « 1 session en attente d'envoi »).
- **Tableau de bord Surfrider** (`/surfrider`) : chiffres clés, graphique **« Taux de symptômes avec
  et sans pluie »** (global et par spot, nombre de réponses affiché, phrase de lecture automatique),
  carte des spots, sessions par mois, pollutions par type, filtres (spot, période, type de pollution)
  et export CSV.

### Règles du Water Score

Calculé sur les sessions des **48 dernières heures** et la pluie cumulée sur 48 h (`src/lib/water-score.ts`) :

| Niveau | Condition |
| --- | --- |
| Rouge | pluie ≥ 20 mm, ou ≥ 2 signalements « eau polluée », ou ≥ 1 observation égouts / hydrocarbures |
| Orange | pluie ≥ 5 mm, ou ≥ 1 signalement « douteuse » ou « polluée », ou une autre observation de pollution |
| Vert | aucune condition ci-dessus, avec des données disponibles |
| Inconnu | aucune session récente et pluie inconnue |

## API

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/api/spots` | Spots avec leur Water Score |
| POST | `/api/sessions` | Crée une session et ses observations (contexte météo ajouté si absent) |
| GET | `/api/sessions?anonId=…` | Sessions d'un identifiant anonyme |
| DELETE | `/api/sessions?anonId=…` | Supprime toutes les données d'un identifiant |
| POST | `/api/symptoms` | Enregistre ou met à jour un suivi santé J+1 / J+2 |
| GET | `/api/stats?spot=&from=&to=&type=` | Agrégats du tableau de bord, dont `rainVsSymptoms` |
| GET | `/api/export.csv?spot=&from=&to=&type=` | Export CSV (UTF-8 avec BOM, séparateur `;`) |
| GET | `/api/wrapped.png?year=&sessions=&hours=&spots=&reports=&top=` | Carte « Sillage Wrapped » (PNG) |

Toutes les entrées sont validées avec zod ; les erreurs sont renvoyées en français avec un code HTTP adapté
(400, 404, 409).

## Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Cache Components) et Tailwind CSS 4
- Prisma 6 + SQLite
- zod (validation), Recharts (graphiques), Leaflet / react-leaflet (carte, tuiles OpenStreetMap)
- [Open-Meteo](https://open-meteo.com) (API météo et marine gratuites, sans clé), appelée côté serveur

Aucune police, icône ou bibliothèque n'est chargée depuis un CDN : polices système et pictogrammes SVG intégrés.

## Installation (Windows)

Prérequis : [Node.js](https://nodejs.org) 20 ou plus récent.

Dans PowerShell ou l'invite de commandes, à la racine du projet :

```powershell
# 1. Installer les dépendances
npm install

# 2. Créer le fichier de configuration (base SQLite locale)
copy .env.example .env

# 3. Créer la base de données
npx prisma db push

# 4. Charger les données de démonstration (10 spots, ~180 jours de sessions)
npm run db:seed

# 5. Lancer l'application
npm run dev
```

Ouvrir ensuite <http://localhost:3000> (idéalement en vue mobile dans les outils de développement du navigateur).

Autres commandes :

- `npm run db:reset` : recrée la base et recharge les données de démonstration ;
- `npm run build` puis `npm start` : version de production ;
- `npm run lint` : vérification du code.

### Mode démo

Pour une présentation qui ne dépend pas de la météo du jour, ajouter dans `.env` :

```
SILLAGE_DEMO_MODE="1"
```

puis relancer le serveur. La pluie mesurée est remplacée par un scénario figé : orage au Pays basque
(26 mm en 48 h : Water Score rouge et alerte « Après la pluie »), averses dans les Landes (orange),
temps sec plus au nord. Houle, vent et marée restent réels, et un bandeau « Mode démo » est affiché.

Les données de démonstration sont générées de façon déterministe (mêmes valeurs à chaque exécution),
avec des dates relatives au jour du chargement pour rester « récentes ».

## Structure du projet

```
prisma/
  schema.prisma        Modèles Spot, Session, Observation, SymptomCheck
  seed.ts              Données de démonstration déterministes
src/
  app/
    page.tsx           Accueil : impact et liste des spots
    spot/[slug]/       Page spot : Water Score, alerte pluie, prévisions
    session/           Chrono, débrief en 3 étapes, consentement
    moi/               Suivi santé, profil, export et suppression
    surfrider/         Tableau de bord : graphiques, carte, filtres
    api/               Routes JSON et export CSV
  components/          Pictogrammes SVG, pastille Water Score, boutons tactiles, navigation
  lib/
    constants.ts       Valeurs autorisées et libellés français
    schemas.ts         Schémas zod des entrées API
    water-score.ts     Calcul du Water Score
    weather.ts         Client Open-Meteo (cache 15 min, repli si indisponible)
    data.ts            Requêtes et agrégats partagés par les pages et l'API
    local-store.ts     Consentement, identifiant anonyme et session en cours (localStorage)
    outbox.ts          File d'attente des sessions saisies hors ligne
    demo.ts            Scénario de pluie du mode démo (partagé avec le seed)
public/
  sw.js                Service worker (cache des pages, mode hors ligne)
```

## Respect de la vie privée

Les suivis santé sont des données de santé : la confidentialité fait partie du concept.

- **Aucun compte, aucun nom, aucun e-mail, aucune position GPS** : le pratiquant choisit un spot dans une liste.
- **Identifiant anonyme** : un `crypto.randomUUID()` créé dans le navigateur, uniquement après consentement,
  et stocké dans `localStorage`. Il ne sert qu'à retrouver ses propres sessions et suivis.
- **Consentement explicite** affiché avant le tout premier envoi : données collectées, finalité, anonymat.
  Sans accord, rien n'est envoyé.
- **Export CSV sans identifiant** : les données transmises à Surfrider ne contiennent aucun `anonId`.
- **Droit d'accès et d'effacement** : export JSON et suppression complète depuis l'onglet « Moi ».
- **Photo** : seule une référence (nom et taille du fichier) est enregistrée, jamais l'image.
- Les appels météo sont faits par le serveur : le navigateur ne contacte que l'application et les tuiles de carte.

## Pistes d'évolution

- Envoi en arrière-plan (Background Sync) même application fermée.
- Croisement avec les résultats officiels de surveillance des eaux de baignade et les alertes de rejets
  des stations d'épuration.
- Webcams des spots et notifications de suivi santé à J+1 / J+2.
- Base PostgreSQL et stockage d'images modéré pour les photos de pollution.
- Analyses statistiques plus poussées (intervalles de confiance, ajustement selon la pratique et la durée).
