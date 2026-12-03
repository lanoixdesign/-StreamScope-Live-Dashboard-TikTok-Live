import { useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Flame,
  Gamepad2,
  Hand,
  HelpCircle,
  ListChecks,
  Maximize2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Swords,
  Trophy,
} from 'lucide-react';
import type { LiveGameState, MiniGameId, RpsChoice } from '../types/tiktok';
import { Avatar } from './Avatar';
import { GameStage } from './GameStage';

const GAMES_CATALOG: {
  id: MiniGameId;
  title: string;
  subtitle: string;
  interaction: string;
  icon: typeof Gamepad2;
}[] = [
  {
    id: 'guess_number',
    title: 'Nombre Mystère',
    subtitle: 'Plus ou moins collectif',
    interaction: 'Chat (nombres)',
    icon: Gamepad2,
  },
  {
    id: 'quiz',
    title: 'Quiz Culture',
    subtitle: 'Questions A / B / C / D',
    interaction: 'Chat (A, B, C, D)',
    icon: HelpCircle,
  },
  {
    id: 'like_tug',
    title: 'Tir à la Corde',
    subtitle: 'Duel Équipe Rouge vs Bleu',
    interaction: 'Likes ♥ & Chat',
    icon: Swords,
  },
  {
    id: 'word_bomb',
    title: 'Bombe à Mots',
    subtitle: 'Trouver un mot avant explosion',
    interaction: 'Chat (mots)',
    icon: Flame,
  },
  {
    id: 'poll',
    title: 'Sondage Éclair',
    subtitle: 'Vote en direct de la commu',
    interaction: 'Chat (1 à 4)',
    icon: ListChecks,
  },
  {
    id: 'rps',
    title: 'Chifoumi Géant',
    subtitle: 'Communauté vs Streamer',
    interaction: 'Chat (pierre/feuille/ciseaux)',
    icon: Hand,
  },
  {
    id: 'wheel',
    title: 'Roue Communauté',
    subtitle: 'Tirage au sort gratuit',
    interaction: 'Chat (mot-clé)',
    icon: Sparkles,
  },
];

export function GamesView({
  gameState,
  onAction,
}: {
  gameState: LiveGameState;
  onAction: (action: string, payload?: any) => Promise<void>;
}) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [copiedCastUrl, setCopiedCastUrl] = useState(false);

  // Game config states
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

  // Manual test inputs (for verifying game & cast window before live)
  const [testNick, setTestNick] = useState('Alex');
  const [testMsg, setTestMsg] = useState('');

  const activeMeta =
    GAMES_CATALOG.find((g) => g.id === gameState.activeGame) || GAMES_CATALOG[0];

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

  const handleTestChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!testMsg.trim()) return;
    await onAction('test_chat', { nickname: testNick, comment: testMsg });
    setTestMsg('');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Cast / Detach Controls + Game Selector */}
      <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Mini-jeux interactifs pour la communauté
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              100 % gratuits (basés uniquement sur le chat et les j&apos;aime) · Synchronisés en direct avec la fenêtre Cast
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
              {copiedCastUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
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

        {/* 7 Mini-Games Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
          {GAMES_CATALOG.map((g) => {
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
      </section>

      {/* Main Split: Stage + Streamer Controls (Left) & Rules/Leaderboard/Test (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* Live Cast Preview Stage */}
          <div ref={stageContainerRef} className="rounded-xl overflow-hidden">
            <GameStage gameState={gameState} isCastMode={false} />
          </div>

          {/* Streamer Control Panel for Active Game */}
          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Contrôles du jeu : {activeMeta.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Les actions sont immédiatement répercutées dans la fenêtre détachée
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {gameState.activeGame === 'wheel' ? (
                  <>
                    <button
                      type="button"
                      disabled={gameState.wheel.participants.length === 0 || gameState.wheel.spinning}
                      onClick={() => onAction('spin')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{gameState.wheel.spinning ? 'Tirage en cours...' : 'Lancer la roue'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAction('clear_wheel')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Vider la roue</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onAction(
                          'start',
                          gameState.activeGame === 'guess_number' ? { min: 1, max: guessMax } : {}
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Révéler la réponse</span>
                        </button>
                      )}

                    {gameState.phase === 'active' && (
                      <button
                        type="button"
                        onClick={() => onAction('stop')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Terminer</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Game-specific settings */}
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
                  {showCustomQuiz ? 'Masquer le formulaire personnalisé' : '+ Poser une question personnalisée'}
                </button>

                {showCustomQuiz && (
                  <form onSubmit={handleApplyCustomQuiz} className="space-y-3 pt-1">
                    <input
                      type="text"
                      value={cqText}
                      onChange={(e) => setCqText(e.target.value)}
                      placeholder="Votre question pour le chat..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60"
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
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60"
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
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60"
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
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60"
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
                  <span className="text-slate-500 dark:text-slate-400">Mot-clé d&apos;inscription :</span>
                  <input
                    type="text"
                    value={wheelKeyword}
                    onChange={(e) => setWheelKeyword(e.target.value)}
                    className="w-24 px-2 py-1 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 font-mono"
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
          </div>
        </div>

        {/* Right Column: Rules, Scoreboard, and Test Input */}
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
                  Les spectateurs gagnent des points gratuitement en jouant dans le chat.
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
                Simulez un message ou un like pour tester votre fenêtre Cast ou OBS
              </p>
            </div>

            <form onSubmit={handleTestChat} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testNick}
                  onChange={(e) => setTestNick(e.target.value)}
                  placeholder="Pseudo"
                  className="w-28 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60"
                />
                <input
                  type="text"
                  value={testMsg}
                  onChange={(e) => setTestMsg(e.target.value)}
                  placeholder="Ex: 42, A, !rouge, !go, pierre..."
                  className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60"
                />
              </div>
              <div className="flex items-center gap-2">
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
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
