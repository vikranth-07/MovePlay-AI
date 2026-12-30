import type { DifficultyLevel, GameId } from './index';

export interface UserProfile {
  username: string;
  displayName: string;
  bio: string;
  fitnessGoal: string;
  createdAt: string;
}

export interface GameSessionRecord {
  id: string;
  gameId: GameId;
  gameTitle: string;
  score: number;
  durationSeconds: number;
  difficulty: DifficultyLevel;
  playedAt: string;
  jumps: number;
  squats: number;
  moveLeft: number;
  moveRight: number;
  /** Real average pose tracking visibility (0..100). Null when played without active webcam. */
  movementAccuracy: number | null;
  orbsCollected?: number;
  obstaclesCleared?: number;
  repsCompleted?: number;
  stabilityPercent?: number;
}

export interface TimeBucket {
  key: string;
  label: string;
  score: number;
  games: number;
  durationSeconds: number;
  jumps: number;
  squats: number;
}

export interface AnalyticsSummary {
  totalGamesPlayed: number;
  totalScore: number;
  highestScore: number;
  totalDurationSeconds: number;
  totalJumps: number;
  totalSquats: number;
  averageAccuracy: number | null;
  bestGameTitle: string | null;
  bestScoreByGame: Record<GameId, number>;
  dailySeries: TimeBucket[];
  weeklySeries: TimeBucket[];
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'Milestone' | 'Fitness' | 'Skill' | 'Consistency';
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  displayName: string;
  totalScore: number;
  bestScore: number;
  gamesPlayed: number;
  isCurrentUser: boolean;
}
