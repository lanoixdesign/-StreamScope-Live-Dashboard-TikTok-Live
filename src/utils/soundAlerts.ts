export type SoundPresetId =
  | 'chime'
  | 'fanfare'
  | 'coin'
  | 'bell'
  | 'pulse'
  | 'pop'
  | 'custom';

export interface SoundRuleConfig {
  enabled: boolean;
  preset: SoundPresetId;
  customAudioDataUrl?: string;
  customAudioName?: string;
}

export interface KeywordAlertRule {
  id: string;
  keyword: string;
  matchMode: 'contains' | 'exact';
  caseSensitive: boolean;
  enabled: boolean;
  preset: SoundPresetId;
  customAudioDataUrl?: string;
  customAudioName?: string;
}

export interface SoundAlertsConfig {
  masterEnabled: boolean;
  volume: number; // 0..100
  cooldownMs: number;
  newFollower: SoundRuleConfig;
  newSubscriber: SoundRuleConfig;
  bigGift: SoundRuleConfig & {
    minDiamonds: number;
  };
  keywordRules: KeywordAlertRule[];
}

export interface TriggeredAlertLog {
  id: string;
  timestamp: number;
  category: 'follower' | 'subscriber' | 'gift' | 'keyword';
  label: string;
  detail: string;
}

export const SOUND_PRESETS: { id: Exclude<SoundPresetId, 'custom'>; label: string }[] = [
  { id: 'chime', label: 'Carillon doux' },
  { id: 'fanfare', label: 'Fanfare victoire' },
  { id: 'coin', label: 'Pièce arcade' },
  { id: 'bell', label: 'Cloche claire' },
  { id: 'pulse', label: 'Double bip alerte' },
  { id: 'pop', label: 'Pop discret' },
];

export const DEFAULT_SOUND_ALERTS_CONFIG: SoundAlertsConfig = {
  masterEnabled: true,
  volume: 70,
  cooldownMs: 2000,
  newFollower: {
    enabled: true,
    preset: 'chime',
  },
  newSubscriber: {
    enabled: true,
    preset: 'fanfare',
  },
  bigGift: {
    enabled: true,
    preset: 'coin',
    minDiamonds: 100,
  },
  keywordRules: [
    {
      id: 'kw_default_1',
      keyword: '!question',
      matchMode: 'contains',
      caseSensitive: false,
      enabled: false,
      preset: 'pop',
    },
  ],
};

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playToneSequence(
  notes: { freq: number; delay: number; duration: number; type?: OscillatorType }[],
  volumePct: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const masterGain = Math.max(0.01, Math.min(1, volumePct / 100)) * 0.35;
  const baseTime = ctx.currentTime + 0.01;

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.type || 'sine';
    osc.frequency.setValueAtTime(n.freq, baseTime + n.delay);

    gain.gain.setValueAtTime(0.0001, baseTime + n.delay);
    gain.gain.exponentialRampToValueAtTime(masterGain, baseTime + n.delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, baseTime + n.delay + n.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(baseTime + n.delay);
    osc.stop(baseTime + n.delay + n.duration + 0.02);
  }
}

export async function playAlertSound(
  preset: SoundPresetId,
  volumePct: number,
  customAudioDataUrl?: string
): Promise<void> {
  if (volumePct <= 0) return;

  if (preset === 'custom' && customAudioDataUrl) {
    try {
      const audio = new Audio(customAudioDataUrl);
      audio.volume = Math.max(0, Math.min(1, volumePct / 100));
      await audio.play();
      return;
    } catch {
      // Fallback to built-in chime if custom playback fails
    }
  }

  switch (preset) {
    case 'chime':
      playToneSequence(
        [
          { freq: 587.33, delay: 0, duration: 0.18, type: 'sine' },
          { freq: 880, delay: 0.11, duration: 0.28, type: 'sine' },
        ],
        volumePct
      );
      break;
    case 'fanfare':
      playToneSequence(
        [
          { freq: 523.25, delay: 0, duration: 0.12, type: 'triangle' },
          { freq: 659.25, delay: 0.1, duration: 0.12, type: 'triangle' },
          { freq: 783.99, delay: 0.2, duration: 0.14, type: 'triangle' },
          { freq: 1046.5, delay: 0.32, duration: 0.36, type: 'triangle' },
        ],
        volumePct
      );
      break;
    case 'coin':
      playToneSequence(
        [
          { freq: 987.77, delay: 0, duration: 0.09, type: 'square' },
          { freq: 1318.51, delay: 0.08, duration: 0.24, type: 'sine' },
        ],
        volumePct
      );
      break;
    case 'bell':
      playToneSequence(
        [
          { freq: 784, delay: 0, duration: 0.42, type: 'sine' },
          { freq: 1568, delay: 0, duration: 0.25, type: 'sine' },
        ],
        volumePct
      );
      break;
    case 'pulse':
      playToneSequence(
        [
          { freq: 660, delay: 0, duration: 0.1, type: 'triangle' },
          { freq: 660, delay: 0.14, duration: 0.14, type: 'triangle' },
        ],
        volumePct
      );
      break;
    case 'pop':
    default:
      playToneSequence(
        [{ freq: 720, delay: 0, duration: 0.09, type: 'sine' }],
        volumePct
      );
      break;
  }
}
