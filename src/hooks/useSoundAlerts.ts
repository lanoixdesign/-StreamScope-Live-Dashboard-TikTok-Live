import { useCallback, useEffect, useRef, useState } from 'react';
import type { ServerWsMessage } from '../types/tiktok';
import {
  DEFAULT_SOUND_ALERTS_CONFIG,
  playAlertSound,
  type SoundAlertsConfig,
  type TriggeredAlertLog,
} from '../utils/soundAlerts';

const STORAGE_KEY = 'streamscope_sound_alerts_v1';

function loadInitialConfig(): SoundAlertsConfig {
  if (typeof window === 'undefined') return DEFAULT_SOUND_ALERTS_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SOUND_ALERTS_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SOUND_ALERTS_CONFIG,
      ...parsed,
      newFollower: { ...DEFAULT_SOUND_ALERTS_CONFIG.newFollower, ...(parsed.newFollower || {}) },
      newSubscriber: {
        ...DEFAULT_SOUND_ALERTS_CONFIG.newSubscriber,
        ...(parsed.newSubscriber || {}),
      },
      bigGift: { ...DEFAULT_SOUND_ALERTS_CONFIG.bigGift, ...(parsed.bigGift || {}) },
      keywordRules: Array.isArray(parsed.keywordRules)
        ? parsed.keywordRules
        : DEFAULT_SOUND_ALERTS_CONFIG.keywordRules,
    };
  } catch {
    return DEFAULT_SOUND_ALERTS_CONFIG;
  }
}

export function useSoundAlerts() {
  const [config, setConfig] = useState<SoundAlertsConfig>(loadInitialConfig);
  const [logs, setLogs] = useState<TriggeredAlertLog[]>([]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const configRef = useRef(config);
  configRef.current = config;

  const lastTriggerByKeyRef = useRef<Map<string, number>>(new Map());
  const triggeredGiftIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        "Le fichier audio personnalisé est trop volumineux pour être sauvegardé durablement ; il restera actif pour cette session."
      );
    }
  }, [config]);

  const appendLog = useCallback(
    (category: TriggeredAlertLog['category'], label: string, detail: string) => {
      const entry: TriggeredAlertLog = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        category,
        label,
        detail,
      };
      setLogs((prev) => [entry, ...prev].slice(0, 20));
    },
    []
  );

  const canFireWithCooldown = useCallback((key: string, cooldownMs: number): boolean => {
    const now = Date.now();
    const last = lastTriggerByKeyRef.current.get(key) || 0;
    if (now - last < cooldownMs) return false;
    lastTriggerByKeyRef.current.set(key, now);
    return true;
  }, []);

  const processWsMessage = useCallback(
    (msg: ServerWsMessage) => {
      const cfg = configRef.current;
      if (!cfg.masterEnabled || cfg.volume <= 0) return;

      if (msg.type === 'activity:new') {
        const act = msg.payload;
        if (act.type === 'follow' && cfg.newFollower.enabled) {
          if (!canFireWithCooldown('follower', cfg.cooldownMs)) return;
          void playAlertSound(
            cfg.newFollower.preset,
            cfg.volume,
            cfg.newFollower.customAudioDataUrl
          );
          appendLog(
            'follower',
            'Nouveau suiveur',
            act.user ? `@${act.user.uniqueId}` : act.title
          );
        } else if (act.type === 'subscribe' && cfg.newSubscriber.enabled) {
          if (!canFireWithCooldown('subscriber', cfg.cooldownMs)) return;
          void playAlertSound(
            cfg.newSubscriber.preset,
            cfg.volume,
            cfg.newSubscriber.customAudioDataUrl
          );
          appendLog(
            'subscriber',
            'Nouvel abonnement (Sub)',
            act.user ? `@${act.user.uniqueId}` : act.title
          );
        }
        return;
      }

      if (msg.type === 'gift:event') {
        const gift = msg.payload.gift;
        if (!cfg.bigGift.enabled) return;
        if (gift.totalDiamonds < cfg.bigGift.minDiamonds) return;
        if (triggeredGiftIdsRef.current.has(gift.id)) return;

        triggeredGiftIdsRef.current.add(gift.id);
        if (triggeredGiftIdsRef.current.size > 200) {
          const first = triggeredGiftIdsRef.current.values().next().value;
          if (first) triggeredGiftIdsRef.current.delete(first);
        }

        if (!canFireWithCooldown('big_gift', Math.min(1000, cfg.cooldownMs))) return;
        void playAlertSound(cfg.bigGift.preset, cfg.volume, cfg.bigGift.customAudioDataUrl);
        appendLog(
          'gift',
          `Gros cadeau (${gift.totalDiamonds} 💎)`,
          `@${gift.user.uniqueId} → ${gift.giftName} x${gift.repeatCount}`
        );
        return;
      }

      if (msg.type === 'chat:new') {
        const item = msg.payload.message;
        const rawText = item.comment.trim();
        if (!rawText) return;

        for (const rule of cfg.keywordRules) {
          if (!rule.enabled) continue;
          const kw = rule.keyword.trim();
          if (!kw) continue;

          const haystack = rule.caseSensitive ? rawText : rawText.toLowerCase();
          const needle = rule.caseSensitive ? kw : kw.toLowerCase();
          const matched =
            rule.matchMode === 'exact' ? haystack === needle : haystack.includes(needle);

          if (matched) {
            if (!canFireWithCooldown(`kw_${rule.id}`, cfg.cooldownMs)) continue;
            void playAlertSound(rule.preset, cfg.volume, rule.customAudioDataUrl);
            appendLog(
              'keyword',
              `Mot-clé « ${kw} »`,
              `@${item.user.uniqueId} : ${rawText.slice(0, 60)}`
            );
            break;
          }
        }
      }
    },
    [appendLog, canFireWithCooldown]
  );

  const testRuleSound = useCallback(
    async (
      category: TriggeredAlertLog['category'],
      label: string,
      preset: SoundAlertsConfig['newFollower']['preset'],
      customDataUrl?: string
    ) => {
      const vol = Math.max(15, configRef.current.volume);
      await playAlertSound(preset, vol, customDataUrl);
      appendLog(category, `Test : ${label}`, 'Déclenchement manuel');
    },
    [appendLog]
  );

  const clearLogs = useCallback(() => setLogs([]), []);

  return {
    config,
    setConfig,
    logs,
    clearLogs,
    storageWarning,
    processWsMessage,
    testRuleSound,
  };
}
