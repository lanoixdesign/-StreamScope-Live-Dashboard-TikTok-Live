import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { LiveSessionState } from '../types/tiktok';
import { Avatar } from './Avatar';

type ChatFilter = 'all' | 'subs' | 'mods' | 'followers';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function ChatView({ state }: { state: LiveSessionState }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.recentChat.filter((msg) => {
      if (filter === 'subs' && !msg.user.isSubscriber) return false;
      if (filter === 'mods' && !msg.user.isModerator) return false;
      if (filter === 'followers' && !msg.user.isFollower) return false;
      if (!q) return true;
      return (
        msg.comment.toLowerCase().includes(q) ||
        msg.user.uniqueId.toLowerCase().includes(q) ||
        msg.user.nickname.toLowerCase().includes(q)
      );
    });
  }, [state.recentChat, search, filter]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Chat Console */}
      <div className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[680px]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Flux complet du chat
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {filteredMessages.length} affichés sur {state.metrics.totalMessages.toLocaleString('fr-FR')} reçus · {state.metrics.messagesPerMinute} msg/min
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/[0.06]">
              {(
                [
                  ['all', 'Tous'],
                  ['subs', 'Abonnés'],
                  ['mods', 'Modérateurs'],
                  ['followers', 'Suiveurs'],
                ] as [ChatFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === key
                      ? 'bg-white dark:bg-[#1D2738] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un message ou pseudo..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 w-56"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
          {filteredMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Aucun commentaire correspondant
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                Modifiez votre filtre ou connectez un live TikTok actif pour observer les messages en direct.
              </p>
            </div>
          ) : (
            filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className="px-5 py-3 flex items-start gap-3 hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
              >
                <Avatar src={msg.user.avatarUrl} alt={msg.user.uniqueId} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {msg.user.nickname}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500">
                        @{msg.user.uniqueId}
                      </span>
                      {msg.user.gifterLevel > 0 && (
                        <span className="font-mono text-amber-600 dark:text-amber-400">
                          · Niv. {msg.user.gifterLevel}
                        </span>
                      )}
                      {msg.user.isModerator && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          · Modérateur
                        </span>
                      )}
                      {msg.user.isSubscriber && (
                        <span className="text-sky-600 dark:text-sky-400 font-medium">
                          · Abonné
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 break-words leading-relaxed">
                    {msg.comment}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Column: Questions Q&A + Top Chatters */}
      <div className="flex flex-col gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[320px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Questions des spectateurs (Q&amp;A)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {state.questions.length} question{state.questions.length > 1 ? 's' : ''} reçue{state.questions.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.questions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aucune question soumise via la boîte Q&amp;A TikTok Live.
                </p>
              </div>
            ) : (
              state.questions.map((q) => (
                <div key={q.id} className="px-5 py-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      @{q.user.uniqueId}
                    </span>
                    <span className="font-mono tabular-nums">{formatTime(q.timestamp)}</span>
                  </div>
                  <p className="text-sm text-slate-900 dark:text-slate-100 mt-1">
                    {q.questionText}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] flex flex-col h-[336px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Spectateurs les plus actifs
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Classement par nombre de messages envoyés
            </p>
          </div>
          <div className="flex-1 overflow-y-auto feed-scroll divide-y divide-slate-100 dark:divide-white/[0.05]">
            {state.topChatters.length === 0 ? (
              <div className="h-full flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Les participants les plus bavards apparaîtront ici.
              </div>
            ) : (
              state.topChatters.slice(0, 20).map((c, idx) => (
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
      </div>
    </div>
  );
}
