import type { DifficultyLevel, GameId, HandGesture, HandGestureState } from '../types';

export type GamePhase =
  | 'menu'
  | 'countdown'
  | 'playing'
  | 'paused'
  | 'restart_confirm'
  | 'gameover'
  | 'victory';

export interface GameHUDState {
  gameId: GameId;
  phase: GamePhase;
  countdown: number;
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  lives: number;
  maxLives: number;
  speedMultiplier: number;
  combo: number;
  elapsedSeconds: number;
  timeRemainingSeconds: number | null;
  lastGesture: HandGesture;
  level?: number;
  totalLevels?: number;
  moves?: number;
  matches?: number;
  totalPairs?: number;
  popped?: number;
  sliced?: number;
  reason?: string;
}

export interface GameControllerHandle {
  start: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  destroy: () => void;
  pushHandState: (state: HandGestureState) => void;
  setPointerTestMode: (enabled: boolean) => void;
  pushPointerMove: (normX: number, normY: number) => void;
  pushPointerDown: (normX: number, normY: number) => void;
  pushPointerUp: () => void;
  setDifficulty: (difficulty: DifficultyLevel) => void;
}

export interface GameMountOptions {
  container: HTMLElement;
  difficulty: DifficultyLevel;
  highScore: number;
  onHudUpdate: (hud: GameHUDState) => void;
  onGameOver: (finalHud: GameHUDState) => void;
}

const HIGH_SCORE_STORAGE_KEY = 'moveplay_ai_hand_high_scores_v1';

export type HighScoreMap = Record<GameId, number>;

const EMPTY_HIGH_SCORES: HighScoreMap = {
  'finger-pop': 0,
  'finger-slice': 0,
  'finger-maze': 0,
  'gesture-memory': 0,
};

export function loadHighScores(): HighScoreMap {
  if (typeof window === 'undefined') return { ...EMPTY_HIGH_SCORES };
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (!raw) return { ...EMPTY_HIGH_SCORES };
    const parsed = JSON.parse(raw) as Partial<HighScoreMap>;
    return {
      'finger-pop': typeof parsed['finger-pop'] === 'number' ? parsed['finger-pop'] : 0,
      'finger-slice': typeof parsed['finger-slice'] === 'number' ? parsed['finger-slice'] : 0,
      'finger-maze': typeof parsed['finger-maze'] === 'number' ? parsed['finger-maze'] : 0,
      'gesture-memory': typeof parsed['gesture-memory'] === 'number' ? parsed['gesture-memory'] : 0,
    };
  } catch {
    return { ...EMPTY_HIGH_SCORES };
  }
}

export function saveHighScore(gameId: GameId, score: number): number {
  const scores = loadHighScores();
  const best = Math.max(scores[gameId] ?? 0, Math.round(score));
  scores[gameId] = best;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, JSON.stringify(scores));
    } catch {
      // Ignore storage errors cleanly
    }
  }
  return best;
}

export function createInitialHud(
  gameId: GameId,
  highScore: number,
  maxLives = 3,
  timeRemainingSeconds: number | null = 60
): GameHUDState {
  return {
    gameId,
    phase: 'menu',
    countdown: 3,
    score: 0,
    highScore,
    isNewHighScore: false,
    lives: maxLives,
    maxLives,
    speedMultiplier: 1,
    combo: 0,
    elapsedSeconds: 0,
    timeRemainingSeconds,
    lastGesture: 'NONE',
    popped: 0,
    sliced: 0,
    moves: 0,
    matches: 0,
  };
}
