import type {
  GameScoreEntry,
  LiveGameState,
  LiveUser,
  MiniGameId,
  RpsChoice,
} from '../src/types/tiktok.ts';

interface QuizQuestionDef {
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

const QUIZ_BANK: QuizQuestionDef[] = [
  {
    category: 'Jeux Vidéo',
    question: 'Quel studio a développé le jeu "The Legend of Zelda: Breath of the Wild" ?',
    options: ['Capcom', 'Nintendo EPD', 'Square Enix', 'Bandai Namco'],
    correctIndex: 1,
  },
  {
    category: 'Sciences',
    question: 'Quelle planète du système solaire possède le plus grand nombre de lunes connues ?',
    options: ['Jupiter', 'Uranus', 'Saturne', 'Neptune'],
    correctIndex: 2,
  },
  {
    category: 'Cinéma',
    question: 'En quelle année est sorti le premier film "Toy Story" de Pixar ?',
    options: ['1993', '1995', '1997', '1999'],
    correctIndex: 1,
  },
  {
    category: 'Géographie',
    question: 'Quelle est la capitale de l’Australie ?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Brisbane'],
    correctIndex: 2,
  },
  {
    category: 'Musique',
    question: 'Combien de cordes possède une guitare classique standard ?',
    options: ['4', '5', '6', '8'],
    correctIndex: 2,
  },
  {
    category: 'Culture Web',
    question: 'Quel langage a été créé en 1995 en seulement 10 jours par Brendan Eich ?',
    options: ['Python', 'JavaScript', 'Ruby', 'PHP'],
    correctIndex: 1,
  },
  {
    category: 'Sport',
    question: 'Combien de joueurs composent une équipe de volley-ball sur le terrain ?',
    options: ['5', '6', '7', '9'],
    correctIndex: 1,
  },
  {
    category: 'Histoire',
    question: 'En quelle année l’homme a-t-il marché sur la Lune pour la première fois ?',
    options: ['1965', '1967', '1969', '1971'],
    correctIndex: 2,
  },
  {
    category: 'Jeux Vidéo',
    question: 'Dans Minecraft, quel minerai est nécessaire pour fabriquer un portail du Nether ?',
    options: ['Obsidienne', 'Diamant', 'Netherite', 'Redstone'],
    correctIndex: 0,
  },
  {
    category: 'Sciences',
    question: 'Quel est le symbole chimique de l’or ?',
    options: ['Ag', 'Or', 'Au', 'Fe'],
    correctIndex: 2,
  },
  {
    category: 'Gastronomie',
    question: 'De quel pays est originaire le plat traditionnel appelé "Pad Thaï" ?',
    options: ['Vietnam', 'Thaïlande', 'Japon', 'Corée du Sud'],
    correctIndex: 1,
  },
  {
    category: 'Cinéma',
    question: 'Qui a réalisé le film "Inception" (2010) ?',
    options: ['Denis Villeneuve', 'James Cameron', 'Christopher Nolan', 'Ridley Scott'],
    correctIndex: 2,
  },
  {
    category: 'Anime & Manga',
    question: 'Quel est le nom du sabre principal utilisé par Ichigo dans "Bleach" ?',
    options: ['Zangetsu', 'Enma', 'Samehada', 'Tessaiga'],
    correctIndex: 0,
  },
  {
    category: 'Géographie',
    question: 'Quel est le plus long fleuve d’Afrique ?',
    options: ['Le Congo', 'Le Zambèze', 'Le Nil', 'Le Niger'],
    correctIndex: 2,
  },
  {
    category: 'Jeux Vidéo',
    question: 'Quel personnage porte une combinaison verte appelée MJOLNIR ?',
    options: ['Samus Aran', 'Master Chief', 'Doom Slayer', 'Gordon Freeman'],
    correctIndex: 1,
  },
  {
    category: 'Sciences',
    question: 'À quelle température l’eau pure bout-elle au niveau de la mer ?',
    options: ['90 °C', '95 °C', '100 °C', '110 °C'],
    correctIndex: 2,
  },
  {
    category: 'Musique',
    question: 'Quel duo français a sorti l’album "Random Access Memories" en 2013 ?',
    options: ['Justice', 'Daft Punk', 'Air', 'Phoenix'],
    correctIndex: 1,
  },
  {
    category: 'Culture Générale',
    question: 'Combien de cœurs possède une pieuvre ?',
    options: ['1', '2', '3', '4'],
    correctIndex: 2,
  },
];

const WORD_BOMB_SYLLABLES = [
  'BRA', 'TION', 'MON', 'VER', 'LOG', 'CHA', 'STR', 'EUR',
  'PAR', 'TER', 'FIN', 'CLE', 'BLE', 'MAR', 'SOL', 'CRI',
  'GRA', 'PLA', 'VEN', 'COR', 'DOR', 'FOR', 'VAL', 'SUR',
  'PRO', 'TRA', 'PRE', 'COU', 'MOU', 'FOU', 'LOU', 'ROU',
];

function pickRandomSyllable(exclude?: string): string {
  const pool = WORD_BOMB_SYLLABLES.filter((s) => s !== exclude);
  return pool[Math.floor(Math.random() * pool.length)] || 'BRA';
}

function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export class LiveGamesEngine {
  private onStateChange: (state: LiveGameState) => void;
  private roundTimer: NodeJS.Timeout | null = null;

  private scoreboardMap = new Map<string, GameScoreEntry>();

  // Secret server-only fields (never leaked prematurely)
  private secretNumber = 42;
  private quizUserVotes = new Map<string, { choiceIdx: number; user: LiveUser; ts: number }>();
  private quizQuestionPoolOrder: number[] = [];
  private customQuizQuestion: QuizQuestionDef | null = null;
  private currentQuizCorrectIndex = 0;

  private tugTeams = new Map<string, 'red' | 'blue'>();
  private tugUserScores = new Map<string, { nickname: string; team: 'red' | 'blue'; score: number }>();

  private bombUsedWords = new Set<string>();
  private pollVotes = new Map<string, number>();
  private rpsVotes = new Map<string, { choice: RpsChoice; user: LiveUser }>();
  private rpsSecretChoice: RpsChoice | null = null;
  private wheelParticipantSet = new Set<string>();

  public state: LiveGameState;

  constructor(onStateChange: (state: LiveGameState) => void) {
    this.onStateChange = onStateChange;
    this.state = this.createInitialState();
  }

  private createInitialState(): LiveGameState {
    const firstQ = QUIZ_BANK[0];
    this.currentQuizCorrectIndex = firstQ.correctIndex;
    return {
      activeGame: 'guess_number',
      phase: 'idle',
      roundNumber: 0,
      scoreboard: [],
      guessNumber: {
        min: 1,
        max: 100,
        hintLow: 1,
        hintHigh: 100,
        attempts: 0,
        lastGuess: null,
        recentGuesses: [],
        revealedTarget: null,
        winner: null,
      },
      quiz: {
        questionIndex: 0,
        category: firstQ.category,
        question: firstQ.question,
        options: [...firstQ.options],
        voteCounts: [0, 0, 0, 0],
        totalAnswers: 0,
        correctIndex: null,
        endsAt: null,
        firstSolver: null,
        correctCount: 0,
      },
      likeTug: {
        redScore: 0,
        blueScore: 0,
        redMembers: 0,
        blueMembers: 0,
        endsAt: null,
        redMvp: null,
        blueMvp: null,
        winnerTeam: null,
      },
      wordBomb: {
        syllable: 'BRA',
        streak: 0,
        bestStreak: 0,
        endsAt: null,
        turnDurationSec: 18,
        lastSolver: null,
        recentWords: [],
      },
      poll: {
        question: 'Quel jeu ou défi pour la suite du live ?',
        options: [
          { label: 'Option 1', votes: 0 },
          { label: 'Option 2', votes: 0 },
          { label: 'Option 3', votes: 0 },
        ],
        totalVotes: 0,
        endsAt: null,
      },
      rps: {
        counts: { pierre: 0, feuille: 0, ciseaux: 0 },
        totalVotes: 0,
        endsAt: null,
        streamerPicked: false,
        streamerChoice: null,
        communityChoice: null,
        outcome: null,
        communityWins: 0,
        streamerWins: 0,
      },
      wheel: {
        keyword: '!go',
        openToAllChatters: false,
        participants: [],
        spinning: false,
        rotationDeg: 0,
        winner: null,
      },
    };
  }

  private clearTimer(): void {
    if (this.roundTimer) {
      clearTimeout(this.roundTimer);
      this.roundTimer = null;
    }
  }

  private emit(): void {
    this.state.scoreboard = Array.from(this.scoreboardMap.values())
      .sort((a, b) => b.points - a.points || b.wins - a.wins)
      .slice(0, 30);
    this.onStateChange(this.state);
  }

  private awardPoints(user: LiveUser, points: number, win = false): void {
    const key = user.userId !== 'unknown' ? user.userId : user.uniqueId;
    const existing = this.scoreboardMap.get(key);
    if (existing) {
      existing.points += points;
      if (win) existing.wins += 1;
      if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
    } else {
      this.scoreboardMap.set(key, {
        userId: user.userId,
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        points,
        wins: win ? 1 : 0,
      });
    }
  }

  public resetAll(): void {
    this.clearTimer();
    this.scoreboardMap.clear();
    this.tugTeams.clear();
    this.tugUserScores.clear();
    this.wheelParticipantSet.clear();
    this.state = this.createInitialState();
    this.emit();
  }

  public selectGame(gameId: MiniGameId): void {
    this.clearTimer();
    this.state.activeGame = gameId;
    this.state.phase = 'idle';
    this.emit();
  }

  public handleAction(action: string, payload: any = {}): LiveGameState {
    switch (action) {
      case 'select':
        if (payload?.gameId) this.selectGame(payload.gameId);
        break;
      case 'start':
        this.startRound(payload);
        break;
      case 'stop':
        this.stopRound();
        break;
      case 'reveal':
        this.revealRound();
        break;
      case 'config':
        this.updateConfig(payload);
        break;
      case 'streamer_rps':
        this.setStreamerRpsChoice(payload?.choice);
        break;
      case 'spin':
        this.spinWheel();
        break;
      case 'clear_wheel':
        this.wheelParticipantSet.clear();
        this.state.wheel.participants = [];
        this.state.wheel.winner = null;
        this.state.wheel.spinning = false;
        this.emit();
        break;
      case 'reset_scores':
        this.scoreboardMap.clear();
        this.emit();
        break;
      case 'test_chat': {
        const nickname = String(payload?.nickname || 'Testeur').trim() || 'Testeur';
        const uniqueId = nickname.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'testeur';
        const comment = String(payload?.comment || '').trim();
        if (comment) {
          this.handleChat(
            {
              userId: `test_${uniqueId}`,
              uniqueId,
              nickname,
              avatarUrl: '',
              verified: false,
              isModerator: false,
              isSubscriber: false,
              isFollower: true,
              gifterLevel: 0,
              teamMemberLevel: 0,
            },
            comment
          );
        }
        break;
      }
      case 'test_like': {
        const nickname = String(payload?.nickname || 'Testeur').trim() || 'Testeur';
        const uniqueId = nickname.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'testeur';
        const count = Math.max(1, Number(payload?.count || 15));
        this.handleLike(
          {
            userId: `test_${uniqueId}`,
            uniqueId,
            nickname,
            avatarUrl: '',
            verified: false,
            isModerator: false,
            isSubscriber: false,
            isFollower: true,
            gifterLevel: 0,
            teamMemberLevel: 0,
          },
          count
        );
        break;
      }
    }
    return this.state;
  }

  private updateConfig(payload: any): void {
    if (this.state.activeGame === 'guess_number') {
      const min = Math.max(1, Number(payload?.min || 1));
      const max = Math.max(min + 10, Math.min(10000, Number(payload?.max || 100)));
      this.state.guessNumber.min = min;
      this.state.guessNumber.max = max;
      this.state.guessNumber.hintLow = min;
      this.state.guessNumber.hintHigh = max;
    } else if (this.state.activeGame === 'poll') {
      const question = String(payload?.question || this.state.poll.question).trim();
      const rawOptions = Array.isArray(payload?.options)
        ? payload.options.map((o: any) => String(o).trim()).filter(Boolean).slice(0, 4)
        : [];
      if (rawOptions.length >= 2) {
        this.state.poll.question = question;
        this.state.poll.options = rawOptions.map((label: string) => ({ label, votes: 0 }));
        this.state.poll.totalVotes = 0;
        this.pollVotes.clear();
      }
    } else if (this.state.activeGame === 'wheel') {
      if (typeof payload?.keyword === 'string' && payload.keyword.trim()) {
        this.state.wheel.keyword = payload.keyword.trim();
      }
      if (typeof payload?.openToAllChatters === 'boolean') {
        this.state.wheel.openToAllChatters = payload.openToAllChatters;
      }
    } else if (this.state.activeGame === 'quiz' && payload?.customQuestion) {
      const cq = payload.customQuestion;
      if (cq.question && Array.isArray(cq.options) && cq.options.length === 4) {
        this.customQuizQuestion = {
          category: 'Question du créateur',
          question: String(cq.question).trim(),
          options: [
            String(cq.options[0]).trim(),
            String(cq.options[1]).trim(),
            String(cq.options[2]).trim(),
            String(cq.options[3]).trim(),
          ],
          correctIndex: Math.min(3, Math.max(0, Number(cq.correctIndex || 0))),
        };
      }
    }
    this.emit();
  }

  private startRound(payload: any = {}): void {
    this.clearTimer();
    this.state.roundNumber += 1;
    this.state.phase = 'active';
    const game = this.state.activeGame;

    if (game === 'guess_number') {
      const min = Math.max(1, Number(payload?.min ?? this.state.guessNumber.min));
      const max = Math.max(min + 10, Number(payload?.max ?? this.state.guessNumber.max));
      this.secretNumber = Math.floor(Math.random() * (max - min + 1)) + min;
      this.state.guessNumber = {
        min,
        max,
        hintLow: min,
        hintHigh: max,
        attempts: 0,
        lastGuess: null,
        recentGuesses: [],
        revealedTarget: null,
        winner: null,
      };
    } else if (game === 'quiz') {
      let qDef: QuizQuestionDef;
      let qIdx = this.state.quiz.questionIndex;
      if (this.customQuizQuestion) {
        qDef = this.customQuizQuestion;
        this.customQuizQuestion = null;
      } else {
        if (this.quizQuestionPoolOrder.length === 0) {
          this.quizQuestionPoolOrder = QUIZ_BANK.map((_, i) => i).sort(() => Math.random() - 0.5);
        }
        qIdx = this.quizQuestionPoolOrder.pop() ?? 0;
        qDef = QUIZ_BANK[qIdx];
      }
      this.currentQuizCorrectIndex = qDef.correctIndex;
      this.quizUserVotes.clear();
      const durationMs = 25_000;
      const endsAt = Date.now() + durationMs;
      this.state.quiz = {
        questionIndex: qIdx,
        category: qDef.category,
        question: qDef.question,
        options: [...qDef.options],
        voteCounts: [0, 0, 0, 0],
        totalAnswers: 0,
        correctIndex: null,
        endsAt,
        firstSolver: null,
        correctCount: 0,
      };
      this.roundTimer = setTimeout(() => {
        this.revealRound();
      }, durationMs);
    } else if (game === 'like_tug') {
      this.tugTeams.clear();
      this.tugUserScores.clear();
      const durationMs = 45_000;
      const endsAt = Date.now() + durationMs;
      this.state.likeTug = {
        redScore: 0,
        blueScore: 0,
        redMembers: 0,
        blueMembers: 0,
        endsAt,
        redMvp: null,
        blueMvp: null,
        winnerTeam: null,
      };
      this.roundTimer = setTimeout(() => {
        this.finishTugOfWar();
      }, durationMs);
    } else if (game === 'word_bomb') {
      this.bombUsedWords.clear();
      const syllable = pickRandomSyllable();
      const turnDurationSec = 18;
      const endsAt = Date.now() + turnDurationSec * 1000;
      this.state.wordBomb = {
        syllable,
        streak: 0,
        bestStreak: this.state.wordBomb.bestStreak,
        endsAt,
        turnDurationSec,
        lastSolver: null,
        recentWords: [],
      };
      this.roundTimer = setTimeout(() => {
        this.state.phase = 'finished';
        this.state.wordBomb.endsAt = null;
        this.emit();
      }, turnDurationSec * 1000);
    } else if (game === 'poll') {
      this.pollVotes.clear();
      const durationMs = 45_000;
      const endsAt = Date.now() + durationMs;
      this.state.poll = {
        ...this.state.poll,
        options: this.state.poll.options.map((o) => ({ ...o, votes: 0 })),
        totalVotes: 0,
        endsAt,
      };
      this.roundTimer = setTimeout(() => {
        this.state.phase = 'finished';
        this.state.poll.endsAt = null;
        this.emit();
      }, durationMs);
    } else if (game === 'rps') {
      this.rpsVotes.clear();
      const choices: RpsChoice[] = ['pierre', 'feuille', 'ciseaux'];
      this.rpsSecretChoice = choices[Math.floor(Math.random() * choices.length)];
      const durationMs = 20_000;
      const endsAt = Date.now() + durationMs;
      this.state.rps = {
        ...this.state.rps,
        counts: { pierre: 0, feuille: 0, ciseaux: 0 },
        totalVotes: 0,
        endsAt,
        streamerPicked: true,
        streamerChoice: null,
        communityChoice: null,
        outcome: null,
      };
      this.roundTimer = setTimeout(() => {
        this.revealRound();
      }, durationMs);
    } else if (game === 'wheel') {
      this.state.wheel.winner = null;
      this.state.wheel.spinning = false;
    }

    this.emit();
  }

  private stopRound(): void {
    this.clearTimer();
    this.state.phase = 'finished';
    if (this.state.activeGame === 'guess_number') {
      this.state.guessNumber.revealedTarget = this.secretNumber;
    } else if (this.state.activeGame === 'like_tug') {
      this.finishTugOfWar();
      return;
    } else if (this.state.activeGame === 'quiz') {
      this.revealRound();
      return;
    } else if (this.state.activeGame === 'rps') {
      this.revealRound();
      return;
    }
    this.emit();
  }

  private revealRound(): void {
    this.clearTimer();
    if (this.state.activeGame === 'quiz') {
      if (this.state.phase === 'reveal' || this.state.phase === 'finished') return;
      this.state.phase = 'reveal';
      this.state.quiz.correctIndex = this.currentQuizCorrectIndex;
      this.state.quiz.endsAt = null;

      const winners = Array.from(this.quizUserVotes.values())
        .filter((v) => v.choiceIdx === this.currentQuizCorrectIndex)
        .sort((a, b) => a.ts - b.ts);

      this.state.quiz.correctCount = winners.length;
      if (winners.length > 0) {
        this.state.quiz.firstSolver = {
          nickname: winners[0].user.nickname,
          uniqueId: winners[0].user.uniqueId,
          avatarUrl: winners[0].user.avatarUrl,
        };
        winners.forEach((w, idx) => {
          this.awardPoints(w.user, idx === 0 ? 25 : 10, idx === 0);
        });
      }
      this.emit();
    } else if (this.state.activeGame === 'rps') {
      if (this.state.phase === 'reveal' || this.state.phase === 'finished') return;
      this.state.phase = 'reveal';
      this.state.rps.endsAt = null;

      const counts = this.state.rps.counts;
      const entries = Object.entries(counts) as [RpsChoice, number][];
      entries.sort((a, b) => b[1] - a[1]);
      const communityChoice: RpsChoice = entries[0][1] > 0 ? entries[0][0] : 'pierre';
      const streamerChoice: RpsChoice = this.rpsSecretChoice || 'ciseaux';

      let outcome: 'community' | 'streamer' | 'draw' = 'draw';
      if (communityChoice !== streamerChoice) {
        const communityBeats =
          (communityChoice === 'pierre' && streamerChoice === 'ciseaux') ||
          (communityChoice === 'feuille' && streamerChoice === 'pierre') ||
          (communityChoice === 'ciseaux' && streamerChoice === 'feuille');
        outcome = communityBeats ? 'community' : 'streamer';
      }

      if (outcome === 'community') {
        this.state.rps.communityWins += 1;
        for (const v of this.rpsVotes.values()) {
          if (v.choice === communityChoice) {
            this.awardPoints(v.user, 15, true);
          }
        }
      } else if (outcome === 'streamer') {
        this.state.rps.streamerWins += 1;
      }

      this.state.rps.communityChoice = communityChoice;
      this.state.rps.streamerChoice = streamerChoice;
      this.state.rps.outcome = outcome;
      this.emit();
    } else if (this.state.activeGame === 'guess_number') {
      this.state.phase = 'finished';
      this.state.guessNumber.revealedTarget = this.secretNumber;
      this.emit();
    }
  }

  private setStreamerRpsChoice(choice: RpsChoice): void {
    if (!['pierre', 'feuille', 'ciseaux'].includes(choice)) return;
    this.rpsSecretChoice = choice;
    this.state.rps.streamerPicked = true;
    this.emit();
  }

  private finishTugOfWar(): void {
    this.clearTimer();
    this.state.phase = 'finished';
    this.state.likeTug.endsAt = null;
    const { redScore, blueScore } = this.state.likeTug;
    this.state.likeTug.winnerTeam =
      redScore === blueScore ? 'draw' : redScore > blueScore ? 'red' : 'blue';
    this.emit();
  }

  private spinWheel(): void {
    const participants = this.state.wheel.participants;
    if (participants.length === 0 || this.state.wheel.spinning) return;

    this.clearTimer();
    this.state.phase = 'active';
    this.state.wheel.spinning = true;
    this.state.wheel.winner = null;

    const winnerIdx = Math.floor(Math.random() * participants.length);
    const sliceAngle = 360 / participants.length;
    // Wheel spins clockwise; pointer is at top (0 deg). Target slice center aligns with top.
    const targetSliceCenter = winnerIdx * sliceAngle + sliceAngle / 2;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 3));
    const currentMod = this.state.wheel.rotationDeg % 360;
    const desiredEndMod = (360 - targetSliceCenter) % 360;
    const delta = (desiredEndMod - currentMod + 360) % 360;

    this.state.wheel.rotationDeg += extraSpins + delta;
    this.emit();

    const chosen = participants[winnerIdx];
    this.roundTimer = setTimeout(() => {
      this.state.wheel.spinning = false;
      this.state.wheel.winner = chosen;
      this.state.phase = 'finished';
      this.awardPoints(
        {
          userId: chosen.userId,
          uniqueId: chosen.uniqueId,
          nickname: chosen.nickname,
          avatarUrl: chosen.avatarUrl,
          verified: false,
          isModerator: false,
          isSubscriber: false,
          isFollower: false,
          gifterLevel: 0,
          teamMemberLevel: 0,
        },
        30,
        true
      );
      this.emit();
    }, 4200);
  }

  public handleChat(user: LiveUser, rawComment: string): void {
    const comment = rawComment.trim();
    if (!comment) return;
    const userKey = user.userId !== 'unknown' ? user.userId : user.uniqueId;

    // Wheel participation works whenever activeGame is 'wheel' and not spinning
    if (this.state.activeGame === 'wheel' && !this.state.wheel.spinning) {
      const kw = this.state.wheel.keyword.toLowerCase();
      const matched =
        this.state.wheel.openToAllChatters ||
        comment.toLowerCase().includes(kw);
      if (matched && !this.wheelParticipantSet.has(userKey) && this.state.wheel.participants.length < 120) {
        this.wheelParticipantSet.add(userKey);
        this.state.wheel.participants = [
          ...this.state.wheel.participants,
          {
            userId: user.userId,
            uniqueId: user.uniqueId,
            nickname: user.nickname,
            avatarUrl: user.avatarUrl,
          },
        ];
        this.emit();
      }
      return;
    }

    if (this.state.phase !== 'active') return;

    switch (this.state.activeGame) {
      case 'guess_number': {
        const match = comment.match(/^!?(\d{1,5})\b/);
        if (!match) return;
        const val = Number(match[1]);
        if (val < this.state.guessNumber.min || val > this.state.guessNumber.max) return;

        this.state.guessNumber.attempts += 1;
        let direction: 'higher' | 'lower' | 'exact' = 'exact';
        if (val < this.secretNumber) {
          direction = 'higher';
          if (val >= this.state.guessNumber.hintLow) {
            this.state.guessNumber.hintLow = Math.min(this.secretNumber, val + 1);
          }
        } else if (val > this.secretNumber) {
          direction = 'lower';
          if (val <= this.state.guessNumber.hintHigh) {
            this.state.guessNumber.hintHigh = Math.max(this.secretNumber, val - 1);
          }
        }

        const entry = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          nickname: user.nickname,
          uniqueId: user.uniqueId,
          value: val,
          direction,
        };
        this.state.guessNumber.lastGuess = {
          nickname: user.nickname,
          uniqueId: user.uniqueId,
          avatarUrl: user.avatarUrl,
          value: val,
          direction,
        };
        this.state.guessNumber.recentGuesses = [entry, ...this.state.guessNumber.recentGuesses].slice(0, 12);

        if (direction === 'exact') {
          this.clearTimer();
          this.state.phase = 'finished';
          this.state.guessNumber.revealedTarget = this.secretNumber;
          this.state.guessNumber.winner = {
            nickname: user.nickname,
            uniqueId: user.uniqueId,
            avatarUrl: user.avatarUrl,
            value: val,
          };
          this.awardPoints(user, 50, true);
        }
        this.emit();
        break;
      }

      case 'quiz': {
        const cleaned = normalizeText(comment).replace(/^!/, '');
        let choiceIdx = -1;
        if (cleaned === 'A' || cleaned === '1') choiceIdx = 0;
        else if (cleaned === 'B' || cleaned === '2') choiceIdx = 1;
        else if (cleaned === 'C' || cleaned === '3') choiceIdx = 2;
        else if (cleaned === 'D' || cleaned === '4') choiceIdx = 3;
        if (choiceIdx === -1) return;

        const prev = this.quizUserVotes.get(userKey);
        if (prev) {
          this.state.quiz.voteCounts[prev.choiceIdx] = Math.max(0, this.state.quiz.voteCounts[prev.choiceIdx] - 1);
          prev.choiceIdx = choiceIdx;
          prev.ts = Date.now();
        } else {
          this.quizUserVotes.set(userKey, { choiceIdx, user, ts: Date.now() });
          this.state.quiz.totalAnswers += 1;
        }
        this.state.quiz.voteCounts[choiceIdx] += 1;
        this.emit();
        break;
      }

      case 'like_tug': {
        const low = comment.toLowerCase();
        let team: 'red' | 'blue' | undefined = this.tugTeams.get(userKey);
        if (low.includes('rouge') || low.includes('red') || low === '!1' || low === '1') {
          team = 'red';
          this.tugTeams.set(userKey, 'red');
        } else if (low.includes('bleu') || low.includes('blue') || low === '!2' || low === '2') {
          team = 'blue';
          this.tugTeams.set(userKey, 'blue');
        }
        if (!team) return;

        // Chat message pulls +2 for their team
        this.applyTugPoints(userKey, user.nickname, team, 2);
        this.emit();
        break;
      }

      case 'word_bomb': {
        const normalized = normalizeText(comment);
        const firstToken = normalized.split(/\s+/)[0]?.replace(/[^A-Z]/g, '') || '';
        if (firstToken.length < 3 || firstToken.length > 26) return;
        const target = this.state.wordBomb.syllable;
        if (!firstToken.includes(target)) return;
        if (this.bombUsedWords.has(firstToken)) return;

        this.bombUsedWords.add(firstToken);
        const nextStreak = this.state.wordBomb.streak + 1;
        const nextTurnSec = Math.max(8, 18 - Math.floor(nextStreak / 3));
        const nextEndsAt = Date.now() + nextTurnSec * 1000;
        const nextSyllable = pickRandomSyllable(target);

        this.state.wordBomb.streak = nextStreak;
        this.state.wordBomb.bestStreak = Math.max(this.state.wordBomb.bestStreak, nextStreak);
        this.state.wordBomb.syllable = nextSyllable;
        this.state.wordBomb.turnDurationSec = nextTurnSec;
        this.state.wordBomb.endsAt = nextEndsAt;
        this.state.wordBomb.lastSolver = {
          nickname: user.nickname,
          uniqueId: user.uniqueId,
          avatarUrl: user.avatarUrl,
          word: firstToken,
        };
        this.state.wordBomb.recentWords = [
          {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            word: firstToken,
            nickname: user.nickname,
            uniqueId: user.uniqueId,
          },
          ...this.state.wordBomb.recentWords,
        ].slice(0, 10);

        this.awardPoints(user, 10 + Math.min(10, firstToken.length - 3), true);

        this.clearTimer();
        this.roundTimer = setTimeout(() => {
          this.state.phase = 'finished';
          this.state.wordBomb.endsAt = null;
          this.emit();
        }, nextTurnSec * 1000);

        this.emit();
        break;
      }

      case 'poll': {
        const m = comment.match(/^!?([1-4])\b/);
        if (!m) return;
        const idx = Number(m[1]) - 1;
        if (idx < 0 || idx >= this.state.poll.options.length) return;

        const prevIdx = this.pollVotes.get(userKey);
        if (prevIdx !== undefined) {
          this.state.poll.options[prevIdx].votes = Math.max(0, this.state.poll.options[prevIdx].votes - 1);
        } else {
          this.state.poll.totalVotes += 1;
        }
        this.pollVotes.set(userKey, idx);
        this.state.poll.options[idx].votes += 1;
        this.emit();
        break;
      }

      case 'rps': {
        const low = comment.toLowerCase();
        let choice: RpsChoice | null = null;
        if (low.includes('pierre') || low.includes('rock') || low.includes('🪨')) choice = 'pierre';
        else if (low.includes('feuille') || low.includes('papier') || low.includes('paper') || low.includes('📄')) choice = 'feuille';
        else if (low.includes('ciseau') || low.includes('scissors') || low.includes('✂')) choice = 'ciseaux';
        if (!choice) return;

        const prev = this.rpsVotes.get(userKey);
        if (prev) {
          this.state.rps.counts[prev.choice] = Math.max(0, this.state.rps.counts[prev.choice] - 1);
        } else {
          this.state.rps.totalVotes += 1;
        }
        this.rpsVotes.set(userKey, { choice, user });
        this.state.rps.counts[choice] += 1;
        this.emit();
        break;
      }
    }
  }

  public handleLike(user: LiveUser, count: number): void {
    if (this.state.phase !== 'active' || this.state.activeGame !== 'like_tug') return;
    const userKey = user.userId !== 'unknown' ? user.userId : user.uniqueId;
    let team = this.tugTeams.get(userKey);
    if (!team) {
      // Auto-assign balanced team if user sends likes without picking !rouge or !bleu
      team = this.state.likeTug.redMembers <= this.state.likeTug.blueMembers ? 'red' : 'blue';
      this.tugTeams.set(userKey, team);
    }
    this.applyTugPoints(userKey, user.nickname, team, count);
    this.emit();
  }

  private applyTugPoints(userKey: string, nickname: string, team: 'red' | 'blue', points: number): void {
    if (team === 'red') {
      this.state.likeTug.redScore += points;
    } else {
      this.state.likeTug.blueScore += points;
    }

    const existing = this.tugUserScores.get(userKey);
    if (existing) {
      existing.team = team;
      existing.score += points;
    } else {
      this.tugUserScores.set(userKey, { nickname, team, score: points });
    }

    let redCount = 0;
    let blueCount = 0;
    let redMvp: { nickname: string; score: number } | null = null;
    let blueMvp: { nickname: string; score: number } | null = null;

    for (const t of this.tugUserScores.values()) {
      if (t.team === 'red') {
        redCount += 1;
        if (!redMvp || t.score > redMvp.score) redMvp = { nickname: t.nickname, score: t.score };
      } else {
        blueCount += 1;
        if (!blueMvp || t.score > blueMvp.score) blueMvp = { nickname: t.nickname, score: t.score };
      }
    }

    this.state.likeTug.redMembers = redCount;
    this.state.likeTug.blueMembers = blueCount;
    this.state.likeTug.redMvp = redMvp;
    this.state.likeTug.blueMvp = blueMvp;
  }
}
