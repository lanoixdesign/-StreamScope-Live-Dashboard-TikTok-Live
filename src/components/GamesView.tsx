import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Flame,
  Gamepad2,
  Gem,
  Hand,
  Heart,
  HelpCircle,
  ListChecks,
  Maximize2,
  Play,
  RotateCcw,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Square,
  Swords,
  Trophy,
  UserRound,
  Zap,
} from 'lucide-react';
import type { LiveGameState, MiniGameId, RpsChoice } from '../types/tiktok';
import { Avatar } from './Avatar';
import { GameStage } from './GameStage';

interface GameCatalogItem {
  id: MiniGameId;
  title: string;
  subtitle: string;
  interaction: string;
  paid: boolean;
  icon: typeof Gamepad2;
}

const FREE_GAMES: GameCatalogItem[] = [
  {
    id: 'arena_duel',
    title: 'Duel d’Arène 1vChat',
    subtitle: 'Votre bonhomme combat le Titan du Chat',
    interaction: 'Bonhomme & Chat',
    paid: false,
    icon: UserRound,
  },
  {
    id: 'dodge_clash',
    title: 'Esquive & Tirs (5 Couloirs)',
    subtitle: 'Esquivez les tirs lancés par le chat',
    interaction: 'Clavier & Chat 1–5',
    paid: false,
    icon: Zap,
  },
  {
    id: 'guess_number',
    title: 'Nombre Mystère',
    subtitle: 'Plus ou moins collectif',
    interaction: 'Chat (nombres)',
    paid: false,
    icon: Gamepad2,
  },
  {
    id: 'quiz',
    title: 'Quiz Culture',
    subtitle: 'Questions A / B / C / D',
    interaction: 'Chat (A, B, C, D)',
    paid: false,
    icon: HelpCircle,
  },
  {
    id: 'like_tug',
    title: 'Tir à la Corde',
    subtitle: 'Duel Équipe Rouge vs Bleu',
    interaction: 'Likes ♥ & Chat',
    paid: false,
    icon: Swords,
  },
  {
    id: 'word_bomb',
    title: 'Bombe à Mots',
    subtitle: 'Trouver un mot avant explosion',
    interaction: 'Chat (mots)',
    paid: false,
    icon: Flame,
  },
  {
    id: 'poll',
    title: 'Sondage Éclair',
    subtitle: 'Vote en direct de la commu',
    interaction: 'Chat (1 à 4)',
    paid: false,
    icon: ListChecks,
  },
  {
    id: 'rps',
    title: 'Chifoumi Géant',
    subtitle: 'Communauté vs Streamer',
    interaction: 'Chat (pierre/feuille/ciseaux)',
    paid: false,
    icon: Hand,
  },
  {
    id: 'wheel',
    title: 'Roue Communauté',
    subtitle: 'Tirage au sort gratuit',
    interaction: 'Chat (mot-clé)',
    paid: false,
    icon: Sparkles,
  },
];

const PAID_GAMES: GameCatalogItem[] = [
  {
    id: 'gift_boss',
    title: 'Boss Raid Cadeaux',
    subtitle: '1 Diamant = 1 Dégât sur le Boss',
    interaction: 'Cadeaux 💎',
    paid: true,
    icon: Swords,
  },
  {
    id: 'gift_auction',
    title: 'Enchère Éclair',
    subtitle: 'Plus gros donateur = #1 Roi du Live',
    interaction: 'Cadeaux 💎',
    paid: true,
    icon: Crown,
  },
  {
    id: 'gift_goal_race',
    title: 'Course aux Cadeaux',
    subtitle: 'Duel d’objectifs par type de cadeau',
    interaction: 'Cadeaux 💎',
    paid: true,
    icon: Gem,
  },
  {
    id: 'gift_wheel',
    title: 'Roue VIP Cadeaux',
    subtitle: 'Loterie proportionnelle aux diamants',
    interaction: 'Cadeaux 💎',
    paid: true,
    icon: ShieldAlert,
  },
];

const ALL_GAMES = [...FREE_GAMES, ...PAID_GAMES];

export function GamesView({
  gameState,
  onAction,
}: {
  gameState: LiveGameState;
  onAction: (action: string, payload?: any) => Promise<void>;
}) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [copiedCastUrl, setCopiedCastUrl] = useState(false);

  // Explicit risk acknowledgment required before starting paid/gift games
  const [paidRiskAcknowledged, setPaidRiskAcknowledged] = useState(false);

  // Free game config states
  const [guessMax, setGuessMax] = useState<number>(gameState.guessNumber.max || 100);
  const [pollQuestion, setPollQuestion] = useState(gameState.poll.question);
  const [pollOpts, setPollOpts] = useState<string[]>(
    gameState.poll.options.map((o) => o.label)
  );
  const [wheelKeyword, setWheelKeyword] = useState(gameState.wheel.keyword);

  // Custom quiz question form
  const [showCustomQuiz, setShowCustomQuiz] = useState(false);
  const [cqText, setCqText] = useState('');
  const [cqOpts, setCqOpts] = useState(['', '', '', '']);
  const [cqCorrect, setCqCorrect] = useState(0);

  // Paid game config states
  const [bossName, setBossName] = useState(gameState.giftBoss.bossName);
  const [bossMaxHp, setBossMaxHp] = useState<number>(gameState.giftBoss.maxHp || 500);
  const [auctionPrize, setAuctionPrize] = useState(gameState.giftAuction.prizeTitle);
  const [auctionDuration, setAuctionDuration] = useState<number>(
    gameState.giftAuction.durationSec || 60
  );
  const [raceLanes, setRaceLanes] = useState(gameState.giftGoalRace.lanes);

  // Local test inputs (for verifying game & cast window before live)
  const [testNick, setTestNick] = useState('Alex');
  const [testMsg, setTestMsg] = useState('');
  const [testGiftName, setTestGiftName] = useState('Rose');
  const [testGiftDiamonds, setTestGiftDiamonds] = useState(25);

  // Arcade character config states
  const [arenaName, setArenaName] = useState(gameState.arenaDuel.streamer.name);
  const [keyboardEnabled, setKeyboardEnabled] = useState(true);

  const activeMeta =
    ALL_GAMES.find((g) => g.id === gameState.activeGame) || ALL_GAMES[0];
  const isPaidGame = activeMeta.paid;
  const paidLaunchBlocked = isPaidGame && !paidRiskAcknowledged;

  useEffect(() => {
    if (!keyboardEnabled || gameState.phase !== 'active') return;
    if (gameState.activeGame !== 'arena_duel' && gameState.activeGame !== 'dodge_clash') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (gameState.activeGame === 'dodge_clash') {
        if (e.key === 'ArrowLeft' || key === 'q' || key === 'a') {
          e.preventDefault();
          void onAction('dodge_move', { direction: 'left' });
        } else if (e.key === 'ArrowRight' || key === 'd') {
          e.preventDefault();
          void onAction('dodge_move', { direction: 'right' });
        } else if (['1', '2', '3', '4', '5'].includes(key)) {
          e.preventDefault();
          void onAction('dodge_move', { direction: 'lane', lane: Number(key) - 1 });
        }
      } else if (gameState.activeGame === 'arena_duel') {
        if (key === 'a' || key === 'q' || key === '1') {
          e.preventDefault();
          void onAction('arena_action', { move: 'attack' });
        } else if (key === 'z' || key === 'w' || key === '2') {
          e.preventDefault();
          void onAction('arena_action', { move: 'shield' });
        } else if (key === 'e' || key === '3') {
          e.preventDefault();
          void onAction('arena_action', { move: 'heal' });
        } else if (key === 'r' || key === '4' || e.key === ' ') {
          e.preventDefault();
          void onAction('arena_action', { move: 'special' });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardEnabled, gameState.activeGame, gameState.phase, onAction]);

  const castUrl = `${window.location.origin}/?mode=cast`;

  const handleCopyCastUrl = async (chroma = false) => {
    const url = chroma ? `${castUrl}&bg=chroma` : castUrl;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCastUrl(true);
      setTimeout(() => setCopiedCastUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleFullscreenStage = async () => {
    if (!stageContainerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageContainerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen failure
    }
  };

  const handleApplyPoll = async (e: FormEvent) => {
    e.preventDefault();
    await onAction('config', {
      question: pollQuestion,
      options: pollOpts.filter((o) => o.trim().length > 0),
    });
    await onAction('start');
  };

  const handleApplyCustomQuiz = async (e: FormEvent) => {
    e.preventDefault();
    if (!cqText.trim() || cqOpts.some((o) => !o.trim())) return;
    await onAction('config', {
      customQuestion: {
        question: cqText,
        options: cqOpts,
        correctIndex: cqCorrect,
      },
    });
    setShowCustomQuiz(false);
    await onAction('start');
  };

  const handleApplyBoss = async (e: FormEvent) => {
    e.preventDefault();
    if (paidLaunchBlocked) return;
    await onAction('config', { bossName, maxHp: bossMaxHp });
    await onAction('start', { maxHp: bossMaxHp });
  };

  const handleApplyAuction = async (e: FormEvent) => {
    e.preventDefault();
    if (paidLaunchBlocked) return;
    await onAction('config', { prizeTitle: auctionPrize, durationSec: auctionDuration });
    await onAction('start', { durationSec: auctionDuration });
  };

  const handleApplyRace = async (e: FormEvent) => {
    e.preventDefault();
    if (paidLaunchBlocked) return;
    await onAction('config', { lanes: raceLanes });
    await onAction('start');
  };

  const handleTestChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!testMsg.trim()) return;
    await onAction('test_chat', { nickname: testNick, comment: testMsg });
    setTestMsg('');
  };

  const handleTestGift = async (e: FormEvent) => {
    e.preventDefault();
    await onAction('test_gift', {
      nickname: testNick,
      giftName: testGiftName,
      diamonds: testGiftDiamonds,
      repeatCount: 1,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Cast / Detach Controls + Game Catalog */}
      <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Mini-jeux interactifs pour la communauté
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Synchronisés en direct avec la fenêtre Cast · Choisissez un mode gratuit ou à cadeaux
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/?mode=cast"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Détacher la fenêtre (Cast)</span>
            </a>

            <button
              type="button"
              onClick={() => handleCopyCastUrl(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCastUrl ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedCastUrl ? 'Lien copié' : 'Copier lien OBS / Cast'}</span>
            </button>

            <button
              type="button"
              onClick={handleFullscreenStage}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Afficher l'écran de jeu en plein écran"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Plein écran</span>
            </button>
          </div>
        </div>

        {/* 1. Free Games Group */}
        <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Jeux 100 % gratuits (Chat & J&apos;aime · Recommandés)
            </span>
            <span className="text-slate-400">Aucune incitation à l’achat</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {FREE_GAMES.map((g) => {
              const Icon = g.icon;
              const active = gameState.activeGame === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onAction('select', { gameId: g.id })}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    active
                      ? 'border-rose-500 bg-rose-500/10 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-white/[0.07] bg-slate-50/60 dark:bg-white/[0.02] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-4 h-4 ${active ? 'text-rose-500' : 'text-slate-400'}`} />
                    <span className="text-[10px] font-mono text-slate-400">
                      {g.interaction.split(' ')[0]}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold truncate">{g.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {g.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Paid / Gift Games Group + Explicit Ban Warning */}
        <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Jeux non gratuits basés sur les cadeaux (Risque de bannissement TikTok)</span>
            </span>
            <span className="text-slate-400">Interaction : Cadeaux payants (Diamants)</span>
          </div>

          {/* Mandatory TikTok Policy / Ban Warning Banner */}
          <div
            role="alert"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2.5 text-xs text-slate-700 dark:text-slate-200"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  Avertissement important : risque de suspension ou de bannissement définitif
                </p>
                <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                  Ces jeux reposent sur l’envoi de cadeaux payants (diamants) et incitent les
                  spectateurs à l’achat. Les Règles communautaires de TikTok LIVE interdisent ou
                  restreignent strictement les loteries payantes, jeux d’argent, enchères et
                  sollicitations abusives de cadeaux : leur utilisation expose votre compte à une
                  coupure de diffusion, au blocage des revenus ou au bannissement définitif.
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 pt-1 cursor-pointer select-none font-medium text-amber-900 dark:text-amber-200">
              <input
                type="checkbox"
                checked={paidRiskAcknowledged}
                onChange={(e) => setPaidRiskAcknowledged(e.target.checked)}
                className="accent-amber-600"
              />
              <span>
                J’ai compris que ces jeux poussent à l’achat et peuvent entraîner le bannissement de
                mon compte TikTok
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {PAID_GAMES.map((g) => {
              const Icon = g.icon;
              const active = gameState.activeGame === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onAction('select', { gameId: g.id })}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    active
                      ? 'border-amber-500 bg-amber-500/10 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-white/[0.07] bg-slate-50/60 dark:bg-white/[0.02] text-slate-600 dark:text-slate-300 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-4 h-4 ${active ? 'text-amber-500' : 'text-slate-400'}`} />
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                      Payant · Risqué
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold truncate">{g.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {g.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Split: Stage + Streamer Controls (Left) & Leaderboard/Test (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* Live Cast Preview Stage */}
          <div ref={stageContainerRef} className="rounded-xl overflow-hidden">
            <GameStage
              gameState={gameState}
              isCastMode={false}
              onDodgeLaneClick={(lane) =>
                onAction('dodge_move', { direction: 'lane', lane })
              }
            />
          </div>

          {/* Streamer Control Panel for Active Game */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Contrôles du jeu : {activeMeta.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {paidLaunchBlocked
                    ? 'Cochez d’abord l’avertissement de bannissement ci-dessus pour débloquer ce jeu payant.'
                    : 'Les actions sont immédiatement répercutées dans la fenêtre détachée'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {gameState.activeGame === 'wheel' || gameState.activeGame === 'gift_wheel' ? (
                  <>
                    {gameState.activeGame === 'gift_wheel' && (
                      <button
                        type="button"
                        disabled={paidLaunchBlocked}
                        onClick={() => onAction(gameState.phase === 'active' ? 'stop' : 'start')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          {gameState.phase === 'active'
                            ? 'Fermer les entrées'
                            : 'Ouvrir les entrées 💎'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={
                        paidLaunchBlocked ||
                        (gameState.activeGame === 'wheel'
                          ? gameState.wheel.participants.length === 0 || gameState.wheel.spinning
                          : gameState.giftWheel.participants.length === 0 ||
                            gameState.giftWheel.spinning)
                      }
                      onClick={() => onAction('spin')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {(
                          gameState.activeGame === 'wheel'
                            ? gameState.wheel.spinning
                            : gameState.giftWheel.spinning
                        )
                          ? 'Tirage en cours...'
                          : 'Lancer la roue'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onAction(
                          gameState.activeGame === 'gift_wheel' ? 'clear_gift_wheel' : 'clear_wheel'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Vider la roue</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={paidLaunchBlocked}
                      onClick={() =>
                        onAction(
                          'start',
                          gameState.activeGame === 'guess_number' ? { min: 1, max: guessMax } : {}
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {gameState.phase === 'active' ? 'Nouvelle manche' : 'Démarrer la manche'}
                      </span>
                    </button>

                    {(gameState.activeGame === 'quiz' ||
                      gameState.activeGame === 'rps' ||
                      gameState.activeGame === 'guess_number') &&
                      gameState.phase === 'active' && (
                        <button
                          type="button"
                          onClick={() => onAction('reveal')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Révéler la réponse</span>
                        </button>
                      )}

                    {gameState.phase === 'active' && (
                      <button
                        type="button"
                        onClick={() => onAction('stop')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Terminer</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Game-specific settings: FREE */}
            {gameState.activeGame === 'guess_number' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Plage du nombre secret :</span>
                {[100, 500, 1000].map((maxOpt) => (
                  <button
                    key={maxOpt}
                    type="button"
                    onClick={() => {
                      setGuessMax(maxOpt);
                      onAction('config', { min: 1, max: maxOpt });
                    }}
                    className={`px-2.5 py-1 rounded-md font-mono cursor-pointer ${
                      guessMax === maxOpt
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    1 – {maxOpt}
                  </button>
                ))}
              </div>
            )}

            {gameState.activeGame === 'quiz' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-3">
                <button
                  type="button"
                  onClick={() => setShowCustomQuiz((s) => !s)}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  {showCustomQuiz
                    ? 'Masquer le formulaire personnalisé'
                    : '+ Poser une question personnalisée'}
                </button>

                {showCustomQuiz && (
                  <form onSubmit={handleApplyCustomQuiz} className="space-y-3 pt-1">
                    <input
                      type="text"
                      value={cqText}
                      onChange={(e) => setCqText(e.target.value)}
                      placeholder="Votre question pour le chat..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {cqOpts.map((val, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="cqCorrect"
                            checked={cqCorrect === idx}
                            onChange={() => setCqCorrect(idx)}
                            title="Bonne réponse"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => {
                              const next = [...cqOpts];
                              next[idx] = e.target.value;
                              setCqOpts(next);
                            }}
                            placeholder={`Réponse ${['A', 'B', 'C', 'D'][idx]}`}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                    >
                      Lancer cette question
                    </button>
                  </form>
                )}
              </div>
            )}

            {gameState.activeGame === 'poll' && (
              <form
                onSubmit={handleApplyPoll}
                className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-3"
              >
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Question du sondage..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pollOpts.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const next = [...pollOpts];
                        next[idx] = e.target.value;
                        setPollOpts(next);
                      }}
                      placeholder={`Option ${idx + 1}`}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {pollOpts.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setPollOpts([...pollOpts, `Option ${pollOpts.length + 1}`])}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      + Ajouter une option
                    </button>
                  )}
                  <button
                    type="submit"
                    className="ml-auto px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                  >
                    Appliquer et lancer le sondage
                  </button>
                </div>
              </form>
            )}

            {gameState.activeGame === 'rps' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Votre coup secret (avant révélation) :
                </span>
                {(['pierre', 'feuille', 'ciseaux'] as RpsChoice[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onAction('streamer_rps', { choice: c })}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] capitalize cursor-pointer"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {gameState.activeGame === 'wheel' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Mot-clé d&apos;inscription :
                  </span>
                  <input
                    type="text"
                    value={wheelKeyword}
                    onChange={(e) => setWheelKeyword(e.target.value)}
                    className="w-24 px-2 py-1 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 font-mono text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => onAction('config', { keyword: wheelKeyword })}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    OK
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer ml-auto">
                  <input
                    type="checkbox"
                    checked={gameState.wheel.openToAllChatters}
                    onChange={(e) =>
                      onAction('config', { openToAllChatters: e.target.checked })
                    }
                    className="accent-rose-600"
                  />
                  <span>Inscrire tout le monde automatiquement</span>
                </label>
              </div>
            )}

            {gameState.activeGame === 'arena_duel' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={gameState.phase !== 'active'}
                    onClick={() => onAction('arena_action', { move: 'attack' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>Frapper [A]</span>
                  </button>
                  <button
                    type="button"
                    disabled={gameState.phase !== 'active'}
                    onClick={() => onAction('arena_action', { move: 'shield' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-500/40 text-sky-600 dark:text-sky-400 font-semibold hover:bg-sky-500/10 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Bouclier [Z]</span>
                  </button>
                  <button
                    type="button"
                    disabled={gameState.phase !== 'active'}
                    onClick={() => onAction('arena_action', { move: 'heal' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-500/10 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Soin [E]</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      gameState.phase !== 'active' || gameState.arenaDuel.streamer.energy < 100
                    }
                    onClick={() => onAction('arena_action', { move: 'special' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Super Coup ({gameState.arenaDuel.streamer.energy}%) [R]</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Nom du héros :</span>
                    <input
                      type="text"
                      value={arenaName}
                      onChange={(e) => setArenaName(e.target.value)}
                      className="w-28 px-2 py-1 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => onAction('config', { streamerName: arenaName })}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      OK
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500 dark:text-slate-400">PV Titan :</span>
                    {[120, 160, 240].map((hp) => (
                      <button
                        key={hp}
                        type="button"
                        onClick={() => onAction('config', { chatMaxHp: hp })}
                        className={`px-2 py-1 rounded font-mono cursor-pointer ${
                          gameState.arenaDuel.chatBoss.maxHp === hp
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                            : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {hp}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-1.5 ml-auto cursor-pointer">
                    <input
                      type="checkbox"
                      checked={keyboardEnabled}
                      onChange={(e) => setKeyboardEnabled(e.target.checked)}
                      className="accent-rose-600"
                    />
                    <span>Touches clavier (A/Z/E/R)</span>
                  </label>
                </div>
              </div>
            )}

            {gameState.activeGame === 'dodge_clash' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={gameState.phase !== 'active'}
                    onClick={() => onAction('dodge_move', { direction: 'left' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Gauche [←]</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4].map((laneIdx) => (
                      <button
                        key={laneIdx}
                        type="button"
                        disabled={gameState.phase !== 'active'}
                        onClick={() =>
                          onAction('dodge_move', { direction: 'lane', lane: laneIdx })
                        }
                        className={`w-8 h-8 rounded-lg font-mono font-bold transition-colors cursor-pointer disabled:opacity-45 ${
                          gameState.dodgeClash.streamerLane === laneIdx
                            ? 'bg-rose-600 text-white'
                            : 'border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                        }`}
                      >
                        {laneIdx + 1}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={gameState.phase !== 'active'}
                    onClick={() => onAction('dodge_move', { direction: 'right' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Droite [→]</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <span className="text-slate-500 dark:text-slate-400">Durée :</span>
                  {[30, 45, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onAction('config', { durationSec: sec })}
                      className={`px-2 py-1 rounded font-mono cursor-pointer ${
                        gameState.dodgeClash.durationSec === sec
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                          : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                  <label className="inline-flex items-center gap-1.5 ml-auto cursor-pointer">
                    <input
                      type="checkbox"
                      checked={keyboardEnabled}
                      onChange={(e) => setKeyboardEnabled(e.target.checked)}
                      className="accent-rose-600"
                    />
                    <span>Touches clavier (← / → ou 1–5)</span>
                  </label>
                </div>
              </div>
            )}

            {/* Game-specific settings: PAID */}
            {gameState.activeGame === 'gift_boss' && (
              <form
                onSubmit={handleApplyBoss}
                className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-3 text-xs"
              >
                <input
                  type="text"
                  value={bossName}
                  onChange={(e) => setBossName(e.target.value)}
                  placeholder="Nom du Boss"
                  className="w-44 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                />
                <span className="text-slate-500 dark:text-slate-400">PV du Boss :</span>
                {[250, 500, 1000, 5000].map((hp) => (
                  <button
                    key={hp}
                    type="button"
                    onClick={() => {
                      setBossMaxHp(hp);
                      onAction('config', { bossName, maxHp: hp });
                    }}
                    className={`px-2.5 py-1 rounded-md font-mono cursor-pointer tabular-nums ${
                      bossMaxHp === hp
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {hp} 💎
                  </button>
                ))}
                <button
                  type="submit"
                  disabled={paidLaunchBlocked}
                  className="ml-auto px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Appliquer
                </button>
              </form>
            )}

            {gameState.activeGame === 'gift_auction' && (
              <form
                onSubmit={handleApplyAuction}
                className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-3 text-xs"
              >
                <input
                  type="text"
                  value={auctionPrize}
                  onChange={(e) => setAuctionPrize(e.target.value)}
                  placeholder="Lot ou défi en jeu..."
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                />
                {[30, 60, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setAuctionDuration(sec);
                      onAction('config', { prizeTitle: auctionPrize, durationSec: sec });
                    }}
                    className={`px-2.5 py-1 rounded-md font-mono cursor-pointer tabular-nums ${
                      auctionDuration === sec
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
                <button
                  type="submit"
                  disabled={paidLaunchBlocked}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Appliquer et lancer
                </button>
              </form>
            )}

            {gameState.activeGame === 'gift_goal_race' && (
              <form
                onSubmit={handleApplyRace}
                className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-2.5 text-xs"
              >
                <div className="text-slate-500 dark:text-slate-400">
                  Camps de la course (nom du camp, mot-clé du cadeau ou <span className="font-mono">*</span>, objectif en diamants) :
                </div>
                {raceLanes.map((lane, idx) => (
                  <div key={lane.id} className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={lane.label}
                      onChange={(e) => {
                        const next = [...raceLanes];
                        next[idx] = { ...lane, label: e.target.value };
                        setRaceLanes(next);
                      }}
                      placeholder="Nom du camp"
                      className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={lane.giftKeyword}
                      onChange={(e) => {
                        const next = [...raceLanes];
                        next[idx] = { ...lane, giftKeyword: e.target.value };
                        setRaceLanes(next);
                      }}
                      placeholder="Ex: rose ou *"
                      className="col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 font-mono text-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      min={5}
                      value={lane.targetDiamonds}
                      onChange={(e) => {
                        const next = [...raceLanes];
                        next[idx] = { ...lane, targetDiamonds: Number(e.target.value) || 50 };
                        setRaceLanes(next);
                      }}
                      className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 font-mono text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  disabled={paidLaunchBlocked}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Appliquer et démarrer la course
                </button>
              </form>
            )}

            {gameState.activeGame === 'gift_wheel' && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Minimum requis :</span>
                {[1, 5, 10, 50].map((minD) => (
                  <button
                    key={minD}
                    type="button"
                    onClick={() => onAction('config', { minDiamonds: minD })}
                    className={`px-2.5 py-1 rounded-md font-mono cursor-pointer tabular-nums ${
                      gameState.giftWheel.minDiamonds === minD
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {minD} 💎
                  </button>
                ))}
                <label className="inline-flex items-center gap-2 cursor-pointer ml-auto">
                  <input
                    type="checkbox"
                    checked={gameState.giftWheel.ticketPerDiamond}
                    onChange={(e) =>
                      onAction('config', { ticketPerDiamond: e.target.checked })
                    }
                    className="accent-amber-600"
                  />
                  <span>1 diamant = 1 ticket (proportionnel)</span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Scoreboard and Test Console */}
        <div className="space-y-6">
          {/* Scoreboard */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[320px]">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Classement des joueurs
                </h3>
              </div>
              {gameState.scoreboard.length > 0 && (
                <button
                  type="button"
                  onClick={() => onAction('reset_scores')}
                  className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  Réinitialiser
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
              {gameState.scoreboard.length === 0 ? (
                <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Les joueurs gagnent des points au fil des manches lancées dans cette session.
                </div>
              ) : (
                gameState.scoreboard.map((entry, idx) => (
                  <div
                    key={entry.userId + entry.uniqueId}
                    className="px-5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono text-slate-400 w-5 tabular-nums">
                        {idx + 1}.
                      </span>
                      <Avatar src={entry.avatarUrl} alt={entry.uniqueId} size="xs" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                          {entry.nickname}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {entry.wins} victoire{entry.wins > 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-amber-500 tabular-nums shrink-0">
                      {entry.points} pts
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Local Test Console (for testing Cast & OBS before going live) */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Banc d&apos;essai (avant le live)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isPaidGame
                  ? 'Simulez un envoi de cadeau pour tester votre fenêtre Cast ou OBS'
                  : 'Simulez un message ou un like pour tester votre fenêtre Cast ou OBS'}
              </p>
            </div>

            {isPaidGame ? (
              <form onSubmit={handleTestGift} className="space-y-2.5">
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={testNick}
                    onChange={(e) => setTestNick(e.target.value)}
                    placeholder="Pseudo"
                    className="col-span-4 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={testGiftName}
                    onChange={(e) => setTestGiftName(e.target.value)}
                    placeholder="Cadeau (Rose, TikTok...)"
                    className="col-span-5 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={testGiftDiamonds}
                    onChange={(e) => setTestGiftDiamonds(Math.max(1, Number(e.target.value) || 1))}
                    className="col-span-3 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 font-mono text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                >
                  <Gem className="w-3 h-3" />
                  <span>Simuler {testGiftDiamonds} 💎 ({testGiftName})</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleTestChat} className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={testNick}
                    onChange={(e) => setTestNick(e.target.value)}
                    placeholder="Pseudo"
                    className="w-28 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={testMsg}
                    onChange={(e) => setTestMsg(e.target.value)}
                    placeholder="Ex: 42, A, !rouge, !go, pierre..."
                    className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Envoyer message test</span>
                  </button>

                  {gameState.activeGame === 'like_tug' && (
                    <button
                      type="button"
                      onClick={() => onAction('test_like', { nickname: testNick, count: 15 })}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      +15 likes test ♥
                    </button>
                  )}

                  {gameState.activeGame === 'arena_duel' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onAction('test_chat', { nickname: testNick, comment: '!hit' })
                        }
                        className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        !hit test
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAction('test_chat', { nickname: testNick, comment: '!soin' })
                        }
                        className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                      >
                        !soin test
                      </button>
                    </>
                  )}

                  {gameState.activeGame === 'dodge_clash' && (
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((laneNum) => (
                        <button
                          key={laneNum}
                          type="button"
                          onClick={() =>
                            onAction('test_chat', {
                              nickname: testNick,
                              comment: String(laneNum),
                            })
                          }
                          className="px-2 py-1 text-xs font-mono rounded border border-amber-500/35 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                        >
                          Tir {laneNum}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
