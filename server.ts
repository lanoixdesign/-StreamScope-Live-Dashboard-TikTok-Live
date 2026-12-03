import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  TikTokLiveConnection,
  WebcastEvent,
  ControlEvent,
  validateAndNormalizeUniqueId,
} from 'tiktok-live-connector';
import type {
  ActivityEventItem,
  AvailableGiftInfo,
  BattleState,
  ChatMessageItem,
  ConnectionStatus,
  GiftBreakdownItem,
  GiftEventItem,
  LiveMetrics,
  LiveSessionState,
  LiveUser,
  QuestionItem,
  RoomRankContributor,
  ServerWsMessage,
  StreamerRoomInfo,
  TimeSeriesPoint,
  TopChatter,
  TopGifter,
  TopLiker,
} from './src/types/tiktok.ts';
import { LiveGamesEngine } from './server/gamesEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_CHAT_HISTORY = 250;
const MAX_GIFT_HISTORY = 150;
const MAX_ACTIVITY_HISTORY = 200;
const MAX_QUESTIONS = 100;
const MAX_TIME_SERIES = 180; // 30 minutes at 10s resolution
const MAX_RAW_EVENTS = 120;

let activeConnection: TikTokLiveConnection | null = null;
let metricsInterval: NodeJS.Timeout | null = null;

// Rolling windows for per-minute rates
let recentMessageTimestamps: number[] = [];
let recentLikeEvents: { ts: number; count: number }[] = [];

// Interval delta accumulators for timeSeries
let intervalMsgDelta = 0;
let intervalLikesDelta = 0;
let intervalDiamondsDelta = 0;
let intervalJoinsDelta = 0;

// Aggregation maps
const gifterMap = new Map<string, TopGifter>();
const chatterMap = new Map<string, TopChatter>();
const likerMap = new Map<string, TopLiker>();
const giftBreakdownMap = new Map<string, GiftBreakdownItem>();
const activeGiftStreaks = new Map<
  string,
  {
    giftItemId: string;
    lastAppliedRepeat: number;
    unitDiamonds: number;
    giftId: string;
    giftName: string;
    giftImageUrl: string;
    userKey: string;
    countedGiftEvent: boolean;
  }
>();

function createEmptyMetrics(): LiveMetrics {
  return {
    currentViewers: 0,
    peakViewers: 0,
    totalLikes: 0,
    totalDiamonds: 0,
    totalMessages: 0,
    totalGifts: 0,
    totalJoins: 0,
    totalFollows: 0,
    totalShares: 0,
    totalSubscribes: 0,
    messagesPerMinute: 0,
    likesPerMinute: 0,
  };
}

const gamesEngine = new LiveGamesEngine((gameState) => {
  sessionState.gameState = gameState;
  broadcast({ type: 'game:state', payload: gameState });
});

let sessionState: LiveSessionState = {
  status: 'disconnected',
  uniqueId: '',
  roomId: '',
  connectedAt: null,
  lastError: null,
  roomInfo: null,
  availableGifts: [],
  metrics: createEmptyMetrics(),
  timeSeries: [],
  recentChat: [],
  recentGifts: [],
  recentActivity: [],
  questions: [],
  topGifters: [],
  topChatters: [],
  topLikers: [],
  giftBreakdown: [],
  roomRanks: [],
  battleState: null,
  recentRawEventNames: [],
  gameState: gamesEngine.state,
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatTimeLabel(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function extractImageUrl(img: any): string {
  if (!img) return '';
  if (typeof img === 'string') return img;
  if (Array.isArray(img.urlList) && img.urlList.length > 0) return img.urlList[0];
  if (Array.isArray(img.url_list) && img.url_list.length > 0) return img.url_list[0];
  if (typeof img.uri === 'string' && img.uri.startsWith('http')) return img.uri;
  return '';
}

function extractUser(rawUser: any): LiveUser {
  if (!rawUser) {
    return {
      userId: 'unknown',
      uniqueId: 'anonyme',
      nickname: 'Utilisateur',
      avatarUrl: '',
      verified: false,
      isModerator: false,
      isSubscriber: false,
      isFollower: false,
      gifterLevel: 0,
      teamMemberLevel: 0,
    };
  }

  const userId = String(rawUser.userId || rawUser.id || rawUser.secUid || 'unknown');
  const uniqueId = String(rawUser.uniqueId || rawUser.displayId || rawUser.nickname || 'utilisateur');
  const nickname = String(rawUser.nickname || uniqueId);
  const avatarUrl =
    rawUser.profilePictureUrl ||
    extractImageUrl(rawUser.avatarThumb) ||
    extractImageUrl(rawUser.avatarMedium) ||
    extractImageUrl(rawUser.avatarLarge) ||
    '';

  const followStatus = Number(rawUser.followInfo?.followStatus ?? rawUser.followStatus ?? 0);
  const gifterLevel = Number(rawUser.payGrade?.level ?? rawUser.gifterLevel ?? 0);
  const teamMemberLevel = Number(rawUser.fansClub?.data?.level ?? rawUser.fansClubInfo?.level ?? 0);

  return {
    userId,
    uniqueId,
    nickname,
    avatarUrl,
    verified: Boolean(rawUser.verified),
    isModerator: Boolean(rawUser.userAttr?.isAdmin || rawUser.isModerator),
    isSubscriber: Boolean(rawUser.subscribeInfo?.isSubscribedToAnchor || rawUser.isSubscriber),
    isFollower: followStatus >= 1 || Boolean(rawUser.isFollower),
    gifterLevel,
    teamMemberLevel,
  };
}

function extractRoomInfo(raw: any, fallbackUniqueId: string, fallbackRoomId: string): StreamerRoomInfo | null {
  if (!raw) return null;
  const info = raw.data ? raw.data : raw;
  const owner = info.owner || {};
  return {
    roomId: String(info.id_str || info.id || fallbackRoomId || ''),
    title: String(info.title || `Live de @${fallbackUniqueId}`),
    coverUrl: extractImageUrl(info.cover) || extractImageUrl(owner.avatar_large) || '',
    createTime: Number(info.create_time || 0),
    status: Number(info.status || 2),
    hlsUrl: String(info.stream_url?.hls_pull_url || ''),
    host: {
      userId: String(owner.id_str || owner.id || ''),
      uniqueId: String(owner.display_id || owner.unique_id || fallbackUniqueId),
      nickname: String(owner.nickname || fallbackUniqueId),
      avatarUrl:
        extractImageUrl(owner.avatar_thumb) ||
        extractImageUrl(owner.avatar_medium) ||
        extractImageUrl(owner.avatar_large) ||
        '',
      bio: String(owner.bio_description || ''),
      followerCount: Number(owner.follow_info?.follower_count || 0),
      followingCount: Number(owner.follow_info?.following_count || 0),
      verified: Boolean(owner.verified),
    },
    stats: {
      totalUser: Number(info.stats?.total_user || info.user_count || 0),
      likeCount: Number(info.like_count || info.stats?.like_count || 0),
    },
  };
}

function extractAvailableGifts(rawGifts: any): AvailableGiftInfo[] {
  if (!Array.isArray(rawGifts)) return [];
  return rawGifts
    .map((g: any) => ({
      id: String(g.id || ''),
      name: String(g.name || 'Cadeau'),
      diamondCount: Number(g.diamond_count ?? g.diamondCount ?? 0),
      imageUrl: extractImageUrl(g.image) || extractImageUrl(g.icon) || '',
      type: Number(g.type || 0),
    }))
    .filter((g) => g.id)
    .sort((a, b) => b.diamondCount - a.diamondCount);
}

function getSortedTopGifters(): TopGifter[] {
  return Array.from(gifterMap.values())
    .sort((a, b) => b.totalDiamonds - a.totalDiamonds || b.giftCount - a.giftCount)
    .slice(0, 50);
}

function getSortedTopChatters(): TopChatter[] {
  return Array.from(chatterMap.values())
    .sort((a, b) => b.messageCount - a.messageCount)
    .slice(0, 50);
}

function getSortedTopLikers(): TopLiker[] {
  return Array.from(likerMap.values())
    .sort((a, b) => b.likeCount - a.likeCount)
    .slice(0, 50);
}

function getSortedGiftBreakdown(): GiftBreakdownItem[] {
  return Array.from(giftBreakdownMap.values())
    .sort((a, b) => b.totalDiamonds - a.totalDiamonds || b.totalCount - a.totalCount)
    .slice(0, 100);
}

function resetAnalyticsData(preserveConnectionMeta = true): void {
  gifterMap.clear();
  chatterMap.clear();
  likerMap.clear();
  giftBreakdownMap.clear();
  activeGiftStreaks.clear();
  recentMessageTimestamps = [];
  recentLikeEvents = [];
  intervalMsgDelta = 0;
  intervalLikesDelta = 0;
  intervalDiamondsDelta = 0;
  intervalJoinsDelta = 0;

  sessionState = {
    ...sessionState,
    uniqueId: preserveConnectionMeta ? sessionState.uniqueId : '',
    roomId: preserveConnectionMeta ? sessionState.roomId : '',
    connectedAt: preserveConnectionMeta && sessionState.status === 'connected' ? Date.now() : null,
    metrics: createEmptyMetrics(),
    timeSeries: [],
    recentChat: [],
    recentGifts: [],
    recentActivity: [],
    questions: [],
    topGifters: [],
    topChatters: [],
    topLikers: [],
    giftBreakdown: [],
    roomRanks: [],
    battleState: null,
    recentRawEventNames: [],
    gameState: gamesEngine.state,
  };
}

function formatConnectorError(err: any, uniqueId: string): string {
  const name = err?.name || '';
  const msg = String(err?.message || err || 'Erreur inconnue');

  if (name === 'UserOfflineError' || /offline|isn't online|not live/i.test(msg)) {
    return `@${uniqueId} n'est pas en direct actuellement (statut hors ligne).`;
  }
  if (name === 'InvalidUniqueIdError') {
    return `Le nom d'utilisateur "${uniqueId}" est invalide. Vérifiez l'identifiant TikTok.`;
  }
  if (name === 'SignatureRateLimitError' || /rate limit|429/i.test(msg)) {
    return `Limite de requêtes atteinte sur le service de signature Euler Stream. Patientez quelques instants avant de réessayer.`;
  }
  if (name === 'ConnectTimeoutError' || /timeout/i.test(msg)) {
    return `Délai de connexion dépassé lors de la tentative de connexion au live de @${uniqueId}.`;
  }
  if (name === 'SignAPIError' || name === 'PremiumFeatureError' || /Business plan|402|403/i.test(msg)) {
    return `Accès restreint sur le service de signature Webcast (${msg}).`;
  }
  return msg;
}

const wss = new WebSocketServer({ noServer: true });

function broadcast(msg: ServerWsMessage): void {
  const data = JSON.stringify(msg);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

function pushRawEvent(event: string, summary: string): void {
  const entry = { event, timestamp: Date.now(), summary };
  sessionState.recentRawEventNames = [entry, ...sessionState.recentRawEventNames].slice(0, MAX_RAW_EVENTS);
  broadcast({ type: 'raw:event', payload: entry });
}

function pushActivity(item: Omit<ActivityEventItem, 'id' | 'timestamp'>): void {
  const activity: ActivityEventItem = {
    id: makeId('act'),
    timestamp: Date.now(),
    ...item,
  };
  sessionState.recentActivity = [activity, ...sessionState.recentActivity].slice(0, MAX_ACTIVITY_HISTORY);
  broadcast({ type: 'activity:new', payload: activity });
}

function computeRollingRates(): void {
  const cutoff = Date.now() - 60_000;
  recentMessageTimestamps = recentMessageTimestamps.filter((t) => t >= cutoff);
  recentLikeEvents = recentLikeEvents.filter((e) => e.ts >= cutoff);

  sessionState.metrics.messagesPerMinute = recentMessageTimestamps.length;
  sessionState.metrics.likesPerMinute = recentLikeEvents.reduce((acc, e) => acc + e.count, 0);
}

function startMetricsTicker(): void {
  stopMetricsTicker();
  metricsInterval = setInterval(() => {
    if (sessionState.status !== 'connected') return;
    computeRollingRates();
    const now = Date.now();
    const point: TimeSeriesPoint = {
      timestamp: now,
      label: formatTimeLabel(now),
      viewers: sessionState.metrics.currentViewers,
      messages: intervalMsgDelta,
      likesDelta: intervalLikesDelta,
      diamondsDelta: intervalDiamondsDelta,
      joins: intervalJoinsDelta,
    };
    intervalMsgDelta = 0;
    intervalLikesDelta = 0;
    intervalDiamondsDelta = 0;
    intervalJoinsDelta = 0;

    sessionState.timeSeries = [...sessionState.timeSeries, point].slice(-MAX_TIME_SERIES);
    broadcast({
      type: 'metrics:update',
      payload: {
        metrics: { ...sessionState.metrics },
        timeSeriesPoint: point,
      },
    });
  }, 10_000);
}

function stopMetricsTicker(): void {
  if (metricsInterval) {
    clearInterval(metricsInterval);
    metricsInterval = null;
  }
}

async function disconnectCurrent(): Promise<void> {
  stopMetricsTicker();
  if (activeConnection) {
    const conn = activeConnection;
    activeConnection = null;
    try {
      conn.removeAllListeners();
      await conn.disconnect();
    } catch {
      // Ignore disconnect cleanup errors
    }
  }
}

function broadcastStatus(): void {
  broadcast({
    type: 'status:change',
    payload: {
      status: sessionState.status,
      uniqueId: sessionState.uniqueId,
      roomId: sessionState.roomId,
      connectedAt: sessionState.connectedAt,
      lastError: sessionState.lastError,
      roomInfo: sessionState.roomInfo,
      availableGifts: sessionState.availableGifts,
    },
  });
}

async function connectToTikTokLive(rawUsername: string, processInitialData = true): Promise<void> {
  const uniqueId = validateAndNormalizeUniqueId(rawUsername.trim());

  await disconnectCurrent();
  resetAnalyticsData(false);

  sessionState.status = 'connecting';
  sessionState.uniqueId = uniqueId;
  sessionState.lastError = null;
  broadcastStatus();

  const signApiKey = process.env.EULER_SIGN_API_KEY?.trim() || undefined;
  const connection = new TikTokLiveConnection(uniqueId, {
    processInitialData,
    fetchRoomInfoOnConnect: true,
    enableExtendedGiftInfo: false,
    ...(signApiKey ? { signApiKey } : {}),
  });

  activeConnection = connection;

  connection.on(ControlEvent.CONNECTED, async (state) => {
    if (activeConnection !== connection) return;
    sessionState.status = 'connected';
    sessionState.roomId = state.roomId || '';
    sessionState.connectedAt = Date.now();
    sessionState.lastError = null;
    sessionState.roomInfo = extractRoomInfo(state.roomInfo, uniqueId, state.roomId);
    sessionState.availableGifts = extractAvailableGifts(state.availableGifts);

    if (sessionState.roomInfo?.stats?.likeCount) {
      sessionState.metrics.totalLikes = sessionState.roomInfo.stats.likeCount;
    }

    pushRawEvent('connected', `Room ${state.roomId} connectée`);
    pushActivity({
      type: 'system',
      title: `Connexion établie avec @${uniqueId}`,
      detail: `Room ID ${state.roomId}`,
    });
    broadcastStatus();
    startMetricsTicker();

    // Best-effort unsigned gift list fetch (never blocks or fails the connection)
    if (sessionState.availableGifts.length === 0 && state.roomId) {
      try {
        const res = await connection.webClient.getJsonObjectFromWebcastApi(
          'gift/list/',
          { ...connection.webClient.clientParams, room_id: state.roomId },
          false
        );
        const gifts = extractAvailableGifts(res?.data?.gifts);
        if (gifts.length > 0 && activeConnection === connection) {
          sessionState.availableGifts = gifts;
          broadcastStatus();
        }
      } catch {
        // Unsigned gift list may be empty depending on region; gifts will still populate from live events
      }
    }
  });

  connection.on(ControlEvent.DISCONNECTED, ({ code, reason }) => {
    if (activeConnection !== connection) return;
    stopMetricsTicker();
    sessionState.status = 'disconnected';
    pushRawEvent('disconnected', `Code ${code}${reason ? ` · ${reason}` : ''}`);
    pushActivity({
      type: 'system',
      title: 'Flux déconnecté',
      detail: reason ? `${reason} (code ${code})` : `Code ${code}`,
    });
    broadcastStatus();
  });

  connection.on(ControlEvent.ERROR, (err: any) => {
    if (activeConnection !== connection) return;
    const message = formatConnectorError(err?.exception || err, uniqueId);
    pushRawEvent('error', message);
    // Only transition to error state if not currently connected
    if (sessionState.status !== 'connected') {
      sessionState.status = 'error';
      sessionState.lastError = message;
      broadcastStatus();
    }
  });

  // CHAT
  connection.on(WebcastEvent.CHAT, (data: any) => {
    if (activeConnection !== connection) return;
    const now = Date.now();
    const user = extractUser(data.user);
    const comment = String(data.content ?? data.comment ?? '').trim();
    if (!comment) return;

    const emotes = Array.isArray(data.emotes)
      ? data.emotes.map((e: any) => ({
          emoteId: String(e.emote?.emoteId || e.emoteId || ''),
          imageUrl: extractImageUrl(e.emote?.image),
        }))
      : [];

    const chatMsg: ChatMessageItem = {
      id: makeId('msg'),
      timestamp: now,
      user,
      comment,
      emotes,
    };

    sessionState.metrics.totalMessages += 1;
    intervalMsgDelta += 1;
    recentMessageTimestamps.push(now);
    computeRollingRates();

    const chatterKey = user.userId !== 'unknown' ? user.userId : user.uniqueId;
    const existing = chatterMap.get(chatterKey);
    if (existing) {
      existing.messageCount += 1;
      existing.lastMessage = comment;
      if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
    } else {
      chatterMap.set(chatterKey, {
        userId: user.userId,
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        messageCount: 1,
        lastMessage: comment,
      });
    }

    sessionState.recentChat = [chatMsg, ...sessionState.recentChat].slice(0, MAX_CHAT_HISTORY);
    sessionState.topChatters = getSortedTopChatters();

    pushRawEvent('chat', `@${user.uniqueId}: ${comment.slice(0, 60)}`);
    broadcast({
      type: 'chat:new',
      payload: {
        message: chatMsg,
        topChatters: sessionState.topChatters,
      },
    });
    broadcast({
      type: 'metrics:update',
      payload: { metrics: { ...sessionState.metrics } },
    });
    gamesEngine.handleChat(user, comment);
  });

  // GIFT (with accurate streak deduplication)
  connection.on(WebcastEvent.GIFT, (data: any) => {
    if (activeConnection !== connection) return;
    const now = Date.now();
    const user = extractUser(data.user);
    const giftId = String(data.giftId || data.gift?.id || '0');
    const giftDetails = data.gift || data.giftDetails || data.extendedGiftInfo || {};
    const catalogMatch = sessionState.availableGifts.find((g) => g.id === giftId);

    const giftName = String(
      giftDetails.name || giftDetails.giftName || catalogMatch?.name || `Cadeau #${giftId}`
    );
    const unitDiamonds = Number(
      giftDetails.diamondCount ?? giftDetails.diamond_count ?? catalogMatch?.diamondCount ?? 0
    );
    const giftType = Number(giftDetails.type ?? giftDetails.giftType ?? catalogMatch?.type ?? 0);
    const giftImageUrl =
      extractImageUrl(giftDetails.image) ||
      extractImageUrl(giftDetails.icon) ||
      giftDetails.giftPictureUrl ||
      catalogMatch?.imageUrl ||
      '';

    if (giftId !== '0' && !catalogMatch) {
      sessionState.availableGifts = [
        ...sessionState.availableGifts,
        {
          id: giftId,
          name: giftName,
          diamondCount: unitDiamonds,
          imageUrl: giftImageUrl,
          type: giftType,
        },
      ].sort((a, b) => b.diamondCount - a.diamondCount);
    }

    const repeatCount = Math.max(1, Number(data.repeatCount || 1));
    const repeatEnd = Boolean(data.repeatEnd);
    const userKey = user.userId !== 'unknown' ? user.userId : user.uniqueId;
    const groupKey = String(data.groupId || 'default');
    const streakKey = `${userKey}:${giftId}:${groupKey}`;

    const existingStreak = activeGiftStreaks.get(streakKey);
    let deltaRepeat = repeatCount;
    let giftItemId = makeId('gift');
    let isUpdate = false;
    let isNewGiftEvent = true;

    if (existingStreak) {
      deltaRepeat = Math.max(0, repeatCount - existingStreak.lastAppliedRepeat);
      existingStreak.lastAppliedRepeat = Math.max(existingStreak.lastAppliedRepeat, repeatCount);
      giftItemId = existingStreak.giftItemId;
      isUpdate = true;
      isNewGiftEvent = false;
    } else if (!repeatEnd && giftType === 1) {
      activeGiftStreaks.set(streakKey, {
        giftItemId,
        lastAppliedRepeat: repeatCount,
        unitDiamonds,
        giftId,
        giftName,
        giftImageUrl,
        userKey,
        countedGiftEvent: true,
      });
    }

    if (repeatEnd) {
      activeGiftStreaks.delete(streakKey);
    }

    const deltaDiamonds = deltaRepeat * unitDiamonds;
    const finalRepeatCount = existingStreak
      ? Math.max(existingStreak.lastAppliedRepeat, repeatCount)
      : repeatCount;

    if (isNewGiftEvent) {
      sessionState.metrics.totalGifts += 1;
    }
    sessionState.metrics.totalDiamonds += deltaDiamonds;
    intervalDiamondsDelta += deltaDiamonds;

    // Update top gifters
    if (deltaRepeat > 0 || isNewGiftEvent) {
      const gifter = gifterMap.get(userKey);
      if (gifter) {
        gifter.totalDiamonds += deltaDiamonds;
        if (isNewGiftEvent) gifter.giftCount += 1;
        gifter.lastGiftName = giftName;
        if (user.avatarUrl) gifter.avatarUrl = user.avatarUrl;
      } else {
        gifterMap.set(userKey, {
          userId: user.userId,
          uniqueId: user.uniqueId,
          nickname: user.nickname,
          avatarUrl: user.avatarUrl,
          totalDiamonds: deltaDiamonds,
          giftCount: 1,
          lastGiftName: giftName,
        });
      }

      // Update gift breakdown
      const bd = giftBreakdownMap.get(giftId);
      if (bd) {
        bd.totalCount += deltaRepeat;
        bd.totalDiamonds += deltaDiamonds;
        if (!bd.giftImageUrl && giftImageUrl) bd.giftImageUrl = giftImageUrl;
      } else {
        giftBreakdownMap.set(giftId, {
          giftId,
          giftName,
          giftImageUrl,
          unitDiamonds,
          totalCount: deltaRepeat,
          totalDiamonds: deltaDiamonds,
        });
      }
    }

    const giftItem: GiftEventItem = {
      id: giftItemId,
      streakKey,
      timestamp: now,
      user,
      giftId,
      giftName,
      giftImageUrl,
      diamondCount: unitDiamonds,
      repeatCount: finalRepeatCount,
      totalDiamonds: finalRepeatCount * unitDiamonds,
      giftType,
      repeatEnd,
    };

    if (isUpdate) {
      const idx = sessionState.recentGifts.findIndex((g) => g.id === giftItemId);
      if (idx !== -1) {
        sessionState.recentGifts[idx] = giftItem;
      } else {
        sessionState.recentGifts = [giftItem, ...sessionState.recentGifts].slice(0, MAX_GIFT_HISTORY);
      }
    } else {
      sessionState.recentGifts = [giftItem, ...sessionState.recentGifts].slice(0, MAX_GIFT_HISTORY);
    }

    sessionState.topGifters = getSortedTopGifters();
    sessionState.giftBreakdown = getSortedGiftBreakdown();

    pushRawEvent('gift', `@${user.uniqueId} → ${giftName} x${finalRepeatCount} (${giftItem.totalDiamonds} 💎)`);
    broadcast({
      type: 'gift:event',
      payload: {
        gift: giftItem,
        isUpdate,
        topGifters: sessionState.topGifters,
        giftBreakdown: sessionState.giftBreakdown,
      },
    });
    broadcast({
      type: 'metrics:update',
      payload: { metrics: { ...sessionState.metrics } },
    });
    if (deltaRepeat > 0) {
      gamesEngine.handleGift(user, {
        giftId,
        giftName,
        giftImageUrl,
        unitDiamonds,
        repeatCount: deltaRepeat,
        diamonds: deltaDiamonds,
      });
    }
  });

  // ROOM USER (Viewer count + Top Contributors)
  connection.on(WebcastEvent.ROOM_USER, (data: any) => {
    if (activeConnection !== connection) return;
    const viewerCount = Number(data.total ?? data.viewerCount ?? 0);
    sessionState.metrics.currentViewers = viewerCount;
    if (viewerCount > sessionState.metrics.peakViewers) {
      sessionState.metrics.peakViewers = viewerCount;
    }

    const rawRanks = Array.isArray(data.ranks) ? data.ranks : Array.isArray(data.ranksList) ? data.ranksList : [];
    const roomRanks: RoomRankContributor[] = rawRanks.slice(0, 20).map((r: any, idx: number) => ({
      rank: Number(r.rank || idx + 1),
      score: Number(r.score ?? r.coinCount ?? 0),
      user: extractUser(r.user),
    }));
    sessionState.roomRanks = roomRanks;

    pushRawEvent('roomUser', `${viewerCount} spectateurs`);
    broadcast({
      type: 'metrics:update',
      payload: {
        metrics: { ...sessionState.metrics },
        roomRanks,
      },
    });
  });

  // LIKE
  connection.on(WebcastEvent.LIKE, (data: any) => {
    if (activeConnection !== connection) return;
    const now = Date.now();
    const user = extractUser(data.user);
    const count = Number(data.count ?? data.likeCount ?? 1);
    const total = Number(data.total ?? data.totalLikeCount ?? 0);

    if (total > sessionState.metrics.totalLikes) {
      sessionState.metrics.totalLikes = total;
    } else {
      sessionState.metrics.totalLikes += count;
    }
    intervalLikesDelta += count;
    recentLikeEvents.push({ ts: now, count });
    computeRollingRates();

    const likerKey = user.userId !== 'unknown' ? user.userId : user.uniqueId;
    const existingLiker = likerMap.get(likerKey);
    if (existingLiker) {
      existingLiker.likeCount += count;
      if (user.avatarUrl) existingLiker.avatarUrl = user.avatarUrl;
    } else {
      likerMap.set(likerKey, {
        userId: user.userId,
        uniqueId: user.uniqueId,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        likeCount: count,
      });
    }
    sessionState.topLikers = getSortedTopLikers();

    pushRawEvent('like', `@${user.uniqueId} +${count} j'aime (total: ${sessionState.metrics.totalLikes})`);
    pushActivity({
      type: 'like',
      user,
      title: `a envoyé ${count} j'aime`,
      value: count,
    });
    broadcast({
      type: 'metrics:update',
      payload: {
        metrics: { ...sessionState.metrics },
        topLikers: sessionState.topLikers,
      },
    });
    gamesEngine.handleLike(user, count);
  });

  // MEMBER JOIN
  connection.on(WebcastEvent.MEMBER, (data: any) => {
    if (activeConnection !== connection) return;
    const user = extractUser(data.user);
    sessionState.metrics.totalJoins += 1;
    intervalJoinsDelta += 1;

    if (Number(data.memberCount) > 0 && sessionState.metrics.currentViewers === 0) {
      sessionState.metrics.currentViewers = Number(data.memberCount);
    }

    pushRawEvent('member', `@${user.uniqueId} a rejoint le live`);
    pushActivity({
      type: 'member',
      user,
      title: 'a rejoint le live',
    });
    broadcast({
      type: 'metrics:update',
      payload: { metrics: { ...sessionState.metrics } },
    });
  });

  // FOLLOW
  connection.on(WebcastEvent.FOLLOW, (data: any) => {
    if (activeConnection !== connection) return;
    const user = extractUser(data.user);
    sessionState.metrics.totalFollows += 1;
    pushRawEvent('follow', `@${user.uniqueId} s'est abonné(e)`);
    pushActivity({
      type: 'follow',
      user,
      title: "s'est abonné(e) au créateur",
    });
    broadcast({
      type: 'metrics:update',
      payload: { metrics: { ...sessionState.metrics } },
    });
  });

  // SHARE
  connection.on(WebcastEvent.SHARE, (data: any) => {
    if (activeConnection !== connection) return;
    const user = extractUser(data.user);
    sessionState.metrics.totalShares += 1;
    pushRawEvent('share', `@${user.uniqueId} a partagé le live`);
    pushActivity({
      type: 'share',
      user,
      title: 'a partagé le live',
    });
    broadcast({
      type: 'metrics:update',
      payload: { metrics: { ...sessionState.metrics } },
    });
  });

  // SUBSCRIBE / SUPER FAN
  connection.on(WebcastEvent.SUB_NOTIFY, (data: any) => {
    if (activeConnection !== connection) return;
    const user = extractUser(data.user);
    sessionState.metrics.totalSubscribes += 1;
    pushRawEvent('subNotify', `@${user.uniqueId} nouvel abonnement`);
    pushActivity({
      type: 'subscribe',
      user,
      title: "s'est abonné(e) (Sub)",
    });
    broadcast({
      type: 'metrics:update',
      payload: { metrics: { ...sessionState.metrics } },
    });
  });

  // QUESTION NEW
  connection.on(WebcastEvent.QUESTION_NEW, (data: any) => {
    if (activeConnection !== connection) return;
    const details = data.data || data.details || {};
    const user = extractUser(details.user);
    const questionText = String(details.content || details.questionText || '').trim();
    if (!questionText) return;

    const qItem: QuestionItem = {
      id: String(details.questionId || makeId('q')),
      timestamp: Date.now(),
      user,
      questionText,
    };
    sessionState.questions = [qItem, ...sessionState.questions].slice(0, MAX_QUESTIONS);
    pushRawEvent('questionNew', `@${user.uniqueId}: ${questionText.slice(0, 60)}`);
    pushActivity({
      type: 'question',
      user,
      title: 'a posé une question',
      detail: questionText,
    });
    broadcast({ type: 'question:new', payload: qItem });
  });

  // ENVELOPE (Treasure Box)
  connection.on(WebcastEvent.ENVELOPE, (data: any) => {
    if (activeConnection !== connection) return;
    const env = data.envelopeInfo;
    if (!env) return;
    pushRawEvent('envelope', `Coffre de ${env.sendUserName || 'créateur'} (${env.diamondCount} diamants)`);
    pushActivity({
      type: 'envelope',
      title: `Coffre au trésor envoyé par ${env.sendUserName || 'un spectateur'}`,
      detail: `${env.diamondCount} diamants · ${env.peopleCount} gagnants`,
      value: Number(env.diamondCount || 0),
    });
  });

  // LINK MIC BATTLE & ARMIES (PK Battles)
  connection.on(WebcastEvent.LINK_MIC_BATTLE, (data: any) => {
    if (activeConnection !== connection) return;
    const anchors = Object.values(data.anchorInfo || {}) as any[];
    const participants = anchors.map((a: any) => ({
      userId: String(a.user?.id || a.user?.userId || ''),
      uniqueId: String(a.user?.displayId || a.user?.uniqueId || 'hote'),
      nickname: String(a.user?.nickName || a.user?.nickname || 'Participant'),
      avatarUrl: extractImageUrl(a.user?.avatarThumb),
      points: 0,
    }));

    const battle: BattleState = {
      battleId: String(data.battleId || makeId('battle')),
      active: true,
      startedAt: Date.now(),
      participants,
    };
    sessionState.battleState = battle;
    pushRawEvent('linkMicBattle', `Battle démarrée (${participants.map((p) => p.nickname).join(' vs ')})`);
    pushActivity({
      type: 'battle',
      title: 'Battle PK démarrée',
      detail: participants.map((p) => p.nickname).join(' vs '),
    });
    broadcast({ type: 'battle:update', payload: battle });
  });

  connection.on(WebcastEvent.LINK_MIC_ARMIES, (data: any) => {
    if (activeConnection !== connection) return;
    if (!sessionState.battleState) return;
    const armies = Object.entries(data.battleArmies || {}) as [string, any][];
    if (armies.length > 0) {
      const updated = sessionState.battleState.participants.map((p) => {
        const match = armies.find(([uid]) => uid === p.userId);
        return match ? { ...p, points: Number(match[1]?.hostScore ?? p.points) } : p;
      });
      sessionState.battleState = {
        ...sessionState.battleState,
        participants: updated,
      };
      broadcast({ type: 'battle:update', payload: sessionState.battleState });
    }
  });

  // ROOM PIN
  connection.on(WebcastEvent.ROOM_PIN, (data: any) => {
    if (activeConnection !== connection) return;
    const pinnedText = data.chatMessage?.content || data.giftMessage?.gift?.name || 'Message épinglé';
    pushRawEvent('roomPin', pinnedText);
    pushActivity({
      type: 'pin',
      user: data.operator ? extractUser(data.operator) : undefined,
      title: 'Message épinglé dans le salon',
      detail: pinnedText,
    });
  });

  // GOAL UPDATE
  connection.on(WebcastEvent.GOAL_UPDATE, (data: any) => {
    if (activeConnection !== connection) return;
    const desc = data.goal?.description || 'Objectif du live mis à jour';
    pushRawEvent('goalUpdate', desc);
    pushActivity({
      type: 'goal',
      title: 'Objectif mis à jour',
      detail: desc,
    });
  });

  // STREAM END
  connection.on(WebcastEvent.STREAM_END, () => {
    if (activeConnection !== connection) return;
    stopMetricsTicker();
    sessionState.status = 'disconnected';
    pushRawEvent('streamEnd', 'Le live a été terminé par le créateur');
    pushActivity({
      type: 'system',
      title: 'Le live est terminé',
      detail: `@${uniqueId} a coupé la diffusion`,
    });
    broadcastStatus();
  });

  try {
    await connection.connect();
  } catch (err: any) {
    if (activeConnection === connection) {
      stopMetricsTicker();
      const message = formatConnectorError(err, uniqueId);
      sessionState.status = 'error';
      sessionState.lastError = message;
      activeConnection = null;
      broadcastStatus();
      throw new Error(message);
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', `http://${request.headers.host}`).pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (wsClient) => {
        wss.emit('connection', wsClient, request);
      });
    } else {
      // Let Vite HMR handle any other upgrade or close
      if (process.env.NODE_ENV === 'production') {
        socket.destroy();
      }
    }
  });

  wss.on('connection', (wsClient) => {
    const syncMsg: ServerWsMessage = { type: 'state:sync', payload: sessionState };
    wsClient.send(JSON.stringify(syncMsg));
  });

  // REST API Routes
  app.get('/api/state', (_req, res) => {
    res.json(sessionState);
  });

  app.post('/api/connect', async (req, res) => {
    const { uniqueId, processInitialData = true } = req.body || {};
    if (!uniqueId || typeof uniqueId !== 'string' || !uniqueId.trim()) {
      res.status(400).json({ error: "Veuillez saisir un nom d'utilisateur TikTok (@pseudo)." });
      return;
    }

    try {
      await connectToTikTokLive(uniqueId, Boolean(processInitialData));
      res.json({ ok: true, state: sessionState });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Impossible de se connecter au live TikTok.' });
    }
  });

  app.post('/api/disconnect', async (_req, res) => {
    await disconnectCurrent();
    sessionState.status = 'disconnected';
    broadcastStatus();
    res.json({ ok: true });
  });

  app.post('/api/reset-stats', (_req, res) => {
    resetAnalyticsData(true);
    broadcast({ type: 'state:sync', payload: sessionState });
    res.json({ ok: true, state: sessionState });
  });

  app.get('/api/games/state', (_req, res) => {
    res.json(gamesEngine.state);
  });

  app.post('/api/games/action', (req, res) => {
    const { action, payload } = req.body || {};
    if (!action || typeof action !== 'string') {
      res.status(400).json({ error: 'Action de jeu invalide.' });
      return;
    }
    const updated = gamesEngine.handleAction(action, payload);
    res.json({ ok: true, gameState: updated });
  });

  app.get('/api/check-live/:uniqueId', async (req, res) => {
    const raw = req.params.uniqueId || '';
    try {
      const normalized = validateAndNormalizeUniqueId(raw.trim());
      const signApiKey = process.env.EULER_SIGN_API_KEY?.trim() || undefined;
      const probe = new TikTokLiveConnection(normalized, {
        ...(signApiKey ? { signApiKey } : {}),
      });
      const isLive = await probe.fetchIsLive();
      let roomInfo: StreamerRoomInfo | null = null;
      if (isLive) {
        try {
          const rawInfo = await probe.fetchRoomInfo();
          roomInfo = extractRoomInfo(rawInfo, normalized, probe.roomId || '');
        } catch {
          // Optional metadata
        }
      }
      res.json({ uniqueId: normalized, isLive, roomInfo });
    } catch (err: any) {
      res.status(400).json({ error: formatConnectorError(err, raw) });
    }
  });

  app.get('/api/export', (req, res) => {
    const format = String(req.query.format || 'json').toLowerCase();
    const safeName = sessionState.uniqueId || 'session';
    if (format === 'csv') {
      const escapeCsv = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [
        ['Horodatage', 'Type', 'Pseudo', 'Nom', 'Contenu / Cadeau', 'Valeur (Diamants)'].join(','),
        ...sessionState.recentChat.map((m) =>
          [
            new Date(m.timestamp).toISOString(),
            'chat',
            m.user.uniqueId,
            m.user.nickname,
            m.comment,
            0,
          ]
            .map(escapeCsv)
            .join(',')
        ),
        ...sessionState.recentGifts.map((g) =>
          [
            new Date(g.timestamp).toISOString(),
            'gift',
            g.user.uniqueId,
            g.user.nickname,
            `${g.giftName} x${g.repeatCount}`,
            g.totalDiamonds,
          ]
            .map(escapeCsv)
            .join(',')
        ),
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="tiktok-live-${safeName}.csv"`);
      res.send('\uFEFF' + lines.join('\n'));
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="tiktok-live-${safeName}.json"`);
    res.send(JSON.stringify(sessionState, null, 2));
  });

  // Vite middleware in dev, static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build introuvable. Lancez npm run build.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`StreamScope Live server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
