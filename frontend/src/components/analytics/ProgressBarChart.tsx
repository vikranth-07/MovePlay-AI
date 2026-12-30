import { useState } from 'react';
import type { TimeBucket } from '../../types/analyticsTypes';

type ChartMetric = 'score' | 'games' | 'movements';

interface ProgressBarChartProps {
  buckets: TimeBucket[];
  metric: ChartMetric;
}

function getBucketValue(bucket: TimeBucket, metric: ChartMetric): number {
  if (metric === 'score') return bucket.score;
  if (metric === 'games') return bucket.games;
  return bucket.jumps + bucket.squats;
}

function getMetricLabel(metric: ChartMetric): string {
  if (metric === 'score') return 'Points';
  if (metric === 'games') return 'Games';
  return 'Jumps + Squats';
}

export function ProgressBarChart({ buckets, metric }: ProgressBarChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const values = buckets.map((b) => getBucketValue(b, metric));
  const maxVal = Math.max(...values, 0);
  const allZero = maxVal === 0;

  if (allZero) {
    return (
      <div className="flex h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-4 text-center">
        <p className="text-sm font-medium text-slate-300">No recorded data for this period</p>
        <p className="mt-1 text-xs text-slate-500">
          Complete a game session to populate real {getMetricLabel(metric).toLowerCase()} trends.
        </p>
      </div>
    );
  }

  const barGradient =
    metric === 'score'
      ? 'from-indigo-500 via-purple-500 to-fuchsia-400'
      : metric === 'games'
        ? 'from-cyan-500 via-sky-500 to-indigo-400'
        : 'from-emerald-500 via-teal-400 to-cyan-400';

  return (
    <div className="rounded-2xl border border-white/8 bg-[#080d1e]/60 p-5">
      <div className="flex h-48 items-end justify-between gap-2 sm:gap-4">
        {buckets.map((bucket) => {
          const val = getBucketValue(bucket, metric);
          const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 0;
          const isHovered = hoveredKey === bucket.key;

          return (
            <div
              key={bucket.key}
              className="relative flex h-full flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHoveredKey(bucket.key)}
              onMouseLeave={() => setHoveredKey(null)}
            >
              {/* Hover Tooltip */}
              {isHovered && (
                <div className="pointer-events-none absolute -top-2 z-20 -translate-y-full whitespace-nowrap rounded-lg border border-purple-400/35 bg-slate-950/95 px-2.5 py-1.5 text-center shadow-lg">
                  <p className="text-[10px] font-medium text-slate-400">{bucket.key}</p>
                  <p className="font-mono text-xs font-bold text-white">
                    {val.toLocaleString()} {getMetricLabel(metric)}
                  </p>
                </div>
              )}

              {/* Value label */}
              <span className="mb-1.5 font-mono text-[10px] text-slate-400">
                {val > 0 ? val.toLocaleString() : '0'}
              </span>

              {/* Bar track */}
              <div className="flex h-36 w-full max-w-[44px] items-end rounded-t-lg bg-white/[0.03] p-0.5">
                <div
                  className={`w-full rounded-t-md bg-gradient-to-t ${barGradient} transition-all duration-300 ${
                    isHovered ? 'brightness-125' : ''
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>

              {/* X-axis label */}
              <span className="mt-2 truncate text-[11px] font-medium text-slate-400">
                {bucket.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
