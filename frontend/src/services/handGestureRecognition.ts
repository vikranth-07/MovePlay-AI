import {
  DEFAULT_GESTURE_THRESHOLDS,
  HAND_LANDMARK_INDEX,
  type DetectedHand,
  type FingerCoordinates,
  type FingerExtensionState,
  type GestureEvent,
  type GestureThresholds,
  type HandGesture,
  type HandGestureState,
  type HandLandmark,
  type Point2D,
} from '../types/handTrackingTypes';
import {
  CooldownGate,
  Point2DSmoother,
  ScalarSmoother,
  VelocityTracker,
} from './gestureSmoothing';

function dist2D(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mirrorPoint(lm: HandLandmark, mirror: boolean): Point2D {
  return {
    x: Math.max(0, Math.min(1, mirror ? 1 - lm.x : lm.x)),
    y: Math.max(0, Math.min(1, lm.y)),
  };
}

/**
 * Determines which fingers are extended using distance from wrist relative to PIP joints.
 * Rotation-invariant and works cleanly for both Left and Right hands.
 */
export function evaluateFingerExtensions(landmarks: HandLandmark[]): FingerExtensionState {
  const wrist = landmarks[HAND_LANDMARK_INDEX.WRIST];
  const palmSize = Math.max(0.05, dist2D(wrist, landmarks[HAND_LANDMARK_INDEX.MIDDLE_MCP]));

  const isExtended = (tipIdx: number, pipIdx: number, mcpIdx: number): boolean => {
    const tipDist = dist2D(wrist, landmarks[tipIdx]);
    const pipDist = dist2D(wrist, landmarks[pipIdx]);
    const mcpDist = dist2D(wrist, landmarks[mcpIdx]);
    return tipDist > pipDist * 1.07 && tipDist > mcpDist + palmSize * 0.22;
  };

  // Thumb: compare distance from pinky MCP vs thumb IP/MCP for handedness independence
  const pinkyMcp = landmarks[HAND_LANDMARK_INDEX.PINKY_MCP];
  const thumbTip = landmarks[HAND_LANDMARK_INDEX.THUMB_TIP];
  const thumbIp = landmarks[HAND_LANDMARK_INDEX.THUMB_IP];
  const thumbExtended = dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.12;

  return {
    thumb: thumbExtended,
    index: isExtended(
      HAND_LANDMARK_INDEX.INDEX_TIP,
      HAND_LANDMARK_INDEX.INDEX_PIP,
      HAND_LANDMARK_INDEX.INDEX_MCP
    ),
    middle: isExtended(
      HAND_LANDMARK_INDEX.MIDDLE_TIP,
      HAND_LANDMARK_INDEX.MIDDLE_PIP,
      HAND_LANDMARK_INDEX.MIDDLE_MCP
    ),
    ring: isExtended(
      HAND_LANDMARK_INDEX.RING_TIP,
      HAND_LANDMARK_INDEX.RING_PIP,
      HAND_LANDMARK_INDEX.RING_MCP
    ),
    pinky: isExtended(
      HAND_LANDMARK_INDEX.PINKY_TIP,
      HAND_LANDMARK_INDEX.PINKY_PIP,
      HAND_LANDMARK_INDEX.PINKY_MCP
    ),
  };
}

const EMPTY_FINGERS: FingerCoordinates = {
  thumbTip: null,
  indexTip: null,
  middleTip: null,
  ringTip: null,
  pinkyTip: null,
  wrist: null,
};

const EMPTY_EXTENDED: FingerExtensionState = {
  thumb: false,
  index: false,
  middle: false,
  ring: false,
  pinky: false,
};

/**
 * Pure real-time hand gesture recognition engine driven by actual MediaPipe 21-landmark output.
 * Detects: POINT, PINCH (edge-triggered, no repeat while held), SWIPE_*, OPEN_PALM (hold -> pause),
 * and CLOSED_FIST (hold -> restart confirmation).
 */
export class HandGestureRecognizer {
  private thresholds: GestureThresholds = { ...DEFAULT_GESTURE_THRESHOLDS };
  private mirror = true;

  private cursorSmoother = new Point2DSmoother(
    DEFAULT_GESTURE_THRESHOLDS.cursorSmoothingAlpha,
    DEFAULT_GESTURE_THRESHOLDS.cursorDeadZone
  );
  private pinchSmoother = new ScalarSmoother(0.5);
  private velocityTracker = new VelocityTracker(110);

  private pinchCooldown = new CooldownGate(DEFAULT_GESTURE_THRESHOLDS.pinchCooldownMs);
  private swipeCooldown = new CooldownGate(DEFAULT_GESTURE_THRESHOLDS.swipeCooldownMs);
  private holdActionCooldown = new CooldownGate(DEFAULT_GESTURE_THRESHOLDS.holdActionCooldownMs);

  private isPinching = false;
  private openPalmSinceMs: number | null = null;
  private closedFistSinceMs: number | null = null;
  private swipeFlashDirection: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | null = null;
  private swipeFlashUntilMs = 0;
  private eventSeq = 0;

  public configure(patch: Partial<GestureThresholds>, mirror?: boolean): void {
    this.thresholds = { ...this.thresholds, ...patch };
    this.cursorSmoother.configure(
      this.thresholds.cursorSmoothingAlpha,
      this.thresholds.cursorDeadZone
    );
    this.pinchCooldown.setCooldown(this.thresholds.pinchCooldownMs);
    this.swipeCooldown.setCooldown(this.thresholds.swipeCooldownMs);
    this.holdActionCooldown.setCooldown(this.thresholds.holdActionCooldownMs);
    if (typeof mirror === 'boolean') {
      this.mirror = mirror;
    }
  }

  public setMirror(mirror: boolean): void {
    this.mirror = mirror;
  }

  public getThresholds(): GestureThresholds {
    return { ...this.thresholds };
  }

  public getEmptyState(): HandGestureState {
    return {
      handDetected: false,
      handCount: 0,
      activeHandedness: 'Unknown',
      trackingQuality: 0,
      currentGesture: 'NONE',
      cursor: null,
      cursorVelocity: { x: 0, y: 0 },
      cursorSpeed: 0,
      pinchRatio: null,
      isPinching: false,
      pinchJustStarted: false,
      swipeDirection: null,
      openPalmHoldProgress: 0,
      closedFistHoldProgress: 0,
      pauseTriggered: false,
      restartTriggered: false,
      fingers: { ...EMPTY_FINGERS },
      extended: { ...EMPTY_EXTENDED },
      triggeredEvent: null,
      statusMessage: 'Show Hand in Frame',
    };
  }

  public reset(): void {
    this.cursorSmoother.reset();
    this.pinchSmoother.reset();
    this.velocityTracker.reset();
    this.pinchCooldown.reset();
    this.swipeCooldown.reset();
    this.holdActionCooldown.reset();
    this.isPinching = false;
    this.openPalmSinceMs = null;
    this.closedFistSinceMs = null;
    this.swipeFlashDirection = null;
    this.swipeFlashUntilMs = 0;
  }

  private createEvent(
    gesture: Exclude<HandGesture, 'NONE'>,
    timestamp: number,
    confidence: number,
    position: Point2D | null
  ): GestureEvent {
    this.eventSeq += 1;
    return {
      id: `${gesture}-${Math.round(timestamp)}-${this.eventSeq}`,
      gesture,
      timestamp,
      confidence,
      position,
    };
  }

  public evaluate(hands: DetectedHand[], timestampMs: number): HandGestureState {
    if (!hands || hands.length === 0 || !hands[0]?.landmarks?.length) {
      this.openPalmSinceMs = null;
      this.closedFistSinceMs = null;
      this.isPinching = false;
      this.velocityTracker.reset();
      return this.getEmptyState();
    }

    const primary = hands[0];
    const lms = primary.landmarks;
    if (lms.length < 21) {
      return this.getEmptyState();
    }

    // Track key landmarks in mirror-aware normalized screen coordinates
    const fingers: FingerCoordinates = {
      thumbTip: mirrorPoint(lms[HAND_LANDMARK_INDEX.THUMB_TIP], this.mirror),
      indexTip: mirrorPoint(lms[HAND_LANDMARK_INDEX.INDEX_TIP], this.mirror),
      middleTip: mirrorPoint(lms[HAND_LANDMARK_INDEX.MIDDLE_TIP], this.mirror),
      ringTip: mirrorPoint(lms[HAND_LANDMARK_INDEX.RING_TIP], this.mirror),
      pinkyTip: mirrorPoint(lms[HAND_LANDMARK_INDEX.PINKY_TIP], this.mirror),
      wrist: mirrorPoint(lms[HAND_LANDMARK_INDEX.WRIST], this.mirror),
    };

    const palmSize = Math.max(
      0.05,
      dist2D(lms[HAND_LANDMARK_INDEX.WRIST], lms[HAND_LANDMARK_INDEX.MIDDLE_MCP])
    );

    // Raw & smoothed pinch ratio (thumb tip ↔ index tip normalized by palm size)
    const rawPinchRatio =
      dist2D(lms[HAND_LANDMARK_INDEX.THUMB_TIP], lms[HAND_LANDMARK_INDEX.INDEX_TIP]) / palmSize;
    const pinchRatio = this.pinchSmoother.update(rawPinchRatio) ?? rawPinchRatio;

    // Smooth virtual cursor from index finger tip
    const cursor = this.cursorSmoother.update(fingers.indexTip);
    const vel = cursor ? this.velocityTracker.push(cursor, timestampMs) : { vx: 0, vy: 0, speed: 0 };

    const extended = evaluateFingerExtensions(lms);
    const extendedCount =
      (extended.index ? 1 : 0) +
      (extended.middle ? 1 : 0) +
      (extended.ring ? 1 : 0) +
      (extended.pinky ? 1 : 0);

    // 1. Pinch detection with hysteresis + edge-triggered click (never repeats while held!)
    let pinchJustStarted = false;
    let triggeredEvent: GestureEvent | null = null;

    if (!this.isPinching) {
      if (pinchRatio <= this.thresholds.pinchEnterRatio && this.pinchCooldown.tryFire(timestampMs)) {
        this.isPinching = true;
        pinchJustStarted = true;
        triggeredEvent = this.createEvent('PINCH', timestampMs, primary.score, cursor);
      }
    } else if (pinchRatio >= this.thresholds.pinchReleaseRatio) {
      this.isPinching = false;
    }

    // 2. Finger swipe detection (fast index movement)
    let swipeDirection: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | null = null;
    if (
      vel.speed >= this.thresholds.swipeVelocityThreshold &&
      this.swipeCooldown.tryFire(timestampMs)
    ) {
      if (Math.abs(vel.vx) >= Math.abs(vel.vy)) {
        swipeDirection = vel.vx < 0 ? 'LEFT' : 'RIGHT';
      } else {
        swipeDirection = vel.vy < 0 ? 'UP' : 'DOWN';
      }
      this.swipeFlashDirection = swipeDirection;
      this.swipeFlashUntilMs = timestampMs + 280;
      const swipeGesture = `SWIPE_${swipeDirection}` as Exclude<HandGesture, 'NONE'>;
      if (!triggeredEvent) {
        triggeredEvent = this.createEvent(swipeGesture, timestampMs, primary.score, cursor);
      }
    } else if (this.swipeFlashDirection && timestampMs < this.swipeFlashUntilMs) {
      swipeDirection = this.swipeFlashDirection;
    } else {
      this.swipeFlashDirection = null;
    }

    // 3. Open Palm detection (all 4 fingers + thumb extended, hold to pause)
    const isOpenPalmPose = extendedCount === 4 && extended.thumb && !this.isPinching && vel.speed < 0.7;
    let openPalmHoldProgress = 0;
    let pauseTriggered = false;
    if (isOpenPalmPose) {
      if (this.openPalmSinceMs === null) this.openPalmSinceMs = timestampMs;
      openPalmHoldProgress = Math.min(
        1,
        (timestampMs - this.openPalmSinceMs) / this.thresholds.openPalmHoldMs
      );
      if (openPalmHoldProgress >= 1 && this.holdActionCooldown.tryFire(timestampMs)) {
        pauseTriggered = true;
        this.openPalmSinceMs = null;
        triggeredEvent = this.createEvent('OPEN_PALM', timestampMs, primary.score, cursor);
      }
    } else {
      this.openPalmSinceMs = null;
    }

    // 4. Closed Fist detection (all 4 fingers curled, not pinching, hold for restart confirm)
    const isClosedFistPose =
      extendedCount === 0 && !extended.thumb && !this.isPinching && vel.speed < 0.6;
    let closedFistHoldProgress = 0;
    let restartTriggered = false;
    if (isClosedFistPose) {
      if (this.closedFistSinceMs === null) this.closedFistSinceMs = timestampMs;
      closedFistHoldProgress = Math.min(
        1,
        (timestampMs - this.closedFistSinceMs) / this.thresholds.closedFistHoldMs
      );
      if (closedFistHoldProgress >= 1 && this.holdActionCooldown.tryFire(timestampMs)) {
        restartTriggered = true;
        this.closedFistSinceMs = null;
        triggeredEvent = this.createEvent('CLOSED_FIST', timestampMs, primary.score, cursor);
      }
    } else {
      this.closedFistSinceMs = null;
    }

    // 5. Unified current gesture label
    let currentGesture: HandGesture = 'NONE';
    if (this.isPinching) {
      currentGesture = 'PINCH';
    } else if (swipeDirection) {
      currentGesture = `SWIPE_${swipeDirection}` as HandGesture;
    } else if (isOpenPalmPose) {
      currentGesture = 'OPEN_PALM';
    } else if (isClosedFistPose) {
      currentGesture = 'CLOSED_FIST';
    } else if (extended.index) {
      currentGesture = 'POINT';
    }

    return {
      handDetected: true,
      handCount: hands.length,
      activeHandedness: primary.handedness,
      trackingQuality: Math.round(Math.max(0, Math.min(100, primary.score * 100))),
      currentGesture,
      cursor,
      cursorVelocity: { x: vel.vx, y: vel.vy },
      cursorSpeed: vel.speed,
      pinchRatio: Math.round(pinchRatio * 100) / 100,
      isPinching: this.isPinching,
      pinchJustStarted,
      swipeDirection,
      openPalmHoldProgress,
      closedFistHoldProgress,
      pauseTriggered,
      restartTriggered,
      fingers,
      extended,
      triggeredEvent,
      statusMessage: 'Hand Detected',
    };
  }
}

export const handGestureRecognizer = new HandGestureRecognizer();
