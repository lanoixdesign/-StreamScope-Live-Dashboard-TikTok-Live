# StreamScope Live — TikTok Live Dashboard

[English](#english) · [Français](#français)

---

<a id="english"></a>

## English

Real-time analytics dashboard for monitoring TikTok LIVE streams—including viewer counts, live chat, Q&A questions, gifts, diamond revenue estimates, top likers, leaderboards, and Webcast events—powered by [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector).

### Features

- **Live Connection by `@username` or URL**: Pre-check whether a creator is currently live (`/api/check-live/:uniqueId`) and establish a real-time WebSocket stream to the TikTok LIVE room.
- **Key Metrics (KPIs)**: Current viewers and peak viewer count, total diamonds and estimated creator payout, total likes, messages per minute, new followers, and shares.
- **Real-Time Telemetry Charts**: 10-second interval sampling for viewers, chat messages, diamonds, and likes.
- **Chat & Q&A**: Full searchable live chat with filters (All, Subscribers, Moderators, Followers), auto-scroll pause, and a dedicated Q&A questions panel.
- **Gifts & Diamonds**: Accurate gift streak deduplication, breakdown table by gift type, gift event log, and room gift catalog.
- **Audience & Leaderboards**: Session **Top Gifters**, **Top Likers**, **Top Chatters**, official TikTok room contributors (`roomUser`), and a filterable live activity feed (joins, follows, shares, likes, PK battles).
- **Room Metadata & Export**: Host profile details, HLS stream URL copy, raw Webcast event inspector, and full session export in **CSV** or **JSON**.
- **Workspace Controls**: Collapsible desktop sidebar menu and instant Dark / Light theme toggle.

### Tech Stack

- **Backend**: Node.js, Express, `ws` (WebSocket server), `tiktok-live-connector` (`v2.5.0`)
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & Dev**: Vite, `tsx`

### Setup & Running

#### Prerequisites

- Node.js `>= 20`
- npm `>= 10`

#### 1. Install dependencies

```bash
npm install
```

#### 2. Configure environment variables (optional)

Copy `.env.example` to `.env` if needed:

```bash
cp .env.example .env
```

Optional server-side variables:

- `PORT`: HTTP/WebSocket server port (default: `3000`).
- `EULER_SIGN_API_KEY`: Optional Euler Stream API key to raise signature server rate limits.

#### 3. Run in development

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

#### 4. Build for production

```bash
npm run build
npm start
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express + Vite + WebSocket server on port `3000` |
| `npm run build` | Builds the React frontend into `dist/` |
| `npm start` | Starts the production server |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |

### API & WebSocket Endpoints

- `GET /api/state`: Returns the full current session snapshot.
- `POST /api/connect`: Connects to a TikTok LIVE stream (`{ "uniqueId": "username", "processInitialData": true }`).
- `POST /api/disconnect`: Cleanly disconnects from the active TikTok LIVE stream.
- `POST /api/reset-stats`: Resets session counters and event logs.
- `GET /api/check-live/:uniqueId`: Checks whether a TikTok creator is currently live.
- `GET /api/export?format=csv|json`: Downloads the session report as CSV or JSON.
- `WS /ws`: Broadcasts real-time events (`state:sync`, `status:change`, `metrics:update`, `chat:new`, `gift:event`, `activity:new`, `question:new`, `battle:update`, `raw:event`).

---

<a id="français"></a>

## Français

Tableau de bord temps réel permettant de suivre les statistiques, le chat, les cadeaux, les classements d'audience (donateurs, likeurs, commentateurs) et les événements Webcast d'un live TikTok à partir de la bibliothèque [`tiktok-live-connector`](https://github.com/zerodytrash/TikTok-Live-Connector).

### Fonctionnalités

- **Connexion en direct par `@pseudo` ou URL** : vérification préalable du statut en ligne (`/api/check-live/:uniqueId`) et connexion WebSocket temps réel au salon TikTok Live.
- **Indicateurs clés (KPIs)** : spectateurs actuels et pic d'audience, diamants cumulés et estimation des revenus créateur, total des likes, messages par minute, nouveaux abonnés et partages.
- **Courbes temporelles en direct** : échantillonnage toutes les 10 secondes de l'audience, des messages, des diamants et des likes.
- **Chat & Questions (Q&A)** : flux complet filtrable (Tous, Abonnés, Modérateurs, Suiveurs), recherche instantanée, mise en pause du défilement et panneau dédié aux questions Q&A.
- **Cadeaux & Diamants** : suivi précis des séries (*streaks*) sans double comptabilisation, répartition détaillée par type de cadeau, journal des dons et catalogue du salon.
- **Audience & Classements** : **Top Donateurs**, **Top Likeurs**, **Top Commentateurs**, classement officiel du salon (`roomUser`) et journal d'activité (arrivées, abonnements, partages, battles PK).
- **Métadonnées & Exportation** : fiche du créateur, lien de flux HLS, inspecteur des événements Webcast bruts et export complet de la session en **CSV** ou **JSON**.
- **Interface flexible** : menu latéral rétractable et bascule instantanée entre thème sombre et thème clair.

### Stack technique

- **Backend** : Node.js, Express, `ws` (WebSocket serveur), `tiktok-live-connector` (`v2.5.0`)
- **Frontend** : React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & Dev** : Vite, `tsx`

### Installation et démarrage

#### Prérequis

- Node.js `>= 20`
- npm `>= 10`

#### 1. Installer les dépendances

```bash
npm install
```

#### 2. Configurer les variables d'environnement (optionnel)

Copiez `.env.example` vers `.env` si nécessaire :

```bash
cp .env.example .env
```

Variables optionnelles côté serveur :

- `PORT` : port HTTP/WebSocket du serveur (par défaut `3000`).
- `EULER_SIGN_API_KEY` : clé API Euler Stream optionnelle si vous souhaitez augmenter les limites de requêtes du service de signature.

#### 3. Lancer en développement

```bash
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

#### 4. Compiler pour la production

```bash
npm run build
npm start
```

### Scripts disponibles

| Commande | Description |
| :--- | :--- |
| `npm run dev` | Démarre le serveur Express + Vite + WebSocket sur le port `3000` |
| `npm run build` | Compile le frontend React dans `dist/` |
| `npm start` | Lance le serveur en mode production |
| `npm run lint` | Vérifie le typage TypeScript (`tsc --noEmit`) |

### Endpoints API & WebSocket

- `GET /api/state` : retourne l'état complet de la session en cours.
- `POST /api/connect` : connecte le serveur à un live (`{ "uniqueId": "pseudo", "processInitialData": true }`).
- `POST /api/disconnect` : ferme proprement la connexion TikTok Live active.
- `POST /api/reset-stats` : réinitialise les compteurs et historiques de la session.
- `GET /api/check-live/:uniqueId` : vérifie si un utilisateur TikTok est actuellement en direct.
- `GET /api/export?format=csv|json` : télécharge le rapport de la session en CSV ou JSON.
- `WS /ws` : diffuse en temps réel les événements (`state:sync`, `status:change`, `metrics:update`, `chat:new`, `gift:event`, `activity:new`, `question:new`, `battle:update`, `raw:event`).

---

## Credits / Crédits

Powered by / Propulsé par [zerodytrash/TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector).
