import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, Dumbbell, Play, X } from 'lucide-react';
import type { GameDefinition } from '../../types';
import { Badge } from '../ui/Badge';
import { GameIllustration } from './GameIllustration';

interface GameDetailsModalProps {
  game: GameDefinition | null;
  onClose: () => void;
}

export function GameDetailsModal({ game, onClose }: GameDetailsModalProps) {
  useEffect(() => {
    if (!game) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [game, onClose]);

  if (!game) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative h-52 overflow-hidden sm:h-60">
          <GameIllustration gameId={game.id} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1022] via-[#0b1022]/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-slate-950/60 text-slate-200 backdrop-blur-md transition hover:bg-slate-900 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={game.badgeColor}>{game.category}</Badge>
              <Badge className="border-white/15 bg-slate-950/65 text-slate-200">
                {game.difficulty}
              </Badge>
            </div>
            <h2
              id="game-modal-title"
              className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl"
            >
              {game.title}
            </h2>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <p className="text-sm leading-relaxed text-slate-300">{game.description}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 text-indigo-300" />
                Typical Session
              </div>
              <p className="mt-1 text-sm font-semibold text-white">{game.durationLabel}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Dumbbell className="h-3.5 w-3.5 text-purple-300" />
                Target Focus
              </div>
              <p className="mt-1 text-sm font-semibold text-white">{game.targetMuscles}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              How You&apos;ll Play
            </h3>
            <ul className="mt-3 space-y-2.5">
              {game.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Supported Movements
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {game.primaryMovements.map((movement) => (
                <span
                  key={movement}
                  className="rounded-lg border border-purple-400/25 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-200"
                >
                  {movement}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <div className="text-xs leading-relaxed text-emerald-100/90">
              <p className="font-semibold text-white">Playable with Real Webcam Tracking</p>
              <p className="mt-0.5 text-emerald-200/80">
                Powered by Phaser 3 and your live MediaPipe Pose Landmarker feed. Start your
                camera and calibrate right inside the game screen.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              Close
            </button>
            <Link
              to="/instructions"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:bg-white/10"
            >
              <BookOpen className="h-4 w-4" />
              Setup Guide
            </Link>
            <Link
              to={`/play/${game.id}`}
              onClick={onClose}
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Play className="h-4 w-4 fill-white" />
              Play Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
