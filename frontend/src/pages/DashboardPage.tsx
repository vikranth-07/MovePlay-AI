import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Gamepad2,
  Hand,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { GameCard } from '../components/games/GameCard';
import { GameDetailsModal } from '../components/games/GameDetailsModal';
import { GlassCard } from '../components/ui/GlassCard';
import { StatCard } from '../components/ui/StatCard';
import { GAMES_CATALOG } from '../data/games';
import { useUserStats } from '../hooks/useUserStats';
import type { GameDefinition } from '../types';

export function DashboardPage() {
  const { stats, profile } = useUserStats();
  const [selectedGame, setSelectedGame] = useState<GameDefinition | null>(null);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <GlassCard className="relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome back, {profile.displayName}
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your Motion Gaming Command Center
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Review your progress, explore supported motion games, verify your webcam setup,
              and customize accessibility preferences before gameplay phases launch.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/hand-tracker"
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Hand className="h-4 w-4" />
              Open Hand Tracker
            </Link>
            <Link
              to="/games"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
            >
              <Gamepad2 className="h-4 w-4 text-purple-300" />
              Browse Games
            </Link>
            <Link
              to="/instructions"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
            >
              <BookOpen className="h-4 w-4 text-indigo-300" />
              Setup Guide
            </Link>
          </div>
        </div>
      </GlassCard>

      {/* Stats Grid */}
      <section aria-label="Player statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Total Games Played"
            value={stats.totalGamesPlayed}
            helper={
              stats.totalGamesPlayed === 0
                ? 'Sessions will record after gameplay integration'
                : 'Completed motion sessions'
            }
            icon={Gamepad2}
            accent="indigo"
          />
          <StatCard
            label="Total Points"
            value={stats.totalPoints.toLocaleString()}
            helper={
              stats.totalPoints === 0
                ? 'Earn points from real webcam gameplay'
                : 'Cumulative lifetime points'
            }
            icon={Award}
            accent="purple"
          />
          <StatCard
            label="Best Score"
            value={stats.bestScore.toLocaleString()}
            helper={
              stats.bestScore === 0
                ? 'Set your first personal record'
                : 'All-time personal best'
            }
            icon={Trophy}
            accent="cyan"
          />
        </div>
      </section>

      {/* Recent Activity + Quick Setup */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/15 text-purple-200">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Recent Activity
                </h3>
                <p className="text-xs text-slate-400">
                  Real session logs appear here as you play
                </p>
              </div>
            </div>
            <Link
              to="/analytics"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-purple-300 transition hover:text-purple-200"
            >
              Full Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.recentActivity.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <h4 className="mt-4 text-sm font-semibold text-white">
                No activity recorded yet
              </h4>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                MovePlay AI does not populate fake game sessions or simulated AI scores.
                Once real pose tracking and Phaser 3 gameplay connect in upcoming phases,
                your completed runs will appear right here.
              </p>
              <Link
                to="/instructions"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300 transition hover:text-purple-200"
              >
                Prepare your camera space
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-white/10">
              {stats.recentActivity.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{entry.gameTitle}</p>
                    <p className="text-xs text-slate-400">
                      {entry.difficulty.toUpperCase()} · {entry.durationSeconds}s ·{' '}
                      {new Date(entry.playedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="font-display text-base font-bold text-purple-300">
                    {entry.score.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="flex flex-col justify-between lg:col-span-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/15 text-cyan-200">
                <Settings className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Quick Checklist
                </h3>
                <p className="text-xs text-slate-400">Get ready for Phase 2+</p>
              </div>
            </div>

            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-400" />
                <span>Clear 6–8 ft of space in front of your webcam.</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-purple-400" />
                <span>Choose your preferred camera device and difficulty in Settings.</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
                <span>Review body positioning tips for accurate tracking later.</span>
              </li>
            </ul>
          </div>

          <Link
            to="/settings"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white transition hover:border-purple-400/40 hover:bg-white/[0.08]"
          >
            Open Settings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </GlassCard>
      </div>

      {/* Available Games */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-white">
              Available Games
            </h3>
            <p className="mt-0.5 text-sm text-slate-400">
              Preview upcoming motion-controlled titles powered by Phaser 3
            </p>
          </div>
          <Link
            to="/games"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-purple-300 transition hover:text-purple-200"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {GAMES_CATALOG.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              compact
              onSelect={setSelectedGame}
            />
          ))}
        </div>
      </section>

      <GameDetailsModal game={selectedGame} onClose={() => setSelectedGame(null)} />
    </div>
  );
}
