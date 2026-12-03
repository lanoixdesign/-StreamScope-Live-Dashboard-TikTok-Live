import { useState } from 'react';
import type { LiveSessionState } from '../types/tiktok';
import { Avatar } from './Avatar';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function GiftsView({ state }: { state: LiveSessionState }) {
  const [tab, setTab] = useState<'breakdown' | 'log' | 'catalog'>('breakdown');

  const totalDiamonds = state.metrics.totalDiamonds;
  const estUsd = (totalDiamonds * 0.005).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="space-y-6">
      {/* Gift Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-white/[0.08]">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Diamants</div>
          <div className="text-2xl font-mono font-semibold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {totalDiamonds.toLocaleString('fr-FR')} 💎
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Revenu créateur estimé</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
            {estUsd} $
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cadeaux reçus</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
            {state.metrics.totalGifts.toLocaleString('fr-FR')}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Types de cadeaux distincts</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
            {state.giftBreakdown.length.toLocaleString('fr-FR')}
          </div>
        </div>
      </section>

      {/* Main Container */}
      <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Inventaire & Historique des cadeaux
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Décompte exact des séries (streaks) sans double comptabilisation
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/[0.06]">
            {(
              [
                ['breakdown', 'Répartition par cadeau'],
                ['log', `Journal (${state.recentGifts.length})`],
                ['catalog', `Catalogue du salon (${state.availableGifts.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-white dark:bg-[#1D2738] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'breakdown' && (
          <div className="overflow-x-auto">
            {state.giftBreakdown.length === 0 ? (
              <div className="py-16 text-center px-6">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Aucun cadeau comptabilisé
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Dès qu&apos;un spectateur enverra un cadeau, la répartition détaillée apparaîtra ici.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5">Cadeau</th>
                    <th className="py-3 px-5 text-right">Valeur unitaire</th>
                    <th className="py-3 px-5 text-right">Quantité</th>
                    <th className="py-3 px-5 text-right">Total Diamants</th>
                    <th className="py-3 px-5 text-right">Part</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05] text-sm">
                  {state.giftBreakdown.map((item) => {
                    const share =
                      totalDiamonds > 0
                        ? ((item.totalDiamonds / totalDiamonds) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <tr
                        key={item.giftId}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-2.5 px-5">
                          <div className="flex items-center gap-3">
                            <Avatar src={item.giftImageUrl} alt={item.giftName} size="sm" type="gift" />
                            <div>
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {item.giftName}
                              </div>
                              <div className="text-xs font-mono text-slate-400">
                                ID {item.giftId}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                          {item.unitDiamonds.toLocaleString('fr-FR')} 💎
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          {item.totalCount.toLocaleString('fr-FR')}
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                          {item.totalDiamonds.toLocaleString('fr-FR')} 💎
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {share} %
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'log' && (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05] max-h-[540px] overflow-y-auto feed-scroll">
            {state.recentGifts.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
                Aucun événement cadeau enregistré dans cette session.
              </div>
            ) : (
              state.recentGifts.map((g) => (
                <div
                  key={g.id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={g.giftImageUrl} alt={g.giftName} size="sm" type="gift" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {g.user.nickname}{' '}
                        <span className="text-xs font-normal text-slate-400">@{g.user.uniqueId}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {g.giftName} × {g.repeatCount} ·{' '}
                        {g.giftType === 1 && !g.repeatEnd ? 'Série active' : 'Validé'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      +{g.totalDiamonds.toLocaleString('fr-FR')} 💎
                    </div>
                    <div className="text-xs font-mono text-slate-400 tabular-nums">
                      {formatTime(g.timestamp)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'catalog' && (
          <div className="p-5">
            {state.availableGifts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                Connectez-vous à un live pour charger le catalogue officiel des cadeaux disponibles dans ce salon.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {state.availableGifts.slice(0, 72).map((gift) => (
                  <div
                    key={gift.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-white/[0.07] bg-slate-50/50 dark:bg-white/[0.02] flex flex-col items-center text-center gap-2"
                  >
                    <Avatar src={gift.imageUrl} alt={gift.name} size="md" type="gift" />
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                      {gift.name}
                    </div>
                    <div className="text-xs font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                      {gift.diamondCount.toLocaleString('fr-FR')} 💎
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
