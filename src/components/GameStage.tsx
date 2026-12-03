import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gem,
  HelpCircle,
  ShieldAlert,
  Sparkles,
  Swords,
  Timer,
  Trophy,
} from 'lucide-react';
import type { LiveGameState, RpsChoice } from '../types/tiktok';
import { Avatar } from './Avatar';
import { ArenaDuelStage, DodgeClashStage } from './ArcadeCharacterStages';

export type CastBackdrop = 'dark' | 'light' | 'chroma' | 'transparent';

const WHEEL_COLORS = [
  '#FE2C55',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#6366F1',
  '#EC4899',
  '#14B8A6',
  '#8B5CF6',
];

const RPS_LABELS: Record<RpsChoice, { label: string; emoji: string }> = {
  pierre: { label: 'Pierre', emoji: '🪨' },
  feuille: { label: 'Feuille', emoji: '📄' },
  ciseaux: { label: 'Ciseaux', emoji: '✂️' },
};

function useCountdownSeconds(endsAt: number | null): number {
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    if (!endsAt) {
      setSecs(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecs(rem);
    };
    update();
    const id = window.setInterval(update, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return secs;
}

export function GameStage({
  gameState,
  isCastMode = false,
  backdrop = 'dark',
  onDodgeLaneClick,
}: {
  gameState: LiveGameState;
  isCastMode?: boolean;
  backdrop?: CastBackdrop;
  onDodgeLaneClick?: (lane: number) => void;
}) {
  const isPaidGame = gameState.activeGame.startsWith('gift_');

  const activeEndsAt =
    gameState.activeGame === 'quiz'
      ? gameState.quiz.endsAt
      : gameState.activeGame === 'like_tug'
      ? gameState.likeTug.endsAt
      : gameState.activeGame === 'word_bomb'
      ? gameState.wordBomb.endsAt
      : gameState.activeGame === 'poll'
      ? gameState.poll.endsAt
      : gameState.activeGame === 'rps'
      ? gameState.rps.endsAt
      : gameState.activeGame === 'dodge_clash'
      ? gameState.dodgeClash.endsAt
      : gameState.activeGame === 'gift_auction'
      ? gameState.giftAuction.endsAt
      : null;

  const remainingSec = useCountdownSeconds(activeEndsAt);

  const stageSurfaceClass = useMemo(() => {
    if (!isCastMode) {
      return 'bg-slate-950 text-white border border-slate-800 dark:border-white/[0.08]';
    }
    if (backdrop === 'chroma') return 'bg-[#00FF00] text-slate-950';
    if (backdrop === 'transparent') return 'bg-transparent text-white';
    if (backdrop === 'light') return 'bg-slate-50 text-slate-900';
    return 'bg-[#0B0F17] text-white';
  }, [isCastMode, backdrop]);

  const cardSurface =
    backdrop === 'light' && isCastMode
      ? 'bg-white border-slate-200 text-slate-900'
      : 'bg-[#131A26]/95 border-white/10 text-white';

  const mutedText =
    backdrop === 'light' && isCastMode ? 'text-slate-500' : 'text-slate-400';

  const phaseLabel =
    gameState.phase === 'active'
      ? 'Manche en cours'
      : gameState.phase === 'reveal'
      ? 'Révélation'
      : gameState.phase === 'finished'
      ? 'Manche terminée'
      : 'En attente de lancement';

  return (
    <div
      className={`rounded-xl ${stageSurfaceClass} ${
        isCastMode ? 'min-h-screen w-full p-6 sm:p-10 flex flex-col justify-center' : 'p-6 min-h-[460px] flex flex-col justify-between'
      }`}
    >
      <div
        className={`w-full mx-auto ${
          isCastMode ? 'max-w-4xl rounded-2xl border p-6 sm:p-8 shadow-2xl ' + cardSurface : ''
        }`}
      >
        {/* Top Stage Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span
              className={`text-xs font-mono uppercase tracking-wider font-semibold ${
                isPaidGame ? 'text-amber-400' : 'text-rose-500'
              }`}
            >
              {isPaidGame
                ? 'Jeu à Cadeaux (Payant) · Risque de sanction TikTok'
                : 'Jeu Communautaire · 100 % Gratuit'}
            </span>
            <span className={`text-xs ${mutedText}`}>·</span>
            <span className={`text-xs font-medium ${mutedText}`}>
              {phaseLabel}
              {gameState.roundNumber > 0 ? ` · Manche #${gameState.roundNumber}` : ''}
            </span>
          </div>

          {activeEndsAt && gameState.phase === 'active' && (
            <div className="flex items-center gap-1.5 font-mono text-lg font-bold text-amber-400 tabular-nums">
              <Timer className="w-4 h-4" />
              <span>{remainingSec}s</span>
            </div>
          )}
        </div>

        {/* Game Body */}
        <div className="py-6">
          {/* 1. GUESS NUMBER */}
          {gameState.activeGame === 'guess_number' && (
            <GuessNumberStage game={gameState.guessNumber} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 2. QUIZ */}
          {gameState.activeGame === 'quiz' && (
            <QuizStage quiz={gameState.quiz} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 3. LIKE TUG OF WAR */}
          {gameState.activeGame === 'like_tug' && (
            <LikeTugStage tug={gameState.likeTug} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 4. WORD BOMB */}
          {gameState.activeGame === 'word_bomb' && (
            <WordBombStage
              bomb={gameState.wordBomb}
              phase={gameState.phase}
              remainingSec={remainingSec}
              mutedText={mutedText}
            />
          )}

          {/* 5. POLL */}
          {gameState.activeGame === 'poll' && (
            <PollStage poll={gameState.poll} mutedText={mutedText} />
          )}

          {/* 6. RPS */}
          {gameState.activeGame === 'rps' && (
            <RpsStage rps={gameState.rps} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 7. WHEEL */}
          {gameState.activeGame === 'wheel' && (
            <WheelStage wheel={gameState.wheel} mutedText={mutedText} />
          )}

          {/* 7b. ARENA DUEL (CHARACTER 1vCHAT) */}
          {gameState.activeGame === 'arena_duel' && (
            <ArenaDuelStage
              arena={gameState.arenaDuel}
              phase={gameState.phase}
              mutedText={mutedText}
            />
          )}

          {/* 7c. DODGE CLASH (5-LANE CHARACTER ARCADE) */}
          {gameState.activeGame === 'dodge_clash' && (
            <DodgeClashStage
              dodge={gameState.dodgeClash}
              phase={gameState.phase}
              mutedText={mutedText}
              onLaneClick={isCastMode ? undefined : onDodgeLaneClick}
            />
          )}

          {/* 8. GIFT BOSS RAID (PAID) */}
          {gameState.activeGame === 'gift_boss' && (
            <GiftBossStage boss={gameState.giftBoss} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 9. GIFT AUCTION (PAID) */}
          {gameState.activeGame === 'gift_auction' && (
            <GiftAuctionStage auction={gameState.giftAuction} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 10. GIFT GOAL RACE (PAID) */}
          {gameState.activeGame === 'gift_goal_race' && (
            <GiftGoalRaceStage race={gameState.giftGoalRace} phase={gameState.phase} mutedText={mutedText} />
          )}

          {/* 11. GIFT VIP WHEEL (PAID) */}
          {gameState.activeGame === 'gift_wheel' && (
            <GiftWheelStage wheel={gameState.giftWheel} phase={gameState.phase} mutedText={mutedText} />
          )}
        </div>

        {isPaidGame && (
          <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] text-amber-300/90 text-center">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Mode incitatif aux cadeaux (achats facultatifs · réservé aux majeurs · risque de modération TikTok).
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function GuessNumberStage({
  game,
  phase,
  mutedText,
}: {
  game: LiveGameState['guessNumber'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-display font-bold">
          Nombre Mystère ({game.min} – {game.max})
        </h2>
        <p className={`text-sm ${mutedText}`}>
          Écrivez un nombre dans le chat pour deviner le chiffre secret !
        </p>
      </div>

      {game.winner ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <Trophy className="w-5 h-5" />
            <span>Bonne réponse trouvée !</span>
          </div>
          <div className="text-5xl font-mono font-bold text-white tabular-nums">
            {game.winner.value}
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <Avatar src={game.winner.avatarUrl} alt={game.winner.uniqueId} size="sm" />
            <span className="font-semibold text-base">{game.winner.nickname}</span>
            <span className={`text-xs ${mutedText}`}>@{game.winner.uniqueId}</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
            <div className={`text-xs ${mutedText}`}>Borne min</div>
            <div className="text-3xl font-mono font-bold mt-1 tabular-nums">{game.hintLow}</div>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-center">
            {phase === 'finished' && game.revealedTarget !== null ? (
              <>
                <div className="text-xs text-rose-300">Réponse</div>
                <div className="text-4xl font-mono font-bold text-white mt-1 tabular-nums">
                  {game.revealedTarget}
                </div>
              </>
            ) : game.lastGuess ? (
              <>
                <div className="text-xs text-rose-300 truncate">
                  {game.lastGuess.nickname} a tenté {game.lastGuess.value}
                </div>
                <div className="flex items-center justify-center gap-2 text-xl font-bold text-white mt-1.5">
                  {game.lastGuess.direction === 'higher' ? (
                    <>
                      <ArrowUp className="w-6 h-6 text-sky-400" />
                      <span className="text-sky-400">C&apos;est plus !</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-6 h-6 text-amber-400" />
                      <span className="text-amber-400">C&apos;est moins !</span>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="text-xs text-rose-300">Nombre secret</div>
                <div className="text-4xl font-mono font-bold text-white mt-1">?</div>
              </>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
            <div className={`text-xs ${mutedText}`}>Borne max</div>
            <div className="text-3xl font-mono font-bold mt-1 tabular-nums">{game.hintHigh}</div>
          </div>
        </div>
      )}

      {game.recentGuesses.length > 0 && (
        <div className="pt-2">
          <div className={`text-xs mb-2 ${mutedText}`}>
            Dernières tentatives ({game.attempts} essais)
          </div>
          <div className="flex flex-wrap gap-2">
            {game.recentGuesses.slice(0, 8).map((g) => (
              <div
                key={g.id}
                className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-xs font-mono tabular-nums"
              >
                <span className="text-slate-300 mr-1.5">{g.nickname}</span>
                <span className="font-bold text-white">{g.value}</span>
                <span className="ml-1 text-slate-400">
                  {g.direction === 'higher' ? '▲' : g.direction === 'lower' ? '▼' : '✓'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function QuizStage({
  quiz,
  phase,
  mutedText,
}: {
  quiz: LiveGameState['quiz'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  const letters = ['A', 'B', 'C', 'D'];
  const totalVotes = Math.max(1, quiz.totalAnswers);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 text-xs text-sky-400 font-medium mb-2">
          <HelpCircle className="w-4 h-4" />
          <span>{quiz.category}</span>
          <span className={mutedText}>· Tapez A, B, C ou D dans le chat</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-display font-bold leading-snug text-balance">
          {quiz.question}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {quiz.options.map((opt, idx) => {
          const votes = quiz.voteCounts[idx] || 0;
          const pct = quiz.totalAnswers > 0 ? Math.round((votes / totalVotes) * 100) : 0;
          const isRevealed = phase === 'reveal' || phase === 'finished';
          const isCorrect = isRevealed && quiz.correctIndex === idx;
          const isDimmed = isRevealed && quiz.correctIndex !== null && quiz.correctIndex !== idx;

          return (
            <div
              key={idx}
              className={`relative overflow-hidden rounded-xl border p-4 transition-all ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/15'
                  : isDimmed
                  ? 'border-white/5 bg-white/[0.02] opacity-55'
                  : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                  isCorrect ? 'bg-emerald-500/20' : 'bg-sky-500/15'
                }`}
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono font-bold text-sm shrink-0 ${
                      isCorrect
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/10 text-white'
                    }`}
                  >
                    {letters[idx]}
                  </span>
                  <span className="font-medium text-sm sm:text-base truncate">{opt}</span>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                  {pct}% ({votes})
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {(phase === 'reveal' || phase === 'finished') && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-emerald-300 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>{quiz.correctCount} bonnes réponses</span>
          </div>
          {quiz.firstSolver ? (
            <div className="flex items-center gap-2 text-xs">
              <span className={mutedText}>Plus rapide :</span>
              <Avatar src={quiz.firstSolver.avatarUrl} alt={quiz.firstSolver.uniqueId} size="xs" />
              <span className="font-semibold text-white">{quiz.firstSolver.nickname}</span>
              <span className="font-mono text-amber-400">+25 pts</span>
            </div>
          ) : (
            <span className={`text-xs ${mutedText}`}>Aucun gagnant sur cette question</span>
          )}
        </div>
      )}
    </div>
  );
}

function LikeTugStage({
  tug,
  phase,
  mutedText,
}: {
  tug: LiveGameState['likeTug'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  const total = tug.redScore + tug.blueScore;
  const redPct = total === 0 ? 50 : Math.round((tug.redScore / total) * 100);
  const clampedRed = Math.max(8, Math.min(92, redPct));

  return (
    <div className="space-y-6">
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl sm:text-3xl font-display font-bold">
          Tir à la Corde : Rouge vs Bleu
        </h2>
        <p className={`text-sm ${mutedText}`}>
          Tapez <span className="font-mono text-rose-400">!rouge</span> ou{' '}
          <span className="font-mono text-sky-400">!bleu</span> puis envoyez des J&apos;aime ♥ ou messages !
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-center">
          <div className="text-xs font-semibold text-rose-400 uppercase tracking-wide">
            Équipe Rouge ({tug.redMembers} joueurs)
          </div>
          <div className="text-4xl font-mono font-bold text-white mt-1 tabular-nums">
            {tug.redScore.toLocaleString('fr-FR')}
          </div>
          {tug.redMvp && (
            <div className="text-xs text-rose-300 mt-1.5 truncate">
              MVP : {tug.redMvp.nickname} ({tug.redMvp.score})
            </div>
          )}
        </div>

        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-center">
          <div className="text-xs font-semibold text-sky-400 uppercase tracking-wide">
            Équipe Bleu ({tug.blueMembers} joueurs)
          </div>
          <div className="text-4xl font-mono font-bold text-white mt-1 tabular-nums">
            {tug.blueScore.toLocaleString('fr-FR')}
          </div>
          {tug.blueMvp && (
            <div className="text-xs text-sky-300 mt-1.5 truncate">
              MVP : {tug.blueMvp.nickname} ({tug.blueMvp.score})
            </div>
          )}
        </div>
      </div>

      {/* Tug Bar */}
      <div className="space-y-2">
        <div className="relative h-7 rounded-full overflow-hidden bg-sky-500 border border-white/15 flex">
          <div
            className="h-full bg-rose-500 transition-all duration-300"
            style={{ width: `${clampedRed}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-1 bg-white shadow"
            style={{ left: `calc(${clampedRed}% - 2px)` }}
          />
        </div>
        <div className="flex justify-between text-xs font-mono tabular-nums">
          <span className="text-rose-400">{redPct}%</span>
          <span className="text-sky-400">{100 - redPct}%</span>
        </div>
      </div>

      {phase === 'finished' && tug.winnerTeam && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center font-display font-bold text-lg text-amber-300">
          {tug.winnerTeam === 'draw'
            ? 'Égalité parfaite entre les deux équipes !'
            : tug.winnerTeam === 'red'
            ? 'Victoire de l’Équipe Rouge !'
            : 'Victoire de l’Équipe Bleu !'}
        </div>
      )}
    </div>
  );
}

function WordBombStage({
  bomb,
  phase,
  remainingSec,
  mutedText,
}: {
  bomb: LiveGameState['wordBomb'];
  phase: LiveGameState['phase'];
  remainingSec: number;
  mutedText: string;
}) {
  return (
    <div className="space-y-6 text-center">
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-display font-bold">Bombe à Mots</h2>
        <p className={`text-sm ${mutedText}`}>
          Écrivez un mot dans le chat contenant ces lettres avant la fin du compte à rebours !
        </p>
      </div>

      <div className="flex flex-col items-center justify-center py-4">
        <div
          className={`inline-flex items-center justify-center px-10 py-6 rounded-2xl border-2 ${
            phase === 'finished'
              ? 'border-rose-600 bg-rose-600/20'
              : remainingSec <= 5 && phase === 'active'
              ? 'border-amber-500 bg-amber-500/15'
              : 'border-white/15 bg-white/[0.04]'
          }`}
        >
          <span className="text-5xl sm:text-6xl font-mono font-bold tracking-widest text-white">
            {bomb.syllable}
          </span>
        </div>

        <div className="flex items-center gap-6 mt-4 text-sm font-mono tabular-nums">
          <span className="flex items-center gap-1.5 text-amber-400">
            <Flame className="w-4 h-4" />
            Série : {bomb.streak}
          </span>
          <span className={mutedText}>Record : {bomb.bestStreak}</span>
        </div>
      </div>

      {phase === 'finished' ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-4 text-rose-300 font-semibold">
          BOUM ! La bombe a explosé après une série de {bomb.streak} mots !
        </div>
      ) : bomb.lastSolver ? (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 inline-flex items-center gap-3 text-sm">
          <Avatar src={bomb.lastSolver.avatarUrl} alt={bomb.lastSolver.uniqueId} size="xs" />
          <span>
            <strong className="text-white">{bomb.lastSolver.nickname}</strong> a désamorcé avec{' '}
            <span className="font-mono font-bold text-emerald-400">{bomb.lastSolver.word}</span>
          </span>
        </div>
      ) : null}

      {bomb.recentWords.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {bomb.recentWords.slice(0, 7).map((w) => (
            <span
              key={w.id}
              className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.03] text-xs font-mono text-slate-300"
            >
              {w.word} · {w.nickname}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function PollStage({
  poll,
  mutedText,
}: {
  poll: LiveGameState['poll'];
  mutedText: string;
}) {
  const total = Math.max(1, poll.totalVotes);

  return (
    <div className="space-y-5">
      <div>
        <div className={`text-xs mb-1.5 ${mutedText}`}>
          Sondage en direct · Tapez 1, 2, 3 ou 4 dans le chat ({poll.totalVotes} votes)
        </div>
        <h2 className="text-2xl font-display font-bold text-balance">{poll.question}</h2>
      </div>

      <div className="space-y-3">
        {poll.options.map((opt, idx) => {
          const pct = poll.totalVotes > 0 ? Math.round((opt.votes / total) * 100) : 0;
          return (
            <div
              key={idx}
              className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div
                className="absolute inset-y-0 left-0 bg-rose-500/25 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-mono font-bold text-sm">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-base">{opt.label}</span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {pct}% · {opt.votes}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RpsStage({
  rps,
  phase,
  mutedText,
}: {
  rps: LiveGameState['rps'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  const choices: RpsChoice[] = ['pierre', 'feuille', 'ciseaux'];
  const total = Math.max(1, rps.totalVotes);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold">Chifoumi Géant</h2>
          <p className={`text-xs mt-0.5 ${mutedText}`}>
            Tapez <span className="font-mono text-white">pierre</span>,{' '}
            <span className="font-mono text-white">feuille</span> ou{' '}
            <span className="font-mono text-white">ciseaux</span> dans le chat
          </p>
        </div>
        <div className="font-mono text-sm tabular-nums">
          <span className="text-sky-400">Communauté {rps.communityWins}</span>
          <span className={`mx-2 ${mutedText}`}>—</span>
          <span className="text-rose-400">{rps.streamerWins} Streamer</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {choices.map((c) => {
          const votes = rps.counts[c] || 0;
          const pct = rps.totalVotes > 0 ? Math.round((votes / total) * 100) : 0;
          const isWinnerPick = phase === 'reveal' && rps.communityChoice === c;
          return (
            <div
              key={c}
              className={`rounded-xl border p-4 text-center transition-all ${
                isWinnerPick
                  ? 'border-sky-400 bg-sky-500/15'
                  : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div className="text-3xl mb-1">{RPS_LABELS[c].emoji}</div>
              <div className="font-semibold text-sm">{RPS_LABELS[c].label}</div>
              <div className="font-mono text-xs text-slate-300 mt-1 tabular-nums">
                {pct}% ({votes})
              </div>
            </div>
          );
        })}
      </div>

      {phase === 'reveal' && rps.communityChoice && rps.streamerChoice && (
        <div className="rounded-xl border border-white/15 bg-white/[0.04] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <div className={`text-xs ${mutedText}`}>Choix de la communauté</div>
            <div className="text-lg font-bold mt-0.5">
              {RPS_LABELS[rps.communityChoice].emoji} {RPS_LABELS[rps.communityChoice].label}
            </div>
          </div>

          <div className="text-center font-display font-bold text-lg px-4 py-1.5 rounded-lg bg-white/10">
            {rps.outcome === 'community'
              ? 'La communauté gagne !'
              : rps.outcome === 'streamer'
              ? 'Le streamer gagne !'
              : 'Égalité !'}
          </div>

          <div className="text-center sm:text-right">
            <div className={`text-xs ${mutedText}`}>Choix du streamer</div>
            <div className="text-lg font-bold mt-0.5">
              {RPS_LABELS[rps.streamerChoice].emoji} {RPS_LABELS[rps.streamerChoice].label}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WheelStage({
  wheel,
  mutedText,
}: {
  wheel: LiveGameState['wheel'];
  mutedText: string;
}) {
  const participants = wheel.participants;
  const count = participants.length;

  const slices = useMemo(() => {
    if (count === 0) return [];
    const angle = 360 / count;
    return participants.map((p, i) => {
      const startDeg = i * angle - 90;
      const endDeg = (i + 1) * angle - 90;
      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;
      const x1 = 150 + 140 * Math.cos(startRad);
      const y1 = 150 + 140 * Math.sin(startRad);
      const x2 = 150 + 140 * Math.cos(endRad);
      const y2 = 150 + 140 * Math.sin(endRad);
      const largeArc = angle > 180 ? 1 : 0;
      const pathData =
        count === 1
          ? 'M 150 10 A 140 140 0 1 1 149.9 10 Z'
          : `M 150 150 L ${x1} ${y1} A 140 140 0 ${largeArc} 1 ${x2} ${y2} Z`;
      const midDeg = i * angle + angle / 2 - 90;
      const midRad = (midDeg * Math.PI) / 180;
      const tx = 150 + 92 * Math.cos(midRad);
      const ty = 150 + 92 * Math.sin(midRad);
      return {
        p,
        pathData,
        color: WHEEL_COLORS[i % WHEEL_COLORS.length],
        tx,
        ty,
        textRotate: midDeg + 90,
      };
    });
  }, [participants, count]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="flex flex-col items-center justify-center relative">
        {/* Top Pointer */}
        <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-400 z-10 -mb-2" />
        <div className="w-[280px] h-[280px] relative">
          <svg
            viewBox="0 0 300 300"
            className="w-full h-full"
            style={{
              transform: `rotate(${wheel.rotationDeg}deg)`,
              transition: wheel.spinning
                ? 'transform 4.1s cubic-bezier(0.12, 0.85, 0.22, 1)'
                : 'none',
            }}
          >
            {count === 0 ? (
              <circle
                cx="150"
                cy="150"
                r="140"
                fill="rgba(255,255,255,0.04)"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
            ) : (
              slices.map((s) => (
                <g key={s.p.userId + s.p.uniqueId}>
                  <path d={s.pathData} fill={s.color} stroke="#0B0F17" strokeWidth="1.5" />
                  {count <= 24 && (
                    <text
                      x={s.tx}
                      y={s.ty}
                      fill="#FFFFFF"
                      fontSize={count > 14 ? '9' : '11'}
                      fontWeight="600"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${s.textRotate}, ${s.tx}, ${s.ty})`}
                    >
                      {s.p.nickname.slice(0, 10)}
                    </text>
                  )}
                </g>
              ))
            )}
            <circle cx="150" cy="150" r="18" fill="#0B0F17" stroke="#FFFFFF" strokeWidth="3" />
          </svg>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-display font-bold">Roue de la Communauté</h2>
          <p className={`text-sm mt-1 ${mutedText}`}>
            {wheel.openToAllChatters ? (
              'Tout spectateur qui écrit dans le chat est inscrit automatiquement.'
            ) : (
              <>
                Tapez <span className="font-mono text-amber-400 font-semibold">{wheel.keyword}</span> dans le chat pour participer gratuitement !
              </>
            )}
          </p>
        </div>

        <div className="text-xs font-mono text-slate-300 tabular-nums">
          {count} participant{count > 1 ? 's' : ''} inscrit{count > 1 ? 's' : ''}
        </div>

        {wheel.winner ? (
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-4 flex items-center gap-3">
            <Award className="w-7 h-7 text-amber-400 shrink-0" />
            <Avatar src={wheel.winner.avatarUrl} alt={wheel.winner.uniqueId} size="md" />
            <div className="min-w-0">
              <div className="text-xs text-amber-300 font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gagnant tiré au sort</span>
              </div>
              <div className="text-lg font-bold text-white truncate">{wheel.winner.nickname}</div>
              <div className="text-xs text-slate-300 truncate">@{wheel.winner.uniqueId}</div>
            </div>
          </div>
        ) : (
          <div className="max-h-36 overflow-y-auto feed-scroll flex flex-wrap gap-1.5">
            {participants.slice(-24).map((p) => (
              <span
                key={p.userId + p.uniqueId}
                className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.04] text-xs text-slate-200"
              >
                {p.nickname}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function GiftBossStage({
  boss,
  phase,
  mutedText,
}: {
  boss: LiveGameState['giftBoss'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  const hpPct = Math.max(0, Math.min(100, Math.round((boss.currentHp / Math.max(1, boss.maxHp)) * 100)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-rose-400 font-semibold">
            <Swords className="w-4 h-4" />
            <span>Raid Boss · 1 Diamant = 1 Dégât</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">{boss.bossName}</h2>
        </div>
        <div className="text-right font-mono tabular-nums">
          <div className="text-2xl font-bold text-white">
            {boss.currentHp.toLocaleString('fr-FR')} / {boss.maxHp.toLocaleString('fr-FR')} PV
          </div>
          <div className={`text-xs ${mutedText}`}>{boss.totalGifts} cadeaux reçus</div>
        </div>
      </div>

      {/* Boss HP Bar */}
      <div className="space-y-2">
        <div className="h-7 rounded-lg overflow-hidden bg-white/10 border border-white/15">
          <div
            className={`h-full transition-all duration-300 ${
              hpPct > 50 ? 'bg-rose-500' : hpPct > 20 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${hpPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs font-mono tabular-nums">
          <span className={mutedText}>PV restants : {hpPct}%</span>
          {boss.lastHit && (
            <span className="text-amber-300">
              Dernier coup : {boss.lastHit.nickname} (-{boss.lastHit.damage} PV avec {boss.lastHit.giftName})
            </span>
          )}
        </div>
      </div>

      {boss.finishingBlow && phase === 'finished' ? (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Trophy className="w-7 h-7 text-amber-400 shrink-0" />
            <Avatar src={boss.finishingBlow.avatarUrl} alt={boss.finishingBlow.uniqueId} size="md" />
            <div className="min-w-0">
              <div className="text-xs text-emerald-300 font-semibold">Boss vaincu ! Coup de grâce :</div>
              <div className="text-lg font-bold text-white truncate">{boss.finishingBlow.nickname}</div>
            </div>
          </div>
          <div className="font-mono text-sm font-bold text-amber-300 tabular-nums shrink-0">
            {boss.finishingBlow.damage} dégâts
          </div>
        </div>
      ) : null}

      {boss.topAttackers.length > 0 && (
        <div>
          <div className={`text-xs mb-2 ${mutedText}`}>Meilleurs attaquants</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {boss.topAttackers.slice(0, 4).map((atk, idx) => (
              <div
                key={atk.userId + atk.uniqueId}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate font-medium">
                  {idx + 1}. {atk.nickname}
                </span>
                <span className="font-mono text-amber-400 tabular-nums shrink-0">{atk.damage}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GiftAuctionStage({
  auction,
  phase,
  mutedText,
}: {
  auction: LiveGameState['giftAuction'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold">
            <Crown className="w-4 h-4" />
            <span>Enchère Éclair / Roi du Live · Envoyez des cadeaux pour prendre la 1re place</span>
          </div>
          <h2 className="text-2xl font-display font-bold mt-1 text-balance">{auction.prizeTitle}</h2>
        </div>
        <div className="font-mono text-sm text-amber-300 tabular-nums">
          Total : {auction.totalDiamonds.toLocaleString('fr-FR')} 💎
        </div>
      </div>

      {auction.leader ? (
        <div
          className={`rounded-xl border p-5 flex items-center justify-between gap-4 ${
            phase === 'finished'
              ? 'border-emerald-500/40 bg-emerald-500/15'
              : 'border-amber-400/40 bg-amber-500/10'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Crown className="w-8 h-8 text-amber-400 shrink-0" />
            <Avatar src={auction.leader.avatarUrl} alt={auction.leader.uniqueId} size="md" />
            <div className="min-w-0">
              <div className="text-xs text-amber-300 font-semibold">
                {phase === 'finished' ? 'Gagnant de l’enchère' : 'En tête actuellement (#1)'}
              </div>
              <div className="text-xl font-bold text-white truncate">{auction.leader.nickname}</div>
              <div className={`text-xs truncate ${mutedText}`}>
                Dernier cadeau : {auction.leader.lastGiftName}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-3xl font-mono font-bold text-amber-400 tabular-nums">
              {auction.leader.diamonds.toLocaleString('fr-FR')} 💎
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-slate-400">
          Aucune enchère pour le moment. Le premier cadeau prendra la couronne !
        </div>
      )}

      {auction.bidders.length > 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {auction.bidders.slice(1, 5).map((b, i) => (
            <div
              key={b.userId + b.uniqueId}
              className="rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-slate-400 w-4">#{i + 2}</span>
                <Avatar src={b.avatarUrl} alt={b.uniqueId} size="xs" />
                <span className="truncate font-medium">{b.nickname}</span>
              </div>
              <span className="font-mono font-semibold text-amber-400 tabular-nums shrink-0">
                {b.diamonds.toLocaleString('fr-FR')} 💎
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GiftGoalRaceStage({
  race,
  phase,
  mutedText,
}: {
  race: LiveGameState['giftGoalRace'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-rose-400 font-semibold">
            <Gem className="w-4 h-4" />
            <span>Course aux Cadeaux · Le premier objectif atteint remporte la manche</span>
          </div>
          <h2 className="text-2xl font-display font-bold mt-1">Défi Cadeaux par Camps</h2>
        </div>
        {race.lastContribution && (
          <div className={`text-xs ${mutedText}`}>
            {race.lastContribution.nickname} →{' '}
            <span className="text-amber-300 font-medium">{race.lastContribution.laneLabel}</span> (+
            {race.lastContribution.diamonds} 💎)
          </div>
        )}
      </div>

      <div className="space-y-3">
        {race.lanes.map((lane) => {
          const pct = Math.min(100, Math.round((lane.currentDiamonds / Math.max(1, lane.targetDiamonds)) * 100));
          const isWinner = race.winnerLaneId === lane.id && phase === 'finished';

          return (
            <div
              key={lane.id}
              className={`rounded-xl border p-4 space-y-2.5 transition-all ${
                isWinner
                  ? 'border-emerald-500 bg-emerald-500/15'
                  : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-base text-white">{lane.label}</span>
                  <span className={`text-xs font-mono ${mutedText}`}>
                    {lane.giftKeyword === '*' ? 'Tous les autres cadeaux' : `Mot-clé : "${lane.giftKeyword}"`}
                  </span>
                </div>
                <div className="font-mono text-sm font-bold text-amber-400 tabular-nums">
                  {lane.currentDiamonds.toLocaleString('fr-FR')} / {lane.targetDiamonds.toLocaleString('fr-FR')} 💎 ({pct}%)
                </div>
              </div>
              <div className="h-3 rounded-full overflow-hidden bg-white/10">
                <div
                  className={`h-full transition-all duration-300 ${
                    isWinner ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GiftWheelStage({
  wheel,
  phase,
  mutedText,
}: {
  wheel: LiveGameState['giftWheel'];
  phase: LiveGameState['phase'];
  mutedText: string;
}) {
  const participants = wheel.participants;
  const totalTickets = Math.max(1, wheel.totalTickets);

  const slices = useMemo(() => {
    if (participants.length === 0) return [];
    let currentDeg = 0;
    return participants.map((p, i) => {
      const angle = (p.tickets / totalTickets) * 360;
      const startDeg = currentDeg - 90;
      const endDeg = currentDeg + angle - 90;
      currentDeg += angle;

      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;
      const x1 = 150 + 140 * Math.cos(startRad);
      const y1 = 150 + 140 * Math.sin(startRad);
      const x2 = 150 + 140 * Math.cos(endRad);
      const y2 = 150 + 140 * Math.sin(endRad);
      const largeArc = angle > 180 ? 1 : 0;

      const pathData =
        participants.length === 1
          ? 'M 150 10 A 140 140 0 1 1 149.9 10 Z'
          : `M 150 150 L ${x1} ${y1} A 140 140 0 ${largeArc} 1 ${x2} ${y2} Z`;

      const midDeg = (startDeg + endDeg) / 2;
      const midRad = (midDeg * Math.PI) / 180;
      const tx = 150 + 92 * Math.cos(midRad);
      const ty = 150 + 92 * Math.sin(midRad);

      return {
        p,
        angle,
        pathData,
        color: WHEEL_COLORS[i % WHEEL_COLORS.length],
        tx,
        ty,
        textRotate: midDeg + 90,
      };
    });
  }, [participants, totalTickets]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="flex flex-col items-center justify-center relative">
        <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-400 z-10 -mb-2" />
        <div className="w-[280px] h-[280px] relative">
          <svg
            viewBox="0 0 300 300"
            className="w-full h-full"
            style={{
              transform: `rotate(${wheel.rotationDeg}deg)`,
              transition: wheel.spinning
                ? 'transform 4.1s cubic-bezier(0.12, 0.85, 0.22, 1)'
                : 'none',
            }}
          >
            {participants.length === 0 ? (
              <circle
                cx="150"
                cy="150"
                r="140"
                fill="rgba(255,255,255,0.04)"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
            ) : (
              slices.map((s) => (
                <g key={s.p.userId + s.p.uniqueId}>
                  <path d={s.pathData} fill={s.color} stroke="#0B0F17" strokeWidth="1.5" />
                  {s.angle >= 16 && (
                    <text
                      x={s.tx}
                      y={s.ty}
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${s.textRotate}, ${s.tx}, ${s.ty})`}
                    >
                      {s.p.nickname.slice(0, 10)}
                    </text>
                  )}
                </g>
              ))
            )}
            <circle cx="150" cy="150" r="18" fill="#0B0F17" stroke="#FFFFFF" strokeWidth="3" />
          </svg>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold mb-1">
            <ShieldAlert className="w-4 h-4" />
            <span>Loteries payantes soumises aux règles strictes TikTok</span>
          </div>
          <h2 className="text-2xl font-display font-bold">Roue VIP Cadeaux</h2>
          <p className={`text-sm mt-1 ${mutedText}`}>
            Minimum {wheel.minDiamonds} 💎 par envoi ·{' '}
            {wheel.ticketPerDiamond ? '1 diamant = 1 ticket' : '1 ticket par envoi valide'}
          </p>
        </div>

        <div className="text-xs font-mono text-slate-300 tabular-nums">
          {participants.length} participant{participants.length > 1 ? 's' : ''} · {wheel.totalTickets} tickets ·{' '}
          {wheel.totalDiamonds.toLocaleString('fr-FR')} 💎
          {phase === 'idle' ? ' · En attente d’ouverture' : ''}
        </div>

        {wheel.winner ? (
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-4 flex items-center gap-3">
            <Award className="w-7 h-7 text-amber-400 shrink-0" />
            <Avatar src={wheel.winner.avatarUrl} alt={wheel.winner.uniqueId} size="md" />
            <div className="min-w-0">
              <div className="text-xs text-amber-300 font-semibold">Gagnant VIP tiré au sort</div>
              <div className="text-lg font-bold text-white truncate">{wheel.winner.nickname}</div>
              <div className="text-xs text-amber-300 font-mono tabular-nums">
                {wheel.winner.tickets} tickets ({wheel.winner.diamondsSpent} 💎)
              </div>
            </div>
          </div>
        ) : (
          <div className="max-h-36 overflow-y-auto feed-scroll flex flex-wrap gap-1.5">
            {participants.map((p) => (
              <span
                key={p.userId + p.uniqueId}
                className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.04] text-xs text-slate-200 font-mono"
              >
                {p.nickname} ({p.tickets}t)
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
