import { useMemo, useState } from 'react';
import type { BattleState, LiveMetrics, TimeSeriesPoint } from '../types/tiktok';

type MetricSeriesKey = 'viewers' | 'messages' | 'diamondsDelta' | 'likesDelta';

const SERIES_META: Record<
  MetricSeriesKey,
  { label: string; color: string; fill: string; unit: string }
> = {
  viewers: {
    label: 'Spectateurs',
    color: '#FE2C55',
    fill: 'rgba(254, 44, 85, 0.14)',
    unit: 'spect.',
  },
  messages: {
    label: 'Messages / 10s',
    color: '#38BDF8',
    fill: 'rgba(56, 189, 248, 0.14)',
    unit: 'msg',
  },
  diamondsDelta: {
    label: 'Diamants / 10s',
    color: '#F59E0B',
    fill: 'rgba(245, 158, 11, 0.15)',
    unit: '💎',
  },
  likesDelta: {
    label: "J'aime / 10s",
    color: '#10B981',
    fill: 'rgba(16, 185, 129, 0.14)',
    unit: 'likes',
  },
};

export function AudienceActivityChart({ data }: { data: TimeSeriesPoint[] }) {
  const [selectedMetric, setSelectedMetric] = useState<MetricSeriesKey>('viewers');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const meta = SERIES_META[selectedMetric];
  const width = 680;
  const height = 220;
  const padLeft = 44;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { points, maxVal, linePath, areaPath, yTicks } = useMemo(() => {
    const slice = data.slice(-60);
    if (slice.length === 0) {
      return { points: [], maxVal: 10, linePath: '', areaPath: '', yTicks: [0, 5, 10] };
    }
    const vals = slice.map((d) => Number(d[selectedMetric] || 0));
    const rawMax = Math.max(...vals, 4);
    const maxVal = Math.ceil(rawMax * 1.15);

    const pts = slice.map((d, i) => {
      const x =
        slice.length === 1
          ? padLeft + plotW / 2
          : padLeft + (i / (slice.length - 1)) * plotW;
      const val = Number(d[selectedMetric] || 0);
      const y = padTop + plotH - (val / maxVal) * plotH;
      return { x, y, val, label: d.label, point: d };
    });

    const line = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const ticks = [0, Math.round(maxVal / 2), maxVal];
    return { points: pts, maxVal, linePath: line, areaPath: area, yTicks: ticks };
  }, [data, selectedMetric, plotW, plotH]);

  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Courbe temporelle en direct
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Échantillonnage toutes les 10 secondes sur la session active
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/[0.06]">
          {(Object.keys(SERIES_META) as MetricSeriesKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedMetric(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedMetric === key
                  ? 'bg-white dark:bg-[#1D2738] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {SERIES_META[key].label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="h-[220px] flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-white/[0.08] rounded-lg text-center px-4">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            En attente des premières mesures télémétriques
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Connectez un live TikTok ; le graphique s&apos;alimentera automatiquement toutes les 10 secondes.
          </p>
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[220px] overflow-visible select-none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            {yTicks.map((tick, idx) => {
              const y = padTop + plotH - (tick / maxVal) * plotH;
              return (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-white/[0.06]"
                    strokeWidth="1"
                    strokeDasharray={idx === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                  >
                    {tick.toLocaleString('fr-FR')}
                  </text>
                </g>
              );
            })}

            {points.length > 1 && (
              <>
                <path d={areaPath} fill={meta.fill} />
                <path
                  d={linePath}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </>
            )}

            {points.map((pt, i) => (
              <g key={i}>
                {(points.length === 1 || hoverIdx === i) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverIdx === i ? 4.5 : 3.5}
                    fill={meta.color}
                    className="stroke-white dark:stroke-[#131A26]"
                    strokeWidth="2"
                  />
                )}
                <rect
                  x={pt.x - Math.max(6, plotW / Math.max(points.length, 1) / 2)}
                  y={padTop}
                  width={Math.max(12, plotW / Math.max(points.length, 1))}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              </g>
            ))}

            {points.length > 0 && (
              <>
                <text
                  x={points[0].x}
                  y={height - 6}
                  textAnchor="start"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {points[0].label}
                </text>
                {points.length > 2 && (
                  <text
                    x={points[Math.floor(points.length / 2)].x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                  >
                    {points[Math.floor(points.length / 2)].label}
                  </text>
                )}
                {points.length > 1 && (
                  <text
                    x={points[points.length - 1].x}
                    y={height - 6}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                  >
                    {points[points.length - 1].label}
                  </text>
                )}
              </>
            )}
          </svg>

          {activePoint && (
            <div
              className="pointer-events-none absolute top-2 right-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 px-3 py-2 text-xs shadow-sm"
            >
              <div className="font-mono text-slate-500 dark:text-slate-400">{activePoint.label}</div>
              <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {activePoint.val.toLocaleString('fr-FR')} {meta.unit}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function InteractionBreakdown({
  metrics,
  battleState,
}: {
  metrics: LiveMetrics;
  battleState: BattleState | null;
}) {
  const rows = [
    { label: 'Messages chat', value: metrics.totalMessages, color: 'bg-sky-500' },
    { label: 'Arrivées salon', value: metrics.totalJoins, color: 'bg-slate-400' },
    { label: 'Cadeaux reçus', value: metrics.totalGifts, color: 'bg-amber-500' },
    { label: 'Abonnements (Follows)', value: metrics.totalFollows, color: 'bg-emerald-500' },
    { label: 'Partages du live', value: metrics.totalShares, color: 'bg-rose-500' },
    { label: 'Subs / Super Fans', value: metrics.totalSubscribes, color: 'bg-indigo-500' },
  ];

  const maxRow = Math.max(...rows.map((r) => r.value), 1);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-5 flex flex-col justify-between gap-5">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Répartition des interactions
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Volume cumulé depuis le début de la session
        </p>

        <div className="mt-4 space-y-3">
          {rows.map((row) => {
            const pct = Math.round((row.value / maxRow) * 100);
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {row.value.toLocaleString('fr-FR')}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color} transition-all duration-300`}
                    style={{ width: `${row.value === 0 ? 0 : Math.max(pct, 3)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {battleState && battleState.participants.length >= 2 && (
        <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Battle PK en cours
            </span>
            <span className="font-mono text-rose-500">En direct</span>
          </div>
          <div className="space-y-2">
            {battleState.participants.slice(0, 2).map((p) => (
              <div key={p.userId || p.uniqueId} className="flex items-center justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300 truncate max-w-[160px]">
                  {p.nickname}
                </span>
                <span className="font-mono font-semibold text-amber-500 tabular-nums">
                  {p.points.toLocaleString('fr-FR')} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
