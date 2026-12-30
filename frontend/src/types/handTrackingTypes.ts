/**
 * Official MediaPipe Hand Landmarker 21-landmark indices, types, and gesture definitions
 * for MovePlay AI. Zero mock landmarks or simulated gestures.
 */

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export const HAND_LANDMARK_COUNT = 21;

export const HAND_LANDMARK_INDEX = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
} as const;

export interface KeyHandLandmarkInfo {
  key: 'wrist' | 'thumbTip' | 'indexTip' | 'middleTip' | 'ringTip' | 'pinkyTip';
  label: string;
  index: number;
}

export const KEY_HAND_LANDMARKS: readonly KeyHandLandmarkInfo[] = [
  { key: 'thumbTip', label: 'Thumb Tip', index: HAND_LANDMARK_INDEX.THUMB_TIP },
  { key: 'indexTip', label: 'Index Tip', index: HAND_LANDMARK_INDEX.INDEX_TIP },
  { key: 'middleTip', label: 'Middle Tip', index: HAND_LANDMARK_INDEX.MIDDLE_TIP },
  { key: 'ringTip', label: 'Ring Tip', index: HAND_LANDMARK_INDEX.RING_TIP },
  { key: 'pinkyTip', label: 'Pinky Tip', index: HAND_LANDMARK_INDEX.PINKY_TIP },
  { key: 'wrist', label: 'Wrist', index: HAND_LANDMARK_INDEX.WRIST },
] as const;

export const KEY_HAND_INDICES: ReadonlySet<number> = new Set(
  KEY_HAND_LANDMARKS.map((item) => item.index)
);

/**
 * Standard 21-landmark hand skeleton connection pairs.
 */
export const HAND_SKELETON_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm arch
  [5, 9], [9, 13], [13, 17],
];

export type HandednessLabel = 'Left' | 'Right' | 'Unknown';

export type HandGesture =
  | 'POINT'
  | 'PINCH'
  | 'SWIPE_LEFT'
  | 'SWIPE_RIGHT'
  | 'SWIPE_UP'
  | 'SWIPE_DOWN'
  | 'OPEN_PALM'
  | 'CLOSED_FIST'
  | 'NONE';

export type HandEngineStatus = 'not_initialized' | 'loading' | 'ready' | 'error';

export interface DetectedHand {
  landmarks: HandLandmark[];
  worldLandmarks: HandLandmark[];
  handedness: HandednessLabel;
  score: number; // 0..1 tracking confidence from MediaPipe
}

export interface HandDetectionResult {
  hands: DetectedHand[];
  timestamp: number;
  inferenceTimeMs: number;
}

export interface HandTrackingMetrics {
  fps: number;
  inferenceTimeMs: number;
  skippedFrames: number;
  delegate: 'GPU' | 'CPU' | null;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface GestureThresholds {
  /** EMA smoothing factor for cursor coordinates (0.1..0.9). */
  cursorSmoothingAlpha: number;
  /** Minimum normalized movement delta to update cursor (reduces micro-jitter). */
  cursorDeadZone: number;
  /** Pinch distance / palm size ratio to ENTER pinch state. */
  pinchEnterRatio: number;
  /** Pinch distance / palm size ratio to RELEASE pinch state (hysteresis). */
  pinchReleaseRatio: number;
  /** Minimum cooldown between pinch clicks (ms). */
  pinchCooldownMs: number;
  /** Minimum index-tip velocity (normalized units/sec) to trigger a swipe. */
  swipeVelocityThreshold: number;
  /** Cooldown between swipe triggers (ms). */
  swipeCooldownMs: number;
  /** Hold duration (ms) for OPEN_PALM to trigger pause. */
  openPalmHoldMs: number;
  /** Hold duration (ms) for CLOSED_FIST to trigger restart confirmation. */
  closedFistHoldMs: number;
  /** Cooldown between pause/restart hold triggers (ms). */
  holdActionCooldownMs: number;
}

export const DEFAULT_GESTURE_THRESHOLDS: GestureThresholds = {
  cursorSmoothingAlpha: 0.42,
  cursorDeadZone: 0.0025,
  pinchEnterRatio: 0.34,
  pinchReleaseRatio: 0.48,
  pinchCooldownMs: 220,
  swipeVelocityThreshold: 1.55,
  swipeCooldownMs: 220,
  openPalmHoldMs: 550,
  closedFistHoldMs: 650,
  holdActionCooldownMs: 1400,
};

export interface FingerCoordinates {
  thumbTip: Point2D | null;
  indexTip: Point2D | null;
  middleTip: Point2D | null;
  ringTip: Point2D | null;
  pinkyTip: Point2D | null;
  wrist: Point2D | null;
}

export interface FingerExtensionState {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface GestureEvent {
  id: string;
  gesture: Exclude<HandGesture, 'NONE'>;
  timestamp: number;
  confidence: number;
  position: Point2D | null;
}

export interface HandGestureState {
  handDetected: boolean;
  handCount: number;
  activeHandedness: HandednessLabel;
  trackingQuality: number; // 0..100
  currentGesture: HandGesture;
  cursor: Point2D | null; // Mirror-aware normalized 0..1 coordinates
  cursorVelocity: Point2D; // Normalized units/sec
  cursorSpeed: number;
  pinchRatio: number | null; // thumb-index distance normalized by palm size
  isPinching: boolean;
  pinchJustStarted: boolean;
  swipeDirection: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | null;
  openPalmHoldProgress: number; // 0..1
  closedFistHoldProgress: number; // 0..1
  pauseTriggered: boolean;
  restartTriggered: boolean;
  fingers: FingerCoordinates;
  extended: FingerExtensionState;
  triggeredEvent: GestureEvent | null;
  statusMessage: 'Hand Detected' | 'Show Hand in Frame';
}

export interface HandRenderOptions {
  mirror: boolean;
  showSkeleton: boolean;
  colorblindSafe: boolean;
  isPinching: boolean;
  currentGesture: HandGesture;
}
