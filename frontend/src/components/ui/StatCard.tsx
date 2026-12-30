import type { LucideIcon } from 'lucide-react';
import { GlassCard } from './GlassCard';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  accent?: 'indigo' | 'purple' | 'cyan' | 'emerald';
}

const accentStyles = {
  indigo: 'from-indigo-500/25 to-indigo-500/5 text-indigo-300 border-indigo-400/25',
  purple: 'from-purple-500/25 to-purple-500/5 text-purple-300 border-purple-400/25',
  cyan: 'from-cyan-500/25 to-cyan-500/5 text-cyan-300 border-cyan-400/25',
  emerald: 'from-emerald-500/25 to-emerald-500/5 text-emerald-300 border-emerald-400/25',
};

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  accent = 'purple',
}: StatCardProps) {
  return (
    <GlassCard hover className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
          {helper && (
            <p className="mt-1.5 text-xs text-slate-400">{helper}</p>
          )}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${accentStyles[accent]}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </GlassCard>
  );
}
