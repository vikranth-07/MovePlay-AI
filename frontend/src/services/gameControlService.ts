import type { HandGesture, HandGestureState, Point2D } from '../types/handTrackingTypes';

export interface GameInputSnapshot {
  active: boolean;
  source: 'hand' | 'pointer' | 'none';
  cursor: Point2D | null; // normalized 0..1
  prevCursor: Point2D | null;
  speed: number;
  isPinching: boolean;
  pinchClicked: boolean; // edge-triggered single click!
  swipeDirection: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | null;
  pauseRequested: boolean;
  restartRequested: boolean;
  currentGesture: HandGesture;
}

/**
 * Reusable control adapter decoupling HandGestureRecognizer from Phaser 3 games.
 * Guarantees edge-triggered pinch clicks (holding pinch never spams clicks) and
 * cleanly accepts optional pointer/mouse test input when user enables Mouse Test Mode.
 */
export class GameControlService {
  private latestHand: HandGestureState | null = null;
  private pendingPinchClick = false;
  private pendingSwipe: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | null = null;
  private pendingPause = false;
  private pendingRestart = false;
  private lastEventId: string | null = null;
  private lastCursor: Point2D | null = null;

  // Optional mouse fallback (only fed when explicitly enabled)
  private pointerActive = false;
  private pointerPos: Point2D | null = null;
  private pointerDown = false;
  private lastPointerPos: Point2D | null = null;
  private lastPointerMoveAt = 0;
  private pointerSpeed = 0;

  public pushHandState(state: HandGestureState): void {
    this.latestHand = state;

    if (state.pinchJustStarted) {
      this.pendingPinchClick = true;
    }

    if (state.triggeredEvent && state.triggeredEvent.id !== this.lastEventId) {
      this.lastEventId = state.triggeredEvent.id;
      if (state.triggeredEvent.gesture.startsWith('SWIPE_')) {
        this.pendingSwipe = state.triggeredEvent.gesture.replace('SWIPE_', '') as
          | 'LEFT'
          | 'RIGHT'
          | 'UP'
          | 'DOWN';
      }
    }

    if (state.pauseTriggered) {
      this.pendingPause = true;
    }
    if (state.restartTriggered) {
      this.pendingRestart = true;
    }
  }

  public setPointerTestMode(enabled: boolean): void {
    this.pointerActive = enabled;
    if (!enabled) {
      this.pointerPos = null;
      this.pointerDown = false;
      this.pointerSpeed = 0;
    }
  }

  public pushPointerMove(normX: number, normY: number, nowMs: number = performance.now()): void {
    if (!this.pointerActive) return;
    const clamped = { x: Math.max(0, Math.min(1, normX)), y: Math.max(0, Math.min(1, normY)) };
    if (this.lastPointerPos && this.lastPointerMoveAt > 0) {
      const dt = Math.max(0.012, (nowMs - this.lastPointerMoveAt) / 1000);
      this.pointerSpeed = Math.hypot(clamped.x - this.lastPointerPos.x, clamped.y - this.lastPointerPos.y) / dt;
    }
    this.lastPointerPos = clamped;
    this.lastPointerMoveAt = nowMs;
    this.pointerPos = clamped;
  }

  public pushPointerDown(normX: number, normY: number): void {
    if (!this.pointerActive) return;
    this.pointerPos = { x: Math.max(0, Math.min(1, normX)), y: Math.max(0, Math.min(1, normY)) };
    if (!this.pointerDown) {
      this.pointerDown = true;
      this.pendingPinchClick = true;
    }
  }

  public pushPointerUp(): void {
    this.pointerDown = false;
  }

  /**
   * Drains edge-triggered events inside a Phaser scene frame update.
   */
  public consumeFrameInput(): GameInputSnapshot {
    const useHand = Boolean(this.latestHand && this.latestHand.handDetected && this.latestHand.cursor);
    const cursor = useHand
      ? this.latestHand!.cursor
      : this.pointerActive
        ? this.pointerPos
        : null;

    const prevCursor = this.lastCursor ? { ...this.lastCursor } : cursor ? { ...cursor } : null;
    if (cursor) {
      this.lastCursor = { ...cursor };
    }

    const snap: GameInputSnapshot = {
      active: Boolean(cursor),
      source: useHand ? 'hand' : this.pointerActive && this.pointerPos ? 'pointer' : 'none',
      cursor,
      prevCursor,
      speed: useHand ? this.latestHand!.cursorSpeed : this.pointerSpeed,
      isPinching: useHand ? this.latestHand!.isPinching : this.pointerDown,
      pinchClicked: this.pendingPinchClick,
      swipeDirection: this.pendingSwipe,
      pauseRequested: this.pendingPause,
      restartRequested: this.pendingRestart,
      currentGesture: useHand ? this.latestHand!.currentGesture : this.pointerDown ? 'PINCH' : cursor ? 'POINT' : 'NONE',
    };

    this.pendingPinchClick = false;
    this.pendingSwipe = null;
    this.pendingPause = false;
    this.pendingRestart = false;
    this.pointerSpeed *= 0.8;

    return snap;
  }

  public clearPending(): void {
    this.pendingPinchClick = false;
    this.pendingSwipe = null;
    this.pendingPause = false;
    this.pendingRestart = false;
  }

  public reset(): void {
    this.clearPending();
    this.latestHand = null;
    this.lastEventId = null;
    this.lastCursor = null;
    this.pointerPos = null;
    this.pointerDown = false;
    this.lastPointerPos = null;
    this.pointerSpeed = 0;
  }
}
