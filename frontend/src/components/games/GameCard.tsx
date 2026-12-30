import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Play } from 'lucide-react';
import type { GameDefinition } from '../../types';
import { Badge } from '../ui/Badge';
import { GlassCard } from '../ui/GlassCard';
import { GameIllustration } from './GameIllustration';

interface GameCardProps {
  game: GameDefinition;
  onSelect: (game: GameDefinition) => void;
  compact?: boolean;
}

export function GameCard({ game, onSelect, compact = false }: GameCardProps) {
  return (
    <GlassCard hover padding="none" className="group flex h-full flex-col overflow-hidden">
      <div className={`relative overflow-hidden ${compact ? 'h-36' : 'h-44'}`}>
        <GameIllustration
          gameId={game.id}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1022] via-transparent to-transparent" />
        <div className="absolute left-3.5 top-3.5">
          <Badge className={`backdrop-blur-md ${game.badgeColor}`}>
            {game.category}
          </Badge>
        </div>
        <div className="absolute right-3.5 top-3.5">
          <Badge className="border-white/15 bg-slate-950/60 text-slate-200 backdrop-blur-md">
            <Clock className="h-3 w-3 text-slate-300" aria-hidden="true" />
            {game.durationLabel}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold tracking-tight text-white">
            {game.title}
          </h3>
          <span className="shrink-0 text-[11px] font-medium text-slate-400">
            {game.difficulty}
          </span>
        </div>

        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
          {compact ? game.tagline : game.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {game.primaryMovements.map((move) => (
            <span
              key={move}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300"
            >
              {move}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-5">
          <button
            type="button"
            onClick={() => onSelect(game)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            Details
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <Link
            to={`/play/${game.id}`}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Play className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
            Play Now
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
