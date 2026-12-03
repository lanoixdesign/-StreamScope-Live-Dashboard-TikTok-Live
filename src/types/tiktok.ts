export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface LiveUser {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  verified: boolean;
  isModerator: boolean;
  isSubscriber: boolean;
  isFollower: boolean;
  gifterLevel: number;
  teamMemberLevel: number;
}

export interface ChatMessageItem {
  id: string;
  timestamp: number;
  user: LiveUser;
  comment: string;
  emotes: { emoteId: string; imageUrl?: string }[];
  isPinned?: boolean;
}

export interface GiftEventItem {
  id: string;
  streakKey: string;
  timestamp: number;
  user: LiveUser;
  giftId: string;
  giftName: string;
  giftImageUrl: string;
  diamondCount: number;
  repeatCount: number;
  totalDiamonds: number;
  giftType: number;
  repeatEnd: boolean;
}

export interface ActivityEventItem {
  id: string;
  timestamp: number;
  type:
    | 'member'
    | 'follow'
    | 'share'
    | 'like'
    | 'subscribe'
    | 'envelope'
    | 'question'
    | 'battle'
    | 'goal'
    | 'pin'
    | 'system';
  user?: LiveUser;
  title: string;
  detail?: string;
  value?: number;
}

export interface QuestionItem {
  id: string;
  timestamp: number;
  user: LiveUser;
  questionText: string;
}

export interface TopGifter {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  totalDiamonds: number;
  giftCount: number;
  lastGiftName: string;
}

export interface TopChatter {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  messageCount: number;
  lastMessage: string;
}

export interface TopLiker {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  likeCount: number;
}

export interface GiftBreakdownItem {
  giftId: string;
  giftName: string;
  giftImageUrl: string;
  unitDiamonds: number;
  totalCount: number;
  totalDiamonds: number;
}

export interface RoomRankContributor {
  rank: number;
  score: number;
  user: LiveUser;
}

export interface BattleParticipant {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  points: number;
}

export interface BattleState {
  battleId: string;
  active: boolean;
  startedAt: number;
  participants: BattleParticipant[];
}

export interface TimeSeriesPoint {
  timestamp: number;
  label: string;
  viewers: number;
  messages: number;
  likesDelta: number;
  diamondsDelta: number;
  joins: number;
}

export interface StreamerRoomInfo {
  roomId: string;
  title: string;
  coverUrl: string;
  createTime: number;
  status: number;
  hlsUrl: string;
  host: {
    userId: string;
    uniqueId: string;
    nickname: string;
    avatarUrl: string;
    bio: string;
    followerCount: number;
    followingCount: number;
    verified: boolean;
  };
  stats: {
    totalUser: number;
    likeCount: number;
  };
}

export interface AvailableGiftInfo {
  id: string;
  name: string;
  diamondCount: number;
  imageUrl: string;
  type: number;
}

export interface LiveMetrics {
  currentViewers: number;
  peakViewers: number;
  totalLikes: number;
  totalDiamonds: number;
  totalMessages: number;
  totalGifts: number;
  totalJoins: number;
  totalFollows: number;
  totalShares: number;
  totalSubscribes: number;
  messagesPerMinute: number;
  likesPerMinute: number;
}

export type MiniGameId =
  | 'guess_number'
  | 'quiz'
  | 'like_tug'
  | 'word_bomb'
  | 'poll'
  | 'rps'
  | 'wheel'
  | 'arena_duel'
  | 'dodge_clash'
  | 'gift_boss'
  | 'gift_auction'
  | 'gift_goal_race'
  | 'gift_wheel';

export type GamePhase = 'idle' | 'active' | 'reveal' | 'finished';

export interface GameScoreEntry {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  points: number;
  wins: number;
}

export interface GuessNumberState {
  min: number;
  max: number;
  hintLow: number;
  hintHigh: number;
  attempts: number;
  lastGuess: {
    nickname: string;
    uniqueId: string;
    avatarUrl: string;
    value: number;
    direction: 'higher' | 'lower' | 'exact';
  } | null;
  recentGuesses: {
    id: string;
    nickname: string;
    uniqueId: string;
    value: number;
    direction: 'higher' | 'lower' | 'exact';
  }[];
  revealedTarget: number | null;
  winner: {
    nickname: string;
    uniqueId: string;
    avatarUrl: string;
    value: number;
  } | null;
}

export interface QuizState {
  questionIndex: number;
  category: string;
  question: string;
  options: string[];
  voteCounts: number[];
  totalAnswers: number;
  correctIndex: number | null;
  endsAt: number | null;
  firstSolver: {
    nickname: string;
    uniqueId: string;
    avatarUrl: string;
  } | null;
  correctCount: number;
}

export interface LikeTugState {
  redScore: number;
  blueScore: number;
  redMembers: number;
  blueMembers: number;
  endsAt: number | null;
  redMvp: { nickname: string; score: number } | null;
  blueMvp: { nickname: string; score: number } | null;
  winnerTeam: 'red' | 'blue' | 'draw' | null;
}

export interface WordBombState {
  syllable: string;
  streak: number;
  bestStreak: number;
  endsAt: number | null;
  turnDurationSec: number;
  lastSolver: {
    nickname: string;
    uniqueId: string;
    avatarUrl: string;
    word: string;
  } | null;
  recentWords: {
    id: string;
    word: string;
    nickname: string;
    uniqueId: string;
  }[];
}

export interface PollState {
  question: string;
  options: { label: string; votes: number }[];
  totalVotes: number;
  endsAt: number | null;
}

export type RpsChoice = 'pierre' | 'feuille' | 'ciseaux';

export interface RpsState {
  counts: Record<RpsChoice, number>;
  totalVotes: number;
  endsAt: number | null;
  streamerPicked: boolean;
  streamerChoice: RpsChoice | null;
  communityChoice: RpsChoice | null;
  outcome: 'community' | 'streamer' | 'draw' | null;
  communityWins: number;
  streamerWins: number;
}

export interface WheelParticipant {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
}

export interface WheelState {
  keyword: string;
  openToAllChatters: boolean;
  participants: WheelParticipant[];
  spinning: boolean;
  rotationDeg: number;
  winner: WheelParticipant | null;
}

export interface GiftBossAttacker {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  damage: number;
}

export interface GiftBossState {
  bossName: string;
  maxHp: number;
  currentHp: number;
  totalGifts: number;
  lastHit: {
    nickname: string;
    uniqueId: string;
    giftName: string;
    damage: number;
  } | null;
  finishingBlow: GiftBossAttacker | null;
  topAttackers: GiftBossAttacker[];
}

export interface GiftAuctionBidder {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  diamonds: number;
  lastGiftName: string;
}

export interface GiftAuctionState {
  prizeTitle: string;
  durationSec: number;
  endsAt: number | null;
  totalDiamonds: number;
  leader: GiftAuctionBidder | null;
  bidders: GiftAuctionBidder[];
}

export interface GiftRaceLane {
  id: string;
  label: string;
  giftKeyword: string;
  targetDiamonds: number;
  currentDiamonds: number;
  giftCount: number;
}

export interface GiftGoalRaceState {
  lanes: GiftRaceLane[];
  winnerLaneId: string | null;
  lastContribution: {
    nickname: string;
    giftName: string;
    diamonds: number;
    laneLabel: string;
  } | null;
}

export interface GiftWheelParticipant {
  userId: string;
  uniqueId: string;
  nickname: string;
  avatarUrl: string;
  tickets: number;
  diamondsSpent: number;
}

export interface GiftWheelState {
  minDiamonds: number;
  ticketPerDiamond: boolean;
  participants: GiftWheelParticipant[];
  totalTickets: number;
  totalDiamonds: number;
  spinning: boolean;
  rotationDeg: number;
  winner: GiftWheelParticipant | null;
}

export interface ArenaFighterState {
  name: string;
  hp: number;
  maxHp: number;
  energy: number;
  shieldUntil: number;
  pose: 'idle' | 'attack' | 'shield' | 'heal' | 'hit' | 'ko' | 'victory';
  poseUntil: number;
}

export interface ArenaCombatPop {
  id: string;
  target: 'streamer' | 'chat';
  text: string;
  tone: 'damage' | 'heal' | 'shield' | 'crit';
}

export interface ArenaDuelState {
  streamer: ArenaFighterState;
  chatBoss: ArenaFighterState;
  attackCooldownUntil: number;
  shieldCooldownUntil: number;
  healCooldownUntil: number;
  lastActor: {
    nickname: string;
    uniqueId: string;
    action: string;
  } | null;
  pops: ArenaCombatPop[];
  winner: 'streamer' | 'chat' | null;
  streamerWins: number;
  chatWins: number;
}

export interface DodgeProjectile {
  id: string;
  lane: number; // 0..4
  y: number; // 0 (top) -> 100 (ground)
  kind: 'fireball' | 'bomb' | 'bolt';
  senderNickname: string;
  resolved: boolean;
}

export interface DodgeStar {
  lane: number; // 0..4
  active: boolean;
}

export interface DodgeClashState {
  streamerLane: number; // 0..4
  facing: 'left' | 'right';
  hp: number;
  maxHp: number;
  shieldUntil: number;
  hitFlashUntil: number;
  score: number;
  dodgedCount: number;
  shotsFired: number;
  endsAt: number | null;
  durationSec: number;
  projectiles: DodgeProjectile[];
  bonusStar: DodgeStar | null;
  lastShooter: { nickname: string; lane: number } | null;
  winner: 'streamer' | 'chat' | null;
  streamerWins: number;
  chatWins: number;
}

export interface LiveGameState {
  activeGame: MiniGameId;
  phase: GamePhase;
  roundNumber: number;
  scoreboard: GameScoreEntry[];
  guessNumber: GuessNumberState;
  quiz: QuizState;
  likeTug: LikeTugState;
  wordBomb: WordBombState;
  poll: PollState;
  rps: RpsState;
  wheel: WheelState;
  arenaDuel: ArenaDuelState;
  dodgeClash: DodgeClashState;
  giftBoss: GiftBossState;
  giftAuction: GiftAuctionState;
  giftGoalRace: GiftGoalRaceState;
  giftWheel: GiftWheelState;
}

export interface LiveSessionState {
  status: ConnectionStatus;
  uniqueId: string;
  roomId: string;
  connectedAt: number | null;
  lastError: string | null;
  roomInfo: StreamerRoomInfo | null;
  availableGifts: AvailableGiftInfo[];
  metrics: LiveMetrics;
  timeSeries: TimeSeriesPoint[];
  recentChat: ChatMessageItem[];
  recentGifts: GiftEventItem[];
  recentActivity: ActivityEventItem[];
  questions: QuestionItem[];
  topGifters: TopGifter[];
  topChatters: TopChatter[];
  topLikers: TopLiker[];
  giftBreakdown: GiftBreakdownItem[];
  roomRanks: RoomRankContributor[];
  battleState: BattleState | null;
  recentRawEventNames: { event: string; timestamp: number; summary: string }[];
  gameState: LiveGameState;
}

export type ServerWsMessage =
  | { type: 'state:sync'; payload: LiveSessionState }
  | { type: 'status:change'; payload: { status: ConnectionStatus; uniqueId: string; roomId: string; connectedAt: number | null; lastError: string | null; roomInfo: StreamerRoomInfo | null; availableGifts: AvailableGiftInfo[] } }
  | { type: 'metrics:update'; payload: { metrics: LiveMetrics; timeSeriesPoint?: TimeSeriesPoint; roomRanks?: RoomRankContributor[]; topLikers?: TopLiker[] } }
  | { type: 'chat:new'; payload: { message: ChatMessageItem; topChatters: TopChatter[] } }
  | { type: 'gift:event'; payload: { gift: GiftEventItem; isUpdate: boolean; topGifters: TopGifter[]; giftBreakdown: GiftBreakdownItem[] } }
  | { type: 'activity:new'; payload: ActivityEventItem }
  | { type: 'question:new'; payload: QuestionItem }
  | { type: 'battle:update'; payload: BattleState | null }
  | { type: 'raw:event'; payload: { event: string; timestamp: number; summary: string } }
  | { type: 'game:state'; payload: LiveGameState };
