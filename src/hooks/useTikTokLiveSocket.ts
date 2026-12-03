import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveSessionState, ServerWsMessage } from '../types/tiktok';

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
};

export interface LiveCheckResult {
  uniqueId: string;
  isLive: boolean;
  roomInfo: LiveSessionState['roomInfo'];
}

export function useTikTokLiveSocket() {
  const [state, setState] = useState<LiveSessionState>(INITIAL_STATE);
  const [wsConnected, setWsConnected] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const handleWsMessage = useCallback((msg: ServerWsMessage) => {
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
  };
}
