import { useMemo, useState } from 'react';
import { Pause, Play, Search } from 'lucide-react';
import type { LiveSessionState } from '../types/tiktok';
import { Avatar } from './Avatar';
import { AudienceActivityChart, InteractionBreakdown } from './LiveCharts';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function estimateUsdFromDiamonds(diamonds: number): string {
  // Creator payout on TikTok is roughly $0.005 per diamond
  const usd = diamonds * 0.005;
  return usd.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function OverviewView({
  state,
  onNavigate,
}: {
  state: LiveSessionState;
  onNavigate: (tab: 'overview' | 'chat' | 'gifts' | 'audience' | 'room') => void;
}) {
  const [chatSearch, setChatSearch] = useState('');
  const [pauseFeed, setPauseFeed] = useState(false);

  const m = state.metrics;

  const filteredChat = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    const list = pauseFeed ? state.recentChat.slice(0, 60) : state.recentChat.slice(0, 60);
    if (!q) return list;
    return list.filter(
      (c) =>
        c.comment.toLowerCase().includes(q) ||
        c.user.uniqueId.toLowerCase().includes(q) ||
        c.user.nickname.toLowerCase().includes(q)
    );
  }, [state.recentChat, chatSearch, pauseFeed]);

  const kpis = [
    {
      label: 'Spectateurs en direct',
      value: m.currentViewers.toLocaleString('fr-FR'),
      sub: `Pic : ${m.peakViewers.toLocaleString('fr-FR')}`,
    },
    {
      label: 'Diamants reçus',
      value: m.totalDiamonds.toLocaleString('fr-FR'),
      sub: `≈ ${estimateUsdFromDiamonds(m.totalDiamonds)} $ créateur`,
    },
    {
      label: "J'aime (Likes)",
      value: m.totalLikes.toLocaleString('fr-FR'),
      sub: `${m.likesPerMinute.toLocaleString('fr-FR')} / min`,
    },
    {
      label: 'Messages chat',
      value: m.totalMessages.toLocaleString('fr-FR'),
      sub: `${m.messagesPerMinute.toLocaleString('fr-FR')} msg / min`,
    },
    {
      label: 'Abonnements & Partages',
      value: (m.totalFollows + m.totalShares).toLocaleString('fr-FR'),
      sub: `${m.totalFollows.toLocaleString('fr-FR')} suivis · ${m.totalShares.toLocaleString('fr-FR')} partages`,
    },
    {
      label: 'Cadeaux envoyés',
      value: m.totalGifts.toLocaleString('fr-FR'),
      sub: `${state.topGifters.length.toLocaleString('fr-FR')} donateurs uniques`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-white/[0.08]">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-4 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </span>
            <div className="text-2xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums tracking-tight">
              {kpi.value}
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {kpi.sub}
            </span>
          </div>
        ))}
      </section>

      {/* Telemetry Chart + Breakdown */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        <div className="xl:col-span-2 flex flex-col">
          <AudienceActivityChart data={state.timeSeries} />
        </div>
        <div className="flex flex-col">
          <InteractionBreakdown metrics={m} battleState={state.battleState} />
        </div>
      </section>

      {/* Split Live Feeds: Chat + Gifts & Top Donors */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Live Chat Feed */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col min-h-[420px] max-h-[500px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Chat en direct
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {state.recentChat.length} messages récents · {m.messagesPerMinute} msg/min
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Filtrer..."
                  className="pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 w-36"
                />
              </div>
              <button
                type="button"
                onClick={() => setPauseFeed((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={pauseFeed ? 'Reprendre le flux' : 'Mettre en pause'}
              >
                {pauseFeed ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{pauseFeed ? 'Reprendre' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tout voir
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filteredChat.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Aucun message dans le chat
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                  Les commentaires des spectateurs apparaîtront ici dès que le flux sera connecté à un live actif.
                </p>
              </div>
            ) : (
              filteredChat.map((msg) => (
                <div
                  key={msg.id}
                  className="px-5 py-3 flex items-start gap-3 hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <Avatar src={msg.user.avatarUrl} alt={msg.user.uniqueId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {msg.user.nickname}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 truncate">
                          @{msg.user.uniqueId}
                        </span>
                        {msg.user.isModerator && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            · Mod
                          </span>
                        )}
                        {msg.user.isSubscriber && (
                          <span className="text-sky-600 dark:text-sky-400 font-medium">
                            · Sub
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200 mt-0.5 break-words leading-relaxed">
                      {msg.comment}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Gifts & Top Donors */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col min-h-[420px] max-h-[500px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Cadeaux & Top Donateurs
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {m.totalDiamonds.toLocaleString('fr-FR')} diamants cumulés · {m.totalGifts} envois
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('gifts')}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analyse cadeaux
            </button>
          </div>

          {/* Top 3 Gifters compact strip */}
          {state.topGifters.length > 0 && (
            <div className="px-5 py-3 bg-slate-50/70 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/[0.08] grid grid-cols-3 gap-3">
              {state.topGifters.slice(0, 3).map((g, idx) => (
                <div key={g.userId + g.uniqueId} className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                    #{idx + 1}
                  </span>
                  <Avatar src={g.avatarUrl} alt={g.uniqueId} size="xs" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {g.nickname}
                    </div>
                    <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                      {g.totalDiamonds.toLocaleString('fr-FR')} 💎
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.recentGifts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Aucun cadeau reçu pour le moment
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                  Les envois de cadeaux et les séries (streaks) s&apos;afficheront ici avec leur valeur en diamants.
                </p>
              </div>
            ) : (
              state.recentGifts.slice(0, 60).map((g) => (
                <div
                  key={g.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={g.giftImageUrl} alt={g.giftName} size="sm" type="gift" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm">
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {g.user.nickname}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 text-xs truncate">
                          @{g.user.uniqueId}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <span>{g.giftName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          ×{g.repeatCount}
                        </span>
                        {g.giftType === 1 && !g.repeatEnd && (
                          <span className="text-amber-600 dark:text-amber-400 font-medium">
                            · Série en cours
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      +{g.totalDiamonds.toLocaleString('fr-FR')} 💎
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                      {formatTime(g.timestamp)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Top 5 Leaderboards Summary (Donateurs, Likeurs, Commentateurs) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top 5 Likeurs
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('audience')}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Classements
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topLikers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun j&apos;aime enregistré pour le moment.
              </div>
            ) : (
              state.topLikers.slice(0, 5).map((l, idx) => (
                <div key={l.userId + l.uniqueId} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-4 tabular-nums">{idx + 1}.</span>
                    <Avatar src={l.avatarUrl} alt={l.uniqueId} size="xs" />
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {l.nickname}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {l.likeCount.toLocaleString('fr-FR')} ♥
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top 5 Donateurs
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('audience')}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Classements
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topGifters.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun donateur enregistré pour le moment.
              </div>
            ) : (
              state.topGifters.slice(0, 5).map((g, idx) => (
                <div key={g.userId + g.uniqueId} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-4 tabular-nums">{idx + 1}.</span>
                    <Avatar src={g.avatarUrl} alt={g.uniqueId} size="xs" />
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {g.nickname}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                    {g.totalDiamonds.toLocaleString('fr-FR')} 💎
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top 5 Commentateurs
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Voir le chat
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topChatters.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun message enregistré pour le moment.
              </div>
            ) : (
              state.topChatters.slice(0, 5).map((c, idx) => (
                <div key={c.userId + c.uniqueId} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-4 tabular-nums">{idx + 1}.</span>
                    <Avatar src={c.avatarUrl} alt={c.uniqueId} size="xs" />
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {c.nickname}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                    {c.messageCount.toLocaleString('fr-FR')} msg
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
