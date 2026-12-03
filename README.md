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
- **Live Games & Detachable Cast Window (`/?mode=cast`)**: Interactive mini-games synced in real time via WebSocket between the dashboard and an independent chromeless Cast/OBS window (supporting Dark, Light, Chroma Key Green, and Transparent backdrops). Includes **9 free community games** (plus **4 optional gift-based games** gated behind a TikTok ban-risk warning) and an offline test console.
- **Room Metadata & Export**: Host profile details, HLS stream URL copy, raw Webcast event inspector, and full session export in **CSV** or **JSON**.
- **Workspace Controls**: Collapsible desktop sidebar menu and instant Dark / Light theme toggle.

### Interactive Live Games

#### 100% Free Community Games (Chat & Likes — Safe)

- **Arena Duel 1vChat (`arena_duel`)**: Graphical 2D fighter arena where the streamer controls an animated character (`A/Z/E/R` or buttons: strike, shield, heal, super hit) against the Chat Titan powered by viewers (`!hit`, `!soin`, `!bouclier`, and likes charging Fury).
- **Dodge Clash (`dodge_clash`)**: 5-lane 2D arcade dodging game where the streamer moves left/right (`← / →`, `1–5`, or lane clicks) to dodge fireballs, bombs, and bolts fired by chatters (`1`–`5`) while grabbing bonus shield stars spawned by likes.
- **Mystery Number (`guess_number`)**: Collective higher/lower guessing game.
- **Culture Quiz (`quiz`)**: Timed A/B/C/D trivia with built-in French questions or custom streamer questions.
- **Like Tug of War (`like_tug`)**: Red (`!rouge`) vs Blue (`!bleu`) tug-of-war pulled by free likes ♥ and chat messages.
- **Word Bomb (`word_bomb`)**: Find a word containing the target syllable before the accelerating fuse explodes.
- **Flash Poll (`poll`)**: Live 2–4 option community voting (`1`–`4`).
- **Giant RPS (`rps`)**: Community majority vote vs streamer secret pick.
- **Community Wheel (`wheel`)**: Free SVG raffle wheel triggered by a chat keyword or open to all chatters.

#### Gift-Based Paid Games (TikTok Ban Risk Warning)

> **Warning**: Gift-triggered games encourage viewers to spend money / send paid TikTok gifts (diamonds). Under TikTok LIVE Community Guidelines (especially rules against paid lotteries, gambling-like mechanics, or aggressive gift solicitation), using these modes may result in stream termination, gifting restrictions, or permanent account bans. Explicit risk acknowledgment is required in the UI before launching them.

- **Gift Boss Raid (`gift_boss`)**: Boss HP bar depleted by diamonds (`1 💎 = 1 damage`).
- **Flash Auction (`gift_auction`)**: Timed highest-gifter crown battle.
- **Gift Goal Race (`gift_goal_race`)**: Multi-lane diamond race matched by gift name keywords.
- **VIP Gift Wheel (`gift_wheel`)**: Weighted raffle wheel proportional to diamonds sent.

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
- `GET /api/games/state`: Returns the current state of the Live Games engine.
- `POST /api/games/action`: Controls mini-games (`select`, `start`, `stop`, `reveal`, `config`, `arena_action`, `dodge_move`, `spin`, `test_chat`, `test_like`, `test_gift`, `reset_scores`).
- `GET /api/export?format=csv|json`: Downloads the session report as CSV or JSON.
- `WS /ws`: Broadcasts real-time events (`state:sync`, `status:change`, `metrics:update`, `chat:new`, `gift:event`, `activity:new`, `question:new`, `battle:update`, `raw:event`, `game:state`).
- **Cast / OBS View**: Open `/?mode=cast` (optional `&bg=chroma|light|transparent|dark`) for a standalone chromeless game overlay synced via WebSocket.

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
- **Jeux Live & Fenêtre Cast détachable (`/?mode=cast`)** : mini-jeux interactifs synchronisés en temps réel par WebSocket vers une fenêtre indépendante sans interface superflue pour le partage d'écran ou OBS (fonds Sombre, Clair, Vert OBS et Transparent). Inclut **9 jeux gratuits** dont 2 jeux graphiques en arène 2D, **4 jeux payants à cadeaux** avec avertissement obligatoire de risque de bannissement TikTok, et un banc d'essai local.
- **Métadonnées & Exportation** : fiche du créateur, lien de flux HLS, inspecteur des événements Webcast bruts et export complet de la session en **CSV** ou **JSON**.
- **Interface flexible** : menu latéral rétractable et bascule instantanée entre thème sombre et thème clair.

### Jeux Live interactifs

#### Jeux 100 % gratuits (Chat & J'aime — Sans risque)

- **Duel d'Arène 1vChat (`arena_duel`)** : jeu de combat 2D graphique où le bonhomme du streamer (`A/Z/E/R` ou boutons : frappe, bouclier, soin, super coup) affronte le Titan du Chat piloté par les spectateurs (`!hit`, `!soin`, `!bouclier` et j'aime pour charger la Fureur).
- **Esquive & Tirs — 5 Couloirs (`dodge_clash`)** : jeu d'arcade 2D où le personnage du streamer se déplace (`← / →`, `1–5` ou clic sur un couloir) pour esquiver les projectiles lancés par le chat (`1` à `5`) et récupérer les étoiles boucliers générées par les j'aime.
- **Nombre Mystère (`guess_number`)** : jeu du plus ou moins collectif.
- **Quiz Culture (`quiz`)** : questions A/B/C/D chronométrées (banque intégrée ou questions personnalisées).
- **Tir à la Corde (`like_tug`)** : duel Équipe Rouge (`!rouge`) vs Équipe Bleu (`!bleu`) tiré par les j'aime ♥ et le chat.
- **Bombe à Mots (`word_bomb`)** : trouver un mot contenant la syllabe affichée avant l'explosion.
- **Sondage Éclair (`poll`)** : vote en direct de 2 à 4 options (`1` à `4`).
- **Chifoumi Géant (`rps`)** : vote majoritaire du chat contre le coup secret du streamer.
- **Roue Communauté (`wheel`)** : tirage au sort gratuit sur mot-clé ou ouvert à tous les commentateurs.

#### Jeux non gratuits basés sur les cadeaux (Risque de bannissement)

> **Avertissement** : ces modes reposent sur l'envoi de cadeaux payants (diamants) et incitent les spectateurs à l'achat. Selon les Règles communautaires de TikTok LIVE (notamment contre les loteries payantes, jeux d'argent ou sollicitations abusives de cadeaux), leur utilisation expose votre compte à une coupure de live, une suspension des cadeaux ou un bannissement définitif. Une case de confirmation explicite doit être cochée avant de les démarrer.

- **Boss Raid Cadeaux (`gift_boss`)** : barre de PV du Boss entamée par les diamants (`1 💎 = 1 dégât`).
- **Enchère Éclair (`gift_auction`)** : duel chronométré pour la 1re place du plus gros donateur.
- **Course aux Cadeaux (`gift_goal_race`)** : course d'objectifs filtrés par nom de cadeau.
- **Roue VIP Cadeaux (`gift_wheel`)** : tirage au sort pondéré par le nombre de diamants envoyés.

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
- `GET /api/games/state` : retourne l'état actuel du moteur de mini-jeux.
- `POST /api/games/action` : pilote les mini-jeux (`select`, `start`, `stop`, `reveal`, `config`, `arena_action`, `dodge_move`, `spin`, `test_chat`, `test_like`, `test_gift`, `reset_scores`).
- `GET /api/export?format=csv|json` : télécharge le rapport de la session en CSV ou JSON.
- `WS /ws` : diffuse en temps réel les événements (`state:sync`, `status:change`, `metrics:update`, `chat:new`, `gift:event`, `activity:new`, `question:new`, `battle:update`, `raw:event`, `game:state`).
- **Vue Cast / OBS** : ouvrez `/?mode=cast` (avec option `&bg=chroma|light|transparent|dark`) pour afficher une fenêtre épurée dédiée à la capture vidéo.

---

## Credits / Crédits

Powered by / Propulsé par [zerodytrash/TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector).
