import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { LiveSessionState } from '../types/tiktok';
import { Avatar } from './Avatar';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function RoomInfoView({ state }: { state: LiveSessionState }) {
  const [copiedHls, setCopiedHls] = useState(false);

  const info = state.roomInfo;

  const copyHls = async () => {
    if (!info?.hlsUrl) return;
    try {
      await navigator.clipboard.writeText(info.hlsUrl);
      setCopiedHls(true);
      setTimeout(() => setCopiedHls(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Room & Streamer Details */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Métadonnées du salon TikTok Live
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Données extraites via TikTok-Live-Connector (fetchRoomInfo)
              </p>
            </div>
          </div>

          {!info ? (
            <div className="py-10 text-center border border-dashed border-slate-200 dark:border-white/[0.08] rounded-lg px-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Aucune information de salon chargée
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Connectez-vous à un créateur en direct pour inspecter ses métadonnées de diffusion.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
                <Avatar src={info.host.avatarUrl} alt={info.host.uniqueId} size="xl" />
                <div className="min-w-0">
                  <div className="text-base font-semibold text-slate-900 dark:text-white truncate">
                    {info.host.nickname}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    @{info.host.uniqueId} · {info.host.followerCount.toLocaleString('fr-FR')} abonnés
                  </div>
                  {info.host.bio && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                      {info.host.bio}
                    </p>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Titre du live</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100 mt-1">
                    {info.title || 'Sans titre'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Room ID</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    {info.roomId}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Début du live TikTok</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    {info.createTime
                      ? new Date(info.createTime * 1000).toLocaleString('fr-FR')
                      : 'Non disponible'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Spectateurs cumulés</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                    {info.stats.totalUser.toLocaleString('fr-FR')}
                  </dd>
                </div>
              </dl>

              {info.hlsUrl && (
                <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Flux vidéo HLS (VLC / OBS)
                    </span>
                    <button
                      type="button"
                      onClick={copyHls}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      {copiedHls ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedHls ? 'Copié' : 'Copier URL'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/[0.06] text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                    {info.hlsUrl}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Export & Reports */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Exportation de la session
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Téléchargez l&apos;historique complet des messages, cadeaux et métriques de votre live.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-white/[0.07] bg-slate-50/50 dark:bg-white/[0.02]">
                <div className="text-slate-500 dark:text-slate-400">Messages capturés</div>
                <div className="text-lg font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {state.recentChat.length}
                </div>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-white/[0.07] bg-slate-50/50 dark:bg-white/[0.02]">
                <div className="text-slate-500 dark:text-slate-400">Cadeaux capturés</div>
                <div className="text-lg font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {state.recentGifts.length}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-white/[0.08]">
            <a
              href="/api/export?format=csv"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger CSV (Excel)</span>
            </a>
            <a
              href="/api/export?format=json"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger JSON complet</span>
            </a>
          </div>
        </div>
      </div>

      {/* Live Webcast Event Inspector */}
      <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Journal des événements Webcast (TikTok-Live-Connector)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Flux brut des 120 derniers événements décodés depuis la connexion WebSocket TikTok
          </p>
        </div>

        <div className="max-h-[340px] overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05] font-mono text-xs">
          {state.recentRawEventNames.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400 font-sans">
              Aucun événement Webcast reçu pour le moment.
            </div>
          ) : (
            state.recentRawEventNames.map((ev, idx) => (
              <div
                key={`${ev.timestamp}-${idx}`}
                className="px-5 py-2 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-rose-600 dark:text-rose-400 font-semibold w-28 shrink-0">
                    {ev.event}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 truncate">
                    {ev.summary}
                  </span>
                </div>
                <span className="text-slate-400 tabular-nums shrink-0">
                  {formatTime(ev.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
