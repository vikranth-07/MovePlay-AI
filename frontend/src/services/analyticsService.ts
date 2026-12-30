import type { GameId } from '../types';
import type {
  AchievementBadge,
  AnalyticsSummary,
  GameSessionRecord,
  LeaderboardEntry,
  TimeBucket,
  UserProfile,
} from '../types/analyticsTypes';

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getShortWeekday(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

function getWeekStart(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = (day + 6) % 7; // Monday start
  copy.setDate(copy.getDate() - diff);
  return copy;
}

/**
 * Aggregates real gameplay statistics, daily/weekly trends, and per-game best scores.
 * Uses strictly recorded sessions — never fabricates metrics.
 */
export function computeAnalyticsSummary(
  sessions: GameSessionRecord[],
  referenceDate: Date = new Date()
): AnalyticsSummary {
  const bestScoreByGame: Record<GameId, number> = {
    'finger-pop': 0,
    'finger-slice': 0,
    'finger-maze': 0,
    'gesture-memory': 0,
  };

  let totalScore = 0;
  let highestScore = 0;
  let totalDurationSeconds = 0;
  let totalJumps = 0;
  let totalSquats = 0;
  let accuracySum = 0;
  let accuracyCount = 0;
  let bestGameTitle: string | null = null;

  for (const s of sessions) {
    totalScore += s.score;
    totalDurationSeconds += s.durationSeconds;
    totalJumps += s.jumps ?? 0;
    totalSquats += s.squats ?? 0;

    if (s.score >= highestScore && s.score > 0) {
      highestScore = s.score;
      bestGameTitle = s.gameTitle;
    }

    if (s.gameId in bestScoreByGame) {
      bestScoreByGame[s.gameId] = Math.max(bestScoreByGame[s.gameId], s.score);
    }

    if (typeof s.movementAccuracy === 'number' && Number.isFinite(s.movementAccuracy)) {
      accuracySum += s.movementAccuracy;
      accuracyCount += 1;
    }
  }

  // Last 7 days daily buckets
  const dailyMap = new Map<string, TimeBucket>();
  const dailySeries: TimeBucket[] = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - i
    );
    const key = getLocalDateKey(dt);
    const bucket: TimeBucket = {
      key,
      label: getShortWeekday(dt),
      score: 0,
      games: 0,
      durationSeconds: 0,
      jumps: 0,
      squats: 0,
    };
    dailyMap.set(key, bucket);
    dailySeries.push(bucket);
  }

  // Last 4 weeks buckets (Monday start)
  const weeklyMap = new Map<string, TimeBucket>();
  const weeklySeries: TimeBucket[] = [];
  const currentWeekStart = getWeekStart(referenceDate);
  for (let i = 3; i >= 0; i--) {
    const ws = new Date(
      currentWeekStart.getFullYear(),
      currentWeekStart.getMonth(),
      currentWeekStart.getDate() - i * 7
    );
    const key = getLocalDateKey(ws);
    const label = i === 0 ? 'This Wk' : i === 1 ? 'Last Wk' : ws.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const bucket: TimeBucket = {
      key,
      label,
      score: 0,
      games: 0,
      durationSeconds: 0,
      jumps: 0,
      squats: 0,
    };
    weeklyMap.set(key, bucket);
    weeklySeries.push(bucket);
  }

  for (const s of sessions) {
    const dt = new Date(s.playedAt);
    if (Number.isNaN(dt.getTime())) continue;

    const dKey = getLocalDateKey(dt);
    const dayBucket = dailyMap.get(dKey);
    if (dayBucket) {
      dayBucket.score += s.score;
      dayBucket.games += 1;
      dayBucket.durationSeconds += s.durationSeconds;
      dayBucket.jumps += s.jumps ?? 0;
      dayBucket.squats += s.squats ?? 0;
    }

    const wKey = getLocalDateKey(getWeekStart(dt));
    const weekBucket = weeklyMap.get(wKey);
    if (weekBucket) {
      weekBucket.score += s.score;
      weekBucket.games += 1;
      weekBucket.durationSeconds += s.durationSeconds;
      weekBucket.jumps += s.jumps ?? 0;
      weekBucket.squats += s.squats ?? 0;
    }
  }

  return {
    totalGamesPlayed: sessions.length,
    totalScore,
    highestScore,
    totalDurationSeconds,
    totalJumps,
    totalSquats,
    averageAccuracy: accuracyCount > 0 ? Math.round(accuracySum / accuracyCount) : null,
    bestGameTitle,
    bestScoreByGame,
    dailySeries,
    weeklySeries,
  };
}

/**
 * Derives achievement badges directly from real accumulated player stats.
 */
export function computeAchievements(
  summary: AnalyticsSummary,
  sessions: GameSessionRecord[]
): AchievementBadge[] {
  const uniqueGames = new Set(sessions.map((s) => s.gameId)).size;
  const totalMinutes = Math.floor(summary.totalDurationSeconds / 60);

  return [
    {
      id: 'first-move',
      title: 'First Move',
      description: 'Complete your first recorded gameplay session.',
      category: 'Milestone',
      unlocked: summary.totalGamesPlayed >= 1,
      progress: Math.min(1, summary.totalGamesPlayed),
      target: 1,
    },
    {
      id: 'five-games',
      title: 'Momentum Builder',
      description: 'Play 5 complete motion gaming sessions.',
      category: 'Consistency',
      unlocked: summary.totalGamesPlayed >= 5,
      progress: Math.min(5, summary.totalGamesPlayed),
      target: 5,
    },
    {
      id: 'all-rounder',
      title: 'All-Rounder',
      description: 'Play all 4 MovePlay AI game modes.',
      category: 'Milestone',
      unlocked: uniqueGames >= 4,
      progress: uniqueGames,
      target: 4,
    },
    {
      id: 'jump-starter',
      title: 'Pinch Pro',
      description: 'Perform 25 real webcam-tracked pinch clicks.',
      category: 'Fitness',
      unlocked: summary.totalJumps >= 25,
      progress: Math.min(25, summary.totalJumps),
      target: 25,
    },
    {
      id: 'squat-starter',
      title: 'Swift Swiper',
      description: 'Perform 20 real finger swipe gestures.',
      category: 'Fitness',
      unlocked: summary.totalSquats >= 20,
      progress: Math.min(20, summary.totalSquats),
      target: 20,
    },
    {
      id: 'score-1000',
      title: 'Point Hunter',
      description: 'Reach 1,000 cumulative points across all games.',
      category: 'Skill',
      unlocked: summary.totalScore >= 1000,
      progress: Math.min(1000, summary.totalScore),
      target: 1000,
    },
    {
      id: 'best-500',
      title: 'High Scorer',
      description: 'Score 500+ points in a single run.',
      category: 'Skill',
      unlocked: summary.highestScore >= 500,
      progress: Math.min(500, summary.highestScore),
      target: 500,
    },
    {
      id: 'active-10m',
      title: 'Active 10',
      description: 'Log 10 minutes of active gameplay duration.',
      category: 'Consistency',
      unlocked: totalMinutes >= 10,
      progress: Math.min(10, totalMinutes),
      target: 10,
    },
    {
      id: 'sharp-tracker',
      title: 'Sharp Tracker',
      description: 'Maintain 80%+ average webcam tracking accuracy.',
      category: 'Skill',
      unlocked: (summary.averageAccuracy ?? 0) >= 80,
      progress: summary.averageAccuracy ?? 0,
      target: 80,
    },
  ];
}

/**
 * Builds leaderboard entries sorted by total score descending.
 * Contains only real user data + optional backend entries (never fake bot players).
 */
export function buildLeaderboard(
  profile: UserProfile,
  summary: AnalyticsSummary,
  remoteEntries: LeaderboardEntry[] = []
): LeaderboardEntry[] {
  const localEntry: Omit<LeaderboardEntry, 'rank'> = {
    username: profile.username,
    displayName: profile.displayName || profile.username,
    totalScore: summary.totalScore,
    bestScore: summary.highestScore,
    gamesPlayed: summary.totalGamesPlayed,
    isCurrentUser: true,
  };

  const merged = [
    ...remoteEntries.filter((e) => e.username !== profile.username).map((e) => ({
      username: e.username,
      displayName: e.displayName,
      totalScore: e.totalScore,
      bestScore: e.bestScore,
      gamesPlayed: e.gamesPlayed,
      isCurrentUser: false,
    })),
    localEntry,
  ];

  merged.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return b.bestScore - a.bestScore;
  });

  return merged.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}
