import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveGameState, LiveSessionState, ServerWsMessage } from '../types/tiktok';

const INITIAL_GAME_STATE: LiveGameState = {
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
    category: 'Culture',
    question: 'Prêt pour le quiz ?',
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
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
  arenaDuel: {
    streamer: {
      name: 'Streamer',
      hp: 100,
      maxHp: 100,
      energy: 0,
      shieldUntil: 0,
      pose: 'idle',
      poseUntil: 0,
    },
    chatBoss: {
      name: 'Titan du Chat',
      hp: 160,
      maxHp: 160,
      energy: 0,
      shieldUntil: 0,
      pose: 'idle',
      poseUntil: 0,
    },
    attackCooldownUntil: 0,
    shieldCooldownUntil: 0,
    healCooldownUntil: 0,
    lastActor: null,
    pops: [],
    winner: null,
    streamerWins: 0,
    chatWins: 0,
  },
  dodgeClash: {
    streamerLane: 2,
    facing: 'right',
    hp: 5,
    maxHp: 5,
    shieldUntil: 0,
    hitFlashUntil: 0,
    score: 0,
    dodgedCount: 0,
    shotsFired: 0,
    endsAt: null,
    durationSec: 45,
    projectiles: [],
    bonusStar: null,
    lastShooter: null,
    winner: null,
    streamerWins: 0,
    chatWins: 0,
  },
  giftBoss: {
    bossName: 'Gardien du Live',
    maxHp: 500,
    currentHp: 500,
    totalGifts: 0,
    lastHit: null,
    finishingBlow: null,
    topAttackers: [],
  },
  giftAuction: {
    prizeTitle: 'Défi ou choix du prochain jeu',
    durationSec: 60,
    endsAt: null,
    totalDiamonds: 0,
    leader: null,
    bidders: [],
  },
  giftGoalRace: {
    lanes: [
      { id: 'lane1', label: 'Camp Rose', giftKeyword: 'rose', targetDiamonds: 100, currentDiamonds: 0, giftCount: 0 },
      { id: 'lane2', label: 'Camp TikTok', giftKeyword: 'tiktok', targetDiamonds: 100, currentDiamonds: 0, giftCount: 0 },
      { id: 'lane3', label: 'Autres Cadeaux', giftKeyword: '*', targetDiamonds: 150, currentDiamonds: 0, giftCount: 0 },
    ],
    winnerLaneId: null,
    lastContribution: null,
  },
  giftWheel: {
    minDiamonds: 1,
    ticketPerDiamond: true,
    participants: [],
    totalTickets: 0,
    totalDiamonds: 0,
    spinning: false,
    rotationDeg: 0,
    winner: null,
  },
};

const INITIAL_STATE: LiveSessionState = {
  status: 'disconnected',
  uniqueId: '',
  roomId: '',
  connectedAt: null,
  lastError: null,
  roomInfo: null,
  availableGifts: [],
  metrics: {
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
  },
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
  gameState: INITIAL_GAME_STATE,
};

export interface LiveCheckResult {
  uniqueId: string;
  isLive: boolean;
  roomInfo: LiveSessionState['roomInfo'];
}

export function useTikTokLiveSocket(options?: {
  onWsEvent?: (msg: ServerWsMessage) => void;
}) {
  const [state, setState] = useState<LiveSessionState>(INITIAL_STATE);
  const [wsConnected, setWsConnected] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const onWsEventRef = useRef(options?.onWsEvent);
  onWsEventRef.current = options?.onWsEvent;

  const handleWsMessage = useCallback((msg: ServerWsMessage) => {
    onWsEventRef.current?.(msg);
    switch (msg.type) {
      case 'state:sync':
        setState(msg.payload);
        break;
      case 'status:change':
        setState((prev) => ({
          ...prev,
          status: msg.payload.status,
          uniqueId: msg.payload.uniqueId,
          roomId: msg.payload.roomId,
          connectedAt: msg.payload.connectedAt,
          lastError: msg.payload.lastError,
          roomInfo: msg.payload.roomInfo,
          availableGifts: msg.payload.availableGifts,
        }));
        break;
      case 'metrics:update':
        setState((prev) => ({
          ...prev,
          metrics: msg.payload.metrics,
          timeSeries: msg.payload.timeSeriesPoint
            ? [...prev.timeSeries, msg.payload.timeSeriesPoint].slice(-180)
            : prev.timeSeries,
          roomRanks: msg.payload.roomRanks ?? prev.roomRanks,
          topLikers: msg.payload.topLikers ?? prev.topLikers,
        }));
        break;
      case 'chat:new':
        setState((prev) => ({
          ...prev,
          recentChat: [msg.payload.message, ...prev.recentChat].slice(0, 250),
          topChatters: msg.payload.topChatters,
        }));
        break;
      case 'gift:event':
        setState((prev) => {
          const { gift, isUpdate, topGifters, giftBreakdown } = msg.payload;
          let updatedGifts = prev.recentGifts;
          if (isUpdate) {
            const idx = prev.recentGifts.findIndex((g) => g.id === gift.id);
            if (idx !== -1) {
              updatedGifts = [...prev.recentGifts];
              updatedGifts[idx] = gift;
            } else {
              updatedGifts = [gift, ...prev.recentGifts].slice(0, 150);
            }
          } else {
            updatedGifts = [gift, ...prev.recentGifts].slice(0, 150);
          }
          return {
            ...prev,
            recentGifts: updatedGifts,
            topGifters,
            giftBreakdown,
          };
        });
        break;
      case 'activity:new':
        setState((prev) => ({
          ...prev,
          recentActivity: [msg.payload, ...prev.recentActivity].slice(0, 200),
        }));
        break;
      case 'question:new':
        setState((prev) => ({
          ...prev,
          questions: [msg.payload, ...prev.questions].slice(0, 100),
        }));
        break;
      case 'battle:update':
        setState((prev) => ({
          ...prev,
          battleState: msg.payload,
        }));
        break;
      case 'raw:event':
        setState((prev) => ({
          ...prev,
          recentRawEventNames: [msg.payload, ...prev.recentRawEventNames].slice(0, 120),
        }));
        break;
      case 'game:state':
        setState((prev) => ({
          ...prev,
          gameState: msg.payload,
        }));
        break;
    }
  }, []);

  useEffect(() => {
    let unmounted = false;

    const fetchInitialState = async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok && !unmounted) {
          const data: LiveSessionState = await res.json();
          setState(data);
        }
      } catch {
        // Ignore initial fetch error; WebSocket will sync
      }
    };

    const connectWs = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!unmounted) setWsConnected(true);
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const parsed: ServerWsMessage = JSON.parse(event.data);
          handleWsMessage(parsed);
        } catch {
          // Ignore malformed message
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setWsConnected(false);
        reconnectTimerRef.current = window.setTimeout(connectWs, 2500);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    fetchInitialState();
    connectWs();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [handleWsMessage]);

  const connectToLive = useCallback(async (uniqueId: string, processInitialData = true) => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uniqueId, processInitialData }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Connexion impossible.');
      }
      if (data.state) {
        setState(data.state);
      }
      return true;
    } catch (err: any) {
      setActionError(err?.message || 'Erreur lors de la connexion.');
      return false;
    } finally {
      setActionLoading(false);
    }
  }, []);

  const disconnectFromLive = useCallback(async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      await fetch('/api/disconnect', { method: 'POST' });
    } catch (err: any) {
      setActionError(err?.message || 'Erreur lors de la déconnexion.');
    } finally {
      setActionLoading(false);
    }
  }, []);

  const resetStats = useCallback(async () => {
    setActionError(null);
    try {
      const res = await fetch('/api/reset-stats', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.state) {
        setState(data.state);
      }
    } catch {
      // Ignore
    }
  }, []);

  const checkIsLive = useCallback(async (uniqueId: string): Promise<LiveCheckResult | null> => {
    setActionError(null);
    try {
      const res = await fetch(`/api/check-live/${encodeURIComponent(uniqueId.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Vérification impossible.');
      }
      return data as LiveCheckResult;
    } catch (err: any) {
      setActionError(err?.message || 'Erreur lors de la vérification du statut live.');
      return null;
    }
  }, []);

  const clearError = useCallback(() => {
    setActionError(null);
  }, []);

  const sendGameAction = useCallback(async (action: string, payload?: any) => {
    try {
      const res = await fetch('/api/games/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json();
      if (res.ok && data.gameState) {
        setState((prev) => ({ ...prev, gameState: data.gameState }));
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  return {
    state,
    wsConnected,
    actionLoading,
    actionError,
    connectToLive,
    disconnectFromLive,
    resetStats,
    checkIsLive,
    clearError,
    sendGameAction,
  };
}
