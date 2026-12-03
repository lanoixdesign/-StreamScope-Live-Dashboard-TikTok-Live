import { useState, type ChangeEvent, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import {
  Bell,
  Gem,
  MessageSquareText,
  Play,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  SOUND_PRESETS,
  type KeywordAlertRule,
  type SoundAlertsConfig,
  type SoundPresetId,
  type TriggeredAlertLog,
} from '../utils/soundAlerts';

function SoundSelectAndUpload({
  preset,
  customAudioName,
  customAudioDataUrl,
  onPresetChange,
  onUploadFile,
  onTest,
}: {
  preset: SoundPresetId;
  customAudioName?: string;
  customAudioDataUrl?: string;
  onPresetChange: (preset: SoundPresetId) => void;
  onUploadFile: (dataUrl: string, fileName: string) => void;
  onTest: () => void;
}) {
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1_500_000) {
      setUploadError('Fichier trop lourd (max 1,5 Mo).');
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadFile(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={preset}
          onChange={(e) => onPresetChange(e.target.value as SoundPresetId)}
          aria-label="Son de notification"
          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-white"
        >
          {SOUND_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
          <option value="custom" disabled={!customAudioDataUrl}>
            {customAudioName ? `Perso : ${customAudioName}` : 'Fichier perso (importer)'}
          </option>
        </select>

        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>Audio perso</span>
          <input type="file" accept="audio/*" onChange={handleFile} className="hidden" />
        </label>

        <button
          type="button"
          onClick={onTest}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-3 h-3" />
          <span>Tester</span>
        </button>
      </div>
      {uploadError && <div className="text-[11px] text-rose-500">{uploadError}</div>}
    </div>
  );
}

export function SoundAlertsView({
  config,
  setConfig,
  logs,
  onClearLogs,
  storageWarning,
  onTestSound,
}: {
  config: SoundAlertsConfig;
  setConfig: Dispatch<SetStateAction<SoundAlertsConfig>>;
  logs: TriggeredAlertLog[];
  onClearLogs: () => void;
  storageWarning: string | null;
  onTestSound: (
    category: TriggeredAlertLog['category'],
    label: string,
    preset: SoundPresetId,
    customDataUrl?: string
  ) => Promise<void>;
}) {
  const [newKeyword, setNewKeyword] = useState('');
  const [newMatchMode, setNewMatchMode] = useState<'contains' | 'exact'>('contains');
  const [newCaseSensitive, setNewCaseSensitive] = useState(false);
  const [newPreset, setNewPreset] = useState<SoundPresetId>('pop');

  const handleAddKeyword = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newKeyword.trim();
    if (!trimmed) return;
    const rule: KeywordAlertRule = {
      id: `kw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      keyword: trimmed,
      matchMode: newMatchMode,
      caseSensitive: newCaseSensitive,
      enabled: true,
      preset: newPreset === 'custom' ? 'pop' : newPreset,
    };
    setConfig((prev) => ({
      ...prev,
      keywordRules: [rule, ...prev.keywordRules],
    }));
    setNewKeyword('');
  };

  return (
    <div className="space-y-6">
      {/* Global Sound Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Notifications sonores en direct
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Déclenchez des sons personnalisés pour les nouveaux abonnés, gros cadeaux ou mots-clés du chat
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !config.masterEnabled;
              setConfig((prev) => ({ ...prev, masterEnabled: next }));
              if (next) {
                void onTestSound('follower', 'Activation audio', 'pop');
              }
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              config.masterEnabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            {config.masterEnabled ? (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Alertes activées</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Alertes muettes</span>
              </>
            )}
          </button>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center gap-6 text-xs">
          <div className="flex items-center gap-3 min-w-[220px]">
            <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Volume général :
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={config.volume}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, volume: Number(e.target.value) }))
              }
              aria-label="Volume des notifications sonores"
              className="flex-1 accent-rose-600 cursor-pointer"
            />
            <span className="font-mono font-semibold text-slate-900 dark:text-white w-10 text-right tabular-nums">
              {config.volume}%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Délai anti-spam :</span>
            {[1000, 2000, 5000, 10000].map((ms) => (
              <button
                key={ms}
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, cooldownMs: ms }))}
                className={`px-2.5 py-1 rounded-md font-mono cursor-pointer tabular-nums ${
                  config.cooldownMs === ms
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                    : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {ms / 1000}s
              </button>
            ))}
          </div>
        </div>

        {storageWarning && (
          <div className="text-xs text-amber-600 dark:text-amber-400 pt-1">
            {storageWarning}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Rules Configuration */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Core Event Rules */}
          <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] divide-y divide-slate-200 dark:divide-white/[0.08]">
            <div className="px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Alertes sur événements du live
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chaque alerte utilise un son synthétisé ou votre propre fichier audio (.mp3, .wav)
              </p>
            </div>

            {/* New Follower */}
            <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <UserPlus className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                <div>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-sm text-slate-900 dark:text-white">
                    <input
                      type="checkbox"
                      checked={config.newFollower.enabled}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          newFollower: { ...prev.newFollower, enabled: e.target.checked },
                        }))
                      }
                      className="accent-rose-600"
                    />
                    <span>Nouveaux suiveurs (Follow)</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Son joué lorsqu’un spectateur clique sur S’abonner / Suivre
                  </p>
                </div>
              </div>

              <SoundSelectAndUpload
                preset={config.newFollower.preset}
                customAudioName={config.newFollower.customAudioName}
                customAudioDataUrl={config.newFollower.customAudioDataUrl}
                onPresetChange={(preset) =>
                  setConfig((prev) => ({
                    ...prev,
                    newFollower: { ...prev.newFollower, preset },
                  }))
                }
                onUploadFile={(dataUrl, fileName) =>
                  setConfig((prev) => ({
                    ...prev,
                    newFollower: {
                      ...prev.newFollower,
                      preset: 'custom',
                      customAudioDataUrl: dataUrl,
                      customAudioName: fileName,
                    },
                  }))
                }
                onTest={() =>
                  onTestSound(
                    'follower',
                    'Nouveau suiveur',
                    config.newFollower.preset,
                    config.newFollower.customAudioDataUrl
                  )
                }
              />
            </div>

            {/* New Subscriber (Paid Sub / Super Fan) */}
            <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Users className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                <div>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-sm text-slate-900 dark:text-white">
                    <input
                      type="checkbox"
                      checked={config.newSubscriber.enabled}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          newSubscriber: { ...prev.newSubscriber, enabled: e.target.checked },
                        }))
                      }
                      className="accent-rose-600"
                    />
                    <span>Nouveaux abonnés payants (Sub / Super Fan)</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Son distinct lors d’un nouvel abonnement payant au créateur
                  </p>
                </div>
              </div>

              <SoundSelectAndUpload
                preset={config.newSubscriber.preset}
                customAudioName={config.newSubscriber.customAudioName}
                customAudioDataUrl={config.newSubscriber.customAudioDataUrl}
                onPresetChange={(preset) =>
                  setConfig((prev) => ({
                    ...prev,
                    newSubscriber: { ...prev.newSubscriber, preset },
                  }))
                }
                onUploadFile={(dataUrl, fileName) =>
                  setConfig((prev) => ({
                    ...prev,
                    newSubscriber: {
                      ...prev.newSubscriber,
                      preset: 'custom',
                      customAudioDataUrl: dataUrl,
                      customAudioName: fileName,
                    },
                  }))
                }
                onTest={() =>
                  onTestSound(
                    'subscriber',
                    'Nouvel abonnement',
                    config.newSubscriber.preset,
                    config.newSubscriber.customAudioDataUrl
                  )
                }
              />
            </div>

            {/* Big Gifts */}
            <div className="p-5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Gem className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-sm text-slate-900 dark:text-white">
                      <input
                        type="checkbox"
                        checked={config.bigGift.enabled}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            bigGift: { ...prev.bigGift, enabled: e.target.checked },
                          }))
                        }
                        className="accent-rose-600"
                      />
                      <span>Gros cadeaux (à partir d’un seuil de diamants)</span>
                    </label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Se déclenche une seule fois par série dès que le cadeau atteint votre seuil
                    </p>
                  </div>
                </div>

                <SoundSelectAndUpload
                  preset={config.bigGift.preset}
                  customAudioName={config.bigGift.customAudioName}
                  customAudioDataUrl={config.bigGift.customAudioDataUrl}
                  onPresetChange={(preset) =>
                    setConfig((prev) => ({
                      ...prev,
                      bigGift: { ...prev.bigGift, preset },
                    }))
                  }
                  onUploadFile={(dataUrl, fileName) =>
                    setConfig((prev) => ({
                      ...prev,
                      bigGift: {
                        ...prev.bigGift,
                        preset: 'custom',
                        customAudioDataUrl: dataUrl,
                        customAudioName: fileName,
                      },
                    }))
                  }
                  onTest={() =>
                    onTestSound(
                      'gift',
                      `Gros cadeau (>= ${config.bigGift.minDiamonds} 💎)`,
                      config.bigGift.preset,
                      config.bigGift.customAudioDataUrl
                    )
                  }
                />
              </div>

              <div className="pl-7 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Seuil minimum :</span>
                {[10, 50, 100, 500, 1000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        bigGift: { ...prev.bigGift, minDiamonds: val },
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md font-mono cursor-pointer tabular-nums ${
                      config.bigGift.minDiamonds === val
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {val} 💎
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  value={config.bigGift.minDiamonds}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      bigGift: {
                        ...prev.bigGift,
                        minDiamonds: Math.max(1, Number(e.target.value) || 1),
                      },
                    }))
                  }
                  aria-label="Seuil personnalisé en diamants"
                  className="w-24 px-2.5 py-1 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 font-mono text-slate-900 dark:text-white tabular-nums"
                />
              </div>
            </div>
          </section>

          {/* 2. Chat Keyword Rules */}
          <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] divide-y divide-slate-200 dark:divide-white/[0.08]">
            <div className="px-5 py-4">
              <div className="flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-rose-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Mots-clés spécifiques dans le chat
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Jouez un son dès qu’un message du chat contient ou correspond exactement à un mot-clé
              </p>
            </div>

            {/* Add New Keyword Form */}
            <form onSubmit={handleAddKeyword} className="p-5 flex flex-wrap items-center gap-2.5 text-xs">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                placeholder="Mot-clé (ex: !aide, discord, gg...)"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              />

              <select
                value={newMatchMode}
                onChange={(e) => setNewMatchMode(e.target.value as 'contains' | 'exact')}
                aria-label="Type de correspondance"
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              >
                <option value="contains">Contient</option>
                <option value="exact">Message exact</option>
              </select>

              <select
                value={newPreset}
                onChange={(e) => setNewPreset(e.target.value as SoundPresetId)}
                aria-label="Son du mot-clé"
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-white"
              >
                {SOUND_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={newCaseSensitive}
                  onChange={(e) => setNewCaseSensitive(e.target.checked)}
                  className="accent-rose-600"
                />
                <span>Maj/min</span>
              </label>

              <button
                type="submit"
                disabled={!newKeyword.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </button>
            </form>

            {/* Existing Keyword Rules */}
            {config.keywordRules.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun mot-clé configuré. Ajoutez votre premier mot-clé ci-dessus.
              </div>
            ) : (
              config.keywordRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          keywordRules: prev.keywordRules.map((r) =>
                            r.id === rule.id ? { ...r, enabled: e.target.checked } : r
                          ),
                        }))
                      }
                      className="accent-rose-600 cursor-pointer"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-mono font-semibold text-slate-900 dark:text-white truncate">
                        {rule.keyword}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {rule.matchMode === 'exact' ? 'Correspondance exacte' : 'Contient le texte'}
                        {' · '}
                        {rule.caseSensitive ? 'Sensible à la casse' : 'Insensible à la casse'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <SoundSelectAndUpload
                      preset={rule.preset}
                      customAudioName={rule.customAudioName}
                      customAudioDataUrl={rule.customAudioDataUrl}
                      onPresetChange={(preset) =>
                        setConfig((prev) => ({
                          ...prev,
                          keywordRules: prev.keywordRules.map((r) =>
                            r.id === rule.id ? { ...r, preset } : r
                          ),
                        }))
                      }
                      onUploadFile={(dataUrl, fileName) =>
                        setConfig((prev) => ({
                          ...prev,
                          keywordRules: prev.keywordRules.map((r) =>
                            r.id === rule.id
                              ? {
                                  ...r,
                                  preset: 'custom',
                                  customAudioDataUrl: dataUrl,
                                  customAudioName: fileName,
                                }
                              : r
                          ),
                        }))
                      }
                      onTest={() =>
                        onTestSound(
                          'keyword',
                          `Mot-clé « ${rule.keyword} »`,
                          rule.preset,
                          rule.customAudioDataUrl
                        )
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          keywordRules: prev.keywordRules.filter((r) => r.id !== rule.id),
                        }))
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      aria-label={`Supprimer le mot-clé ${rule.keyword}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Right: Triggered Alerts Log */}
        <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[520px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Alertes déclenchées
              </h3>
            </div>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onClearLogs}
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                Effacer
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucune alerte sonore déclenchée pour le moment. Utilisez les boutons « Tester » ou connectez un live.
              </div>
            ) : (
              logs.map((item) => (
                <div key={item.id} className="px-5 py-3 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        item.category === 'gift'
                          ? 'text-amber-500'
                          : item.category === 'subscriber'
                          ? 'text-emerald-500'
                          : item.category === 'follower'
                          ? 'text-sky-500'
                          : 'text-rose-500'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {new Date(item.timestamp).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {item.detail}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
