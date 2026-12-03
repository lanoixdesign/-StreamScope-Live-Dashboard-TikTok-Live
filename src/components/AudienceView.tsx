import { useState } from 'react';
import type { ActivityEventItem, LiveSessionState } from '../types/tiktok';
import { Avatar } from './Avatar';

type ActivityFilter = 'all' | 'follow' | 'share' | 'member' | 'like';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const ACTIVITY_LABELS: Record<ActivityEventItem['type'], string> = {
  member: 'Arrivée',
  follow: 'Abonnement',
  share: 'Partage',
  like: "J'aime",
  subscribe: 'Sub',
  envelope: 'Coffre',
  question: 'Question',
  battle: 'Battle',
  goal: 'Objectif',
  pin: 'Épingle',
  system: 'Système',
};

export function AudienceView({ state }: { state: LiveSessionState }) {
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  const filteredActivity = state.recentActivity.filter((item) => {
    if (activityFilter === 'all') return true;
    return item.type === activityFilter;
  });

  return (
    <div className="space-y-6">
      {/* Leaderboards Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Gifters (Session) */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[360px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top Donateurs (Session)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cumul des diamants envoyés depuis la connexion
            </p>
          </div>
          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topGifters.length === 0 ? (
              <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun donateur enregistré dans cette session.
              </div>
            ) : (
              state.topGifters.map((g, idx) => (
                <div key={g.userId + g.uniqueId} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <Avatar src={g.avatarUrl} alt={g.uniqueId} size="xs" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {g.nickname}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        @{g.uniqueId} · {g.giftCount} cadeaux
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                    {g.totalDiamonds.toLocaleString('fr-FR')} 💎
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Likers (Session) */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[360px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top Likeurs (Session)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Spectateurs ayant envoyé le plus de j&apos;aime pendant le live
            </p>
          </div>
          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topLikers.length === 0 ? (
              <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun j&apos;aime enregistré dans cette session.
              </div>
            ) : (
              state.topLikers.map((l, idx) => (
                <div key={l.userId + l.uniqueId} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <Avatar src={l.avatarUrl} alt={l.uniqueId} size="xs" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {l.nickname}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        @{l.uniqueId}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {l.likeCount.toLocaleString('fr-FR')} ♥
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* TikTok Room Contributors (from roomUser event) */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[360px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Classement officiel du salon
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Top contributeurs transmis par TikTok (roomUser)
            </p>
          </div>
          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.roomRanks.length === 0 ? (
              <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                En attente du classement officiel du salon.
              </div>
            ) : (
              state.roomRanks.map((r) => (
                <div key={r.user.userId + r.rank} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-5 tabular-nums">
                      {r.rank}.
                    </span>
                    <Avatar src={r.user.avatarUrl} alt={r.user.uniqueId} size="xs" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {r.user.nickname}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        @{r.user.uniqueId}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {r.score.toLocaleString('fr-FR')} pts
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Chatters */}
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[360px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top Commentateurs
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Spectateurs les plus engagés dans le chat
            </p>
          </div>
          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topChatters.length === 0 ? (
              <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Aucun commentaire enregistré dans cette session.
              </div>
            ) : (
              state.topChatters.map((c, idx) => (
                <div key={c.userId + c.uniqueId} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <Avatar src={c.avatarUrl} alt={c.uniqueId} size="xs" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {c.nickname}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        @{c.uniqueId}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                    {c.messageCount} msg
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Activity Feed */}
      <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Journal d&apos;activité de l&apos;audience
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Arrivées, nouveaux abonnements, partages, likes et événements spéciaux
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/[0.06]">
            {(
              [
                ['all', 'Tout'],
                ['follow', 'Abonnements'],
                ['share', 'Partages'],
                ['member', 'Arrivées'],
                ['like', "J'aime"],
              ] as [ActivityFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActivityFilter(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activityFilter === key
                    ? 'bg-white dark:bg-[#1D2738] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[380px] overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
          {filteredActivity.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Aucune activité enregistrée pour ce filtre.
            </div>
          ) : (
            filteredActivity.map((item) => (
              <div
                key={item.id}
                className="px-5 py-2.5 flex items-center justify-between gap-4 text-sm hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.user && <Avatar src={item.user.avatarUrl} alt={item.user.uniqueId} size="xs" />}
                  <div className="min-w-0 truncate">
                    <span className="text-xs font-mono text-slate-400 dark:text-slate-500 mr-2">
                      {ACTIVITY_LABELS[item.type]}
                    </span>
                    {item.user && (
                      <span className="font-medium text-slate-900 dark:text-slate-100 mr-1.5">
                        @{item.user.uniqueId}
                      </span>
                    )}
                    <span className="text-slate-600 dark:text-slate-300">{item.title}</span>
                    {item.detail && (
                      <span className="text-slate-400 dark:text-slate-500 ml-1.5">
                        · {item.detail}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                  {formatTime(item.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
