# StreamScope Live — Tableau de bord TikTok Live

Tableau de bord temps réel permettant de suivre les statistiques, le chat, les cadeaux, les classements d'audience et les événements Webcast d'un live TikTok à partir de la bibliothèque [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector).

## Fonctionnalités

- **Connexion en direct par `@pseudo` ou URL** : vérification préalable du statut en ligne (`/api/check-live/:uniqueId`) et connexion WebSocket temps réel au salon TikTok Live.
- **Indicateurs clés (KPIs)** : spectateurs actuels et pic d'audience, diamants cumulés et estimation des revenus créateur, total des likes, messages par minute, nouveaux abonnés et partages.
- **Courbes temporelles en direct** : échantillonnage toutes les 10 secondes de l'audience, des messages, des diamants et des likes.
- **Chat & Questions (Q&A)** : flux complet filtrable (Tous, Abonnés, Modérateurs, Suiveurs), recherche instantanée, mise en pause du défilement et panneau dédié aux questions Q&A.
- **Cadeaux & Diamants** : suivi précis des séries (*streaks*) sans double comptabilisation, répartition détaillée par type de cadeau, journal des dons et catalogue du salon.
- **Audience & Classements** : Top Donateurs de la session, classement officiel du salon (`roomUser`), Top Commentateurs et journal d'activité (arrivées, abonnements, partages, battles PK).
- **Métadonnées & Exportation** : fiche du créateur, lien de flux HLS, inspecteur des événements Webcast bruts et export complet de la session en **CSV** ou **JSON**.
- **Thème Sombre / Clair** : bascule instantanée entre mode sombre et mode clair.

## Stack technique

- **Backend** : Node.js, Express, `ws` (WebSocket serveur), `tiktok-live-connector` (`v2.5.0`)
- **Frontend** : React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & Dev** : Vite, `tsx`

## Installation et démarrage

### Prérequis

- Node.js `>= 20`
- npm `>= 10`

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer les variables d'environnement (optionnel)

Copiez `.env.example` vers `.env` si nécessaire :

```bash
cp .env.example .env
```

Variables optionnelles côté serveur :

- `PORT` : port HTTP/WebSocket du serveur (par défaut `3000`).
- `EULER_SIGN_API_KEY` : clé API Euler Stream optionnelle si vous souhaitez augmenter les limites de requêtes du service de signature.

### 3. Lancer en développement

```bash
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

### 4. Compiler pour la production

```bash
npm run build
npm start
```

## Scripts disponibles

| Commande | Description |
| :--- | :--- |
| `npm run dev` | Démarre le serveur Express + Vite + WebSocket sur le port `3000` |
| `npm run build` | Compile le frontend React dans `dist/` |
| `npm start` | Lance le serveur en mode production |
| `npm run lint` | Vérifie le typage TypeScript (`tsc --noEmit`) |

## Endpoints API & WebSocket

- `GET /api/state` : retourne l'état complet de la session en cours.
- `POST /api/connect` : connecte le serveur à un live (`{ "uniqueId": "pseudo", "processInitialData": true }`).
- `POST /api/disconnect` : ferme proprement la connexion TikTok Live active.
- `POST /api/reset-stats` : réinitialise les compteurs et historiques de la session.
- `GET /api/check-live/:uniqueId` : vérifie si un utilisateur TikTok est actuellement en direct.
- `GET /api/export?format=csv|json` : télécharge le rapport de la session en CSV ou JSON.
- `WS /ws` : diffuse en temps réel les événements (`state:sync`, `status:change`, `metrics:update`, `chat:new`, `gift:event`, `activity:new`, `question:new`, `battle:update`, `raw:event`).

## Crédits

Propulsé par le projet open source [zerodytrash/TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector).
