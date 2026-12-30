import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildLeaderboard,
  computeAchievements,
  computeAnalyticsSummary,
} from '../services/analyticsService';
import { apiClient } from '../services/apiClient';
import { authService } from '../services/authService';
import type { ActivityRecord, GameId, UserStats } from '../types';
import type {
  GameSessionRecord,
  LeaderboardEntry,
  UserProfile,
} from '../types/analyticsTypes';

const STATS_STORAGE_KEY = 'moveplay_ai_stats_v1';
const SESSIONS_STORAGE_KEY = 'moveplay_ai_sessions_v1';
const PROFILE_STORAGE_KEY = 'moveplay_ai_profile_v1';

const MAX_STORED_SESSIONS = 200;

export const DEFAULT_PROFILE: UserProfile = {
  username: 'player1',
  displayName: 'MovePlay Player',
  bio: 'Playing hands-free with real-time computer vision.',
  fitnessGoal: 'Build daily movement streaks with squats & jumps',
  createdAt: new Date().toISOString(),
};

function loadProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      username:
        typeof parsed.username === 'string' && parsed.username.trim()
          ? parsed.username.trim()
          : DEFAULT_PROFILE.username,
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : DEFAULT_PROFILE.displayName,
      bio: typeof parsed.bio === 'string' ? parsed.bio : DEFAULT_PROFILE.bio,
      fitnessGoal:
        typeof parsed.fitnessGoal === 'string'
          ? parsed.fitnessGoal
          : DEFAULT_PROFILE.fitnessGoal,
      createdAt:
        typeof parsed.createdAt === 'string'
          ? parsed.createdAt
          : DEFAULT_PROFILE.createdAt,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

const VALID_GAME_IDS = new Set<string>([
  'finger-pop',
  'finger-slice',
  'finger-maze',
  'gesture-memory',
]);

function loadSessions(): GameSessionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return (parsed as GameSessionRecord[]).filter((s) => VALID_GAME_IDS.has(s.gameId));
      }
    }

    const legacyRaw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<UserStats>;
      if (Array.isArray(legacy.recentActivity)) {
        return legacy.recentActivity
          .filter((act) => VALID_GAME_IDS.has(act.gameId))
          .map((act) => ({
            id: act.id,
            gameId: act.gameId,
            gameTitle: act.gameTitle,
            score: act.score,
            durationSeconds: act.durationSeconds,
            difficulty: act.difficulty,
            playedAt: act.playedAt,
            jumps: 0,
            squats: 0,
            moveLeft: 0,
            moveRight: 0,
            movementAccuracy: null,
          }));
      }
    }
    return [];
  } catch {
    return [];
  }
}

export type RecordSessionInput = Omit<ActivityRecord, 'id' | 'playedAt'> &
  Partial<
    Pick<
      GameSessionRecord,
      | 'jumps'
      | 'squats'
      | 'moveLeft'
      | 'moveRight'
      | 'movementAccuracy'
      | 'orbsCollected'
      | 'obstaclesCleared'
      | 'repsCompleted'
      | 'stabilityPercent'
    >
  >;

/**
 * Local-first + FastAPI-synced analytics, profile, auth, achievement, and leaderboard hook.
 * Never stores or uploads webcam video recordings.
 */
export function useUserStats() {
  const [profile, setProfile] = useState<UserProfile>(loadProfile);
  const [sessions, setSessions] = useState<GameSessionRecord[]>(loadSessions);
  const [remoteLeaderboard, setRemoteLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    apiClient.isBackendConfigured() && authService.isAuthenticated()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
      const summarySnap = computeAnalyticsSummary(sessions);
      const legacyView: UserStats = {
        totalGamesPlayed: summarySnap.totalGamesPlayed,
        totalPoints: summarySnap.totalScore,
        bestScore: summarySnap.highestScore,
        recentActivity: sessions.slice(0, 10).map((s) => ({
          id: s.id,
          gameId: s.gameId,
          gameTitle: s.gameTitle,
          score: s.score,
          durationSeconds: s.durationSeconds,
          difficulty: s.difficulty,
          playedAt: s.playedAt,
        })),
      };
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(legacyView));
    } catch {
      // Ignore storage errors
    }
  }, [sessions]);

  const refreshFromBackend = useCallback(async (gameFilter?: GameId) => {
    if (!apiClient.isBackendConfigured()) return;

    const authed = authService.isAuthenticated();
    setIsAuthenticated(authed);

    let currentUsername: string | undefined;
    if (authed) {
      try {
        const [remoteProfile, remoteSessions] = await Promise.all([
          apiClient.getMe(),
          apiClient.fetchGameHistory(undefined, MAX_STORED_SESSIONS),
        ]);
        setProfile(remoteProfile);
        setSessions(remoteSessions);
        currentUsername = remoteProfile.username;
      } catch {
        // Token may have expired or been revoked
        await authService.logout();
        setIsAuthenticated(false);
      }
    }

    try {
      const board = await apiClient.fetchLeaderboard(gameFilter, 20, currentUsername);
      setRemoteLeaderboard(board);
    } catch {
      // Keep existing local leaderboard silently if backend is unreachable
    }
  }, []);

  const fetchLeaderboard = useCallback(
    async (gameFilter?: GameId) => {
      if (!apiClient.isBackendConfigured()) return;
      try {
        const board = await apiClient.fetchLeaderboard(
          gameFilter,
          20,
          isAuthenticated ? profile.username : undefined
        );
        setRemoteLeaderboard(board);
      } catch {
        // Ignore offline errors
      }
    },
    [isAuthenticated, profile.username]
  );

  useEffect(() => {
    if (apiClient.isBackendConfigured()) {
      void refreshFromBackend();
    }
  }, [refreshFromBackend]);

  const logout = useCallback(async () => {
    await authService.logout();
    setIsAuthenticated(false);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Omit<UserProfile, 'createdAt'>>) => {
      setProfile((prev) => {
        const next: UserProfile = {
          ...prev,
          username:
            typeof patch.username === 'string' && patch.username.trim()
              ? patch.username.trim().slice(0, 24)
              : prev.username,
          displayName:
            typeof patch.displayName === 'string'
              ? patch.displayName.trim().slice(0, 40) || prev.displayName
              : prev.displayName,
          bio: typeof patch.bio === 'string' ? patch.bio.slice(0, 180) : prev.bio,
          fitnessGoal:
            typeof patch.fitnessGoal === 'string'
              ? patch.fitnessGoal.slice(0, 120)
              : prev.fitnessGoal,
        };
        if (apiClient.isBackendConfigured() && authService.isAuthenticated()) {
          void apiClient.updateProfile(next).catch(() => {});
        }
        return next;
      });
    },
    []
  );

  const recordSession = useCallback((record: RecordSessionInput) => {
    const entry: GameSessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      gameId: record.gameId,
      gameTitle: record.gameTitle,
      score: Math.max(0, Math.round(record.score)),
      durationSeconds: Math.max(1, Math.round(record.durationSeconds)),
      difficulty: record.difficulty,
      playedAt: new Date().toISOString(),
      jumps: Math.max(0, record.jumps ?? 0),
      squats: Math.max(0, record.squats ?? 0),
      moveLeft: Math.max(0, record.moveLeft ?? 0),
      moveRight: Math.max(0, record.moveRight ?? 0),
      movementAccuracy:
        typeof record.movementAccuracy === 'number'
          ? Math.max(0, Math.min(100, Math.round(record.movementAccuracy)))
          : null,
      orbsCollected: record.orbsCollected,
      obstaclesCleared: record.obstaclesCleared,
      repsCompleted: record.repsCompleted,
      stabilityPercent: record.stabilityPercent,
    };

    setSessions((prev) => [entry, ...prev].slice(0, MAX_STORED_SESSIONS));

    if (apiClient.isBackendConfigured() && authService.isAuthenticated()) {
      void apiClient
        .recordGameSession({
          gameId: entry.gameId,
          gameTitle: entry.gameTitle,
          score: entry.score,
          durationSeconds: entry.durationSeconds,
          difficulty: entry.difficulty,
          jumps: entry.jumps,
          squats: entry.squats,
          moveLeft: entry.moveLeft,
          moveRight: entry.moveRight,
          movementAccuracy: entry.movementAccuracy,
          orbsCollected: entry.orbsCollected,
          obstaclesCleared: entry.obstaclesCleared,
          repsCompleted: entry.repsCompleted,
          stabilityPercent: entry.stabilityPercent,
        })
        .catch(() => {});
    }
  }, []);

  const clearStats = useCallback(() => {
    setSessions([]);
    try {
      window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
      window.localStorage.removeItem(STATS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const summary = useMemo(() => computeAnalyticsSummary(sessions), [sessions]);
  const achievements = useMemo(
    () => computeAchievements(summary, sessions),
    [summary, sessions]
  );
  const leaderboard = useMemo(
    () =>
      remoteLeaderboard.length > 0
        ? remoteLeaderboard
        : buildLeaderboard(profile, summary, []),
    [profile, summary, remoteLeaderboard]
  );

  const stats: UserStats = useMemo(
    () => ({
      totalGamesPlayed: summary.totalGamesPlayed,
      totalPoints: summary.totalScore,
      bestScore: summary.highestScore,
      recentActivity: sessions.slice(0, 10),
    }),
    [summary, sessions]
  );

  return {
    stats,
    sessions,
    profile,
    updateProfile,
    summary,
    achievements,
    leaderboard,
    recordSession,
    clearStats,
    isBackendConfigured: apiClient.isBackendConfigured(),
    isAuthenticated,
    refreshFromBackend,
    fetchLeaderboard,
    logout,
  };
}
