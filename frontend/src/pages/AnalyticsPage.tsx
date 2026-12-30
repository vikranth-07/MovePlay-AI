import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Check,
  Clock,
  Crosshair,
  Database,
  Flame,
  Gamepad2,
  LogIn,
  LogOut,
  Medal,
  Play,
  Save,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import { ProgressBarChart } from '../components/analytics/ProgressBarChart';
import { AuthModal } from '../components/auth/AuthModal';
import { Badge } from '../components/ui/Badge';
import { GlassCard } from '../components/ui/GlassCard';
import { StatCard } from '../components/ui/StatCard';
import { GAMES_CATALOG } from '../data/games';
import { useUserStats } from '../hooks/useUserStats';
import { formatDuration } from '../services/analyticsService';
import type { GameId } from '../types';

export function AnalyticsPage() {
  const {
    profile,
    updateProfile,
    sessions,
    summary,
    achievements,
    leaderboard,
    clearStats,
    isBackendConfigured,
    isAuthenticated,
    refreshFromBackend,
    fetchLeaderboard,
    logout,
  } = useUserStats();

  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily');
  const [chartMetric, setChartMetric] = useState<'score' | 'games' | 'movements'>('score');
  const [leaderboardFilter, setLeaderboardFilter] = useState<'all' | GameId>('all');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [draftUsername, setDraftUsername] = useState(profile.username);
  const [draftDisplayName, setDraftDisplayName] = useState(profile.displayName);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [draftGoal, setDraftGoal] = useState(profile.fitnessGoal);
  const [profileSaved, setProfileSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const handleOpenEdit = () => {
    setDraftUsername(profile.username);
    setDraftDisplayName(profile.displayName);
    setDraftBio(profile.bio);
    setDraftGoal(profile.fitnessGoal);
    setEditingProfile(true);
  };

  const handleSaveProfile = (event: React.FormEvent) => {
    event.preventDefault();
    updateProfile({
      username: draftUsername,
      displayName: draftDisplayName,
      bio: draftBio,
      fitnessGoal: draftGoal,
    });
    setEditingProfile(false);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-purple-300">
            <BarChart3 className="h-3.5 w-3.5" />
            Phase 5 · Analytics &amp; Fitness
          </div>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
            Progress, Profile &amp; Leaderboard
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            All metrics are computed strictly from your real recorded gameplay sessions. No
            webcam videos are stored.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            className={
              isBackendConfigured
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
            }
          >
            <Database className="h-3 w-3" />
            {isBackendConfigured
              ? isAuthenticated
                ? 'Synced with FastAPI'
                : 'Backend Ready'
              : 'Local Persistence Active'}
          </Badge>

          {isBackendConfigured &&
            (isAuthenticated ? (
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/25"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In / Sync
              </button>
            ))}

          <Link
            to="/games"
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Play className="h-3.5 w-3.5 fill-white" />
            Play a Game
          </Link>
        </div>
      </div>

      {/* User Profile Card */}
      <GlassCard className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />

        {!editingProfile ? (
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-500 text-white shadow-lg shadow-purple-500/25">
                <User className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-bold text-white">
                    {profile.displayName}
                  </h3>
                  <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-xs text-purple-200">
                    @{profile.username}
                  </span>
                  {profileSaved && (
                    <Badge className="border-emerald-400/35 bg-emerald-500/15 text-emerald-200">
                      <Check className="h-3 w-3" />
                      Saved
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-300">{profile.bio}</p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-cyan-300">
                  <Flame className="h-3.5 w-3.5" />
                  Goal: {profile.fitnessGoal}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Games</p>
                  <p className="font-display text-lg font-bold text-white">
                    {summary.totalGamesPlayed}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Total Score</p>
                  <p className="font-display text-lg font-bold text-purple-200">
                    {summary.totalScore.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
                  <p className="text-[10px] uppercase text-slate-400">Highest</p>
                  <p className="font-display text-lg font-bold text-amber-200">
                    {summary.highestScore.toLocaleString()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenEdit}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-purple-400/40 hover:bg-white/10"
              >
                Edit Profile
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="relative space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">Edit Player Profile</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs text-slate-300">
                Username
                <input
                  type="text"
                  value={draftUsername}
                  onChange={(e) => setDraftUsername(e.target.value)}
                  maxLength={24}
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
              <label className="block text-xs text-slate-300">
                Display Name
                <input
                  type="text"
                  value={draftDisplayName}
                  onChange={(e) => setDraftDisplayName(e.target.value)}
                  maxLength={40}
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
              <label className="block text-xs text-slate-300 sm:col-span-2">
                Bio
                <input
                  type="text"
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  maxLength={180}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
              <label className="block text-xs text-slate-300 sm:col-span-2">
                Fitness Goal
                <input
                  type="text"
                  value={draftGoal}
                  onChange={(e) => setDraftGoal(e.target.value)}
                  maxLength={120}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </button>
            </div>
          </form>
        )}
      </GlassCard>

      {/* Fitness & Game Statistics Grid */}
      <section aria-label="Game and fitness statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Games Completed"
            value={summary.totalGamesPlayed}
            helper={
              summary.bestGameTitle
                ? `Top game: ${summary.bestGameTitle}`
                : 'No completed games yet'
            }
            icon={Gamepad2}
            accent="indigo"
          />
          <StatCard
            label="Total Play Duration"
            value={formatDuration(summary.totalDurationSeconds)}
            helper="Cumulative active session time"
            icon={Clock}
            accent="cyan"
          />
          <StatCard
            label="Movement Accuracy"
            value={summary.averageAccuracy !== null ? `${summary.averageAccuracy}%` : '—'}
            helper={
              summary.averageAccuracy !== null
                ? 'Mean real MediaPipe pose visibility'
                : 'Play with webcam to measure'
            }
            icon={Crosshair}
            accent="emerald"
          />
          <StatCard
            label="Total Pinches"
            value={summary.totalJumps}
            helper="Webcam-tracked pinch clicks"
            icon={Activity}
            accent="purple"
          />
          <StatCard
            label="Total Swipes"
            value={summary.totalSquats}
            helper="Webcam-tracked finger swipes"
            icon={Flame}
            accent="purple"
          />
          <StatCard
            label="Best Performance"
            value={summary.highestScore.toLocaleString()}
            helper="All-time single-run high score"
            icon={Trophy}
            accent="cyan"
          />
        </div>
      </section>

      {/* Progress Chart + Leaderboard */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <GlassCard className="xl:col-span-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Progress Dashboard
              </h3>
              <p className="text-xs text-slate-400">
                {period === 'daily' ? 'Last 7 days performance' : 'Last 4 weeks performance'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
                {(['daily', 'weekly'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      period === p
                        ? 'bg-purple-500/30 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
                {(
                  [
                    { key: 'score', label: 'Score' },
                    { key: 'games', label: 'Games' },
                    { key: 'movements', label: 'Moves' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setChartMetric(m.key)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      chartMetric === m.key
                        ? 'bg-indigo-500/30 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5">
            <ProgressBarChart
              buckets={period === 'daily' ? summary.dailySeries : summary.weeklySeries}
              metric={chartMetric}
            />
          </div>
        </GlassCard>

        {/* Leaderboard */}
        <GlassCard className="flex flex-col justify-between xl:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/15 text-amber-200">
                  <Trophy className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Leaderboard
                  </h3>
                  <p className="text-xs text-slate-400">Sorted by total score</p>
                </div>
              </div>

              <select
                aria-label="Filter leaderboard by game mode"
                value={leaderboardFilter}
                onChange={(e) => {
                  const next = e.target.value as 'all' | GameId;
                  setLeaderboardFilter(next);
                  void fetchLeaderboard(next === 'all' ? undefined : next);
                }}
                className="rounded-lg border border-white/15 bg-[#0b1227] px-2.5 py-1.5 text-[11px] text-slate-200 focus:border-purple-400 focus:outline-none"
              >
                <option value="all">All Games</option>
                {GAMES_CATALOG.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-2">Rank</th>
                    <th className="py-2 pr-2">Player</th>
                    <th className="py-2 pr-2 text-right">Total</th>
                    <th className="py-2 text-right">Best</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {leaderboard.map((entry) => (
                    <tr
                      key={entry.username}
                      className={entry.isCurrentUser ? 'bg-purple-500/10' : ''}
                    >
                      <td className="py-2.5 pr-2 font-mono font-bold text-amber-200">
                        #{entry.rank}
                      </td>
                      <td className="py-2.5 pr-2">
                        <span className="font-medium text-white">{entry.displayName}</span>
                        {entry.isCurrentUser && (
                          <span className="ml-1.5 rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] text-purple-200">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-2 text-right font-mono font-semibold text-white">
                        {entry.totalScore.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-mono text-cyan-300">
                        {entry.bestScore.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-slate-400">
            {isBackendConfigured
              ? 'Showing merged global rankings from the FastAPI backend.'
              : 'Showing your real local profile only (zero fake bot players). Global player rankings connect automatically once the FastAPI backend URL is configured.'}
          </p>
        </GlassCard>
      </div>

      {/* Personal Bests per Game */}
      <section>
        <h3 className="mb-4 font-display text-xl font-bold text-white">
          Personal Bests by Game
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {GAMES_CATALOG.map((game) => (
            <GlassCard key={game.id} hover padding="sm" className="p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-white">
                  {game.title}
                </span>
                <Badge className={game.badgeColor}>{game.category}</Badge>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-amber-200">
                {summary.bestScoreByGame[game.id].toLocaleString()}
              </p>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>Best Score</span>
                <Link
                  to={`/play/${game.id}`}
                  className="font-semibold text-purple-300 hover:text-purple-200"
                >
                  Beat it →
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Achievement Badges */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-white">
              Achievement Badges
            </h3>
            <p className="text-xs text-slate-400">
              {unlockedCount} of {achievements.length} unlocked from real gameplay
            </p>
          </div>
          <Badge className="border-purple-400/35 bg-purple-500/15 text-purple-200">
            <Award className="h-3.5 w-3.5" />
            {unlockedCount}/{achievements.length}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((badge) => {
            const pct = Math.min(100, Math.round((badge.progress / badge.target) * 100));
            return (
              <GlassCard
                key={badge.id}
                padding="sm"
                className={`p-4 ${
                  badge.unlocked
                    ? 'border-amber-400/35 bg-gradient-to-br from-amber-500/10 to-purple-500/10'
                    : 'opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        badge.unlocked
                          ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                          : 'border-white/10 bg-white/[0.04] text-slate-500'
                      }`}
                    >
                      <Medal className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold text-white">
                        {badge.title}
                      </h4>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        {badge.category}
                      </span>
                    </div>
                  </div>
                  {badge.unlocked && (
                    <Badge className="border-emerald-400/35 bg-emerald-500/15 text-[10px] text-emerald-200">
                      Unlocked
                    </Badge>
                  )}
                </div>

                <p className="mt-2.5 text-xs text-slate-400">{badge.description}</p>

                <div className="mt-3">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Progress</span>
                    <span className="font-mono text-slate-200">
                      {badge.progress}/{badge.target}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked
                          ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
                          : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Full Game History + Reset Data */}
      <GlassCard>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Game History
            </h3>
            <p className="text-xs text-slate-400">
              Stored locally in your browser (last {sessions.length} recorded sessions)
            </p>
          </div>

          {sessions.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      clearStats();
                      setConfirmClear(false);
                    }}
                    className="cursor-pointer rounded-lg border border-rose-400/45 bg-rose-500/25 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/35"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/35 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear History
                </button>
              )}
            </div>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-white">No sessions logged yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Finish any Phaser 3 game to record your score, duration, jumps, squats, and
              accuracy here.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Game</th>
                  <th className="py-2 pr-3">Difficulty</th>
                  <th className="py-2 pr-3 text-right">Duration</th>
                  <th className="py-2 pr-3 text-right">Pinches</th>
                  <th className="py-2 pr-3 text-right">Swipes</th>
                  <th className="py-2 pr-3 text-right">Accuracy</th>
                  <th className="py-2 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-400">
                      {new Date(s.playedAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-white">{s.gameTitle}</td>
                    <td className="py-2.5 pr-3 uppercase text-slate-400">{s.difficulty}</td>
                    <td className="py-2.5 pr-3 text-right font-mono text-slate-300">
                      {formatDuration(s.durationSeconds)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-cyan-300">
                      {s.jumps}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-fuchsia-300">
                      {s.squats}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-emerald-300">
                      {s.movementAccuracy !== null ? `${s.movementAccuracy}%` : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-purple-200">
                      {s.score.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => void refreshFromBackend(leaderboardFilter === 'all' ? undefined : leaderboardFilter)}
      />
    </div>
  );
}
