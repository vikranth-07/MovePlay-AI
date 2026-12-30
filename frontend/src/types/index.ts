export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type GameId =
  | 'finger-pop'
  | 'finger-slice'
  | 'finger-maze'
  | 'gesture-memory';

export type GameCategory = 'Precision' | 'Reflex' | 'Puzzle' | 'Memory';

export interface GameDefinition {
  id: GameId;
  title: string;
  tagline: string;
  description: string;
  category: GameCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'All Levels';
  durationLabel: string;
  primaryMovements: string[];
  targetMuscles: string;
  accentGradient: string;
  badgeColor: string;
  phaseTarget: string;
  objectives: string[];
}

export interface ActivityRecord {
  id: string;
  gameId: GameId;
  gameTitle: string;
  score: number;
  durationSeconds: number;
  difficulty: DifficultyLevel;
  playedAt: string;
}

export interface UserStats {
  totalGamesPlayed: number;
  totalPoints: number;
  bestScore: number;
  recentActivity: ActivityRecord[];
}

export interface SoundSettings {
  muted: boolean;
  masterVolume: number; // 0 - 100
  sfxEnabled: boolean;
  voiceCuesEnabled: boolean;
}

export type MovementSensitivity = 'low' | 'balanced' | 'high';

export interface AccessibilitySettings {
  reducedMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  mirrorCamera: boolean;
  colorblindSafe: boolean;
  showSkeletonGuide: boolean;
  seatedMode: boolean;
  movementSensitivity: MovementSensitivity;
}

export interface AppSettings {
  selectedCameraId: string;
  difficulty: DifficultyLevel;
  sound: SoundSettings;
  accessibility: AccessibilitySettings;
}

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'error';

export type CameraPermissionState =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unsupported'
  | 'unknown';

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export * from './handTrackingTypes';
export * from './analyticsTypes';
