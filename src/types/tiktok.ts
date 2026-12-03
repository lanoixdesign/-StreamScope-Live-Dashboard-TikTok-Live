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
  | { type: 'raw:event'; payload: { event: string; timestamp: number; summary: string } };
