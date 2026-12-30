import type { Point2D } from '../types/handTrackingTypes';

/**
 * Exponential Moving Average (EMA) smoother for scalar metrics such as pinch ratios.
 */
export class ScalarSmoother {
  private alpha: number;
  private value: number | null = null;

  constructor(alpha: number) {
    this.alpha = Math.max(0.05, Math.min(1, alpha));
  }

  public setAlpha(alpha: number): void {
    this.alpha = Math.max(0.05, Math.min(1, alpha));
  }

  public update(next: number | null): number | null {
    if (next === null || !Number.isFinite(next)) return this.value;
    if (this.value === null) {
      this.value = next;
    } else {
      this.value = this.alpha * next + (1 - this.alpha) * this.value;
    }
    return this.value;
  }

  public getValue(): number | null {
    return this.value;
  }

  public reset(): void {
    this.value = null;
  }
}

/**
 * 2D point smoother with micro-jitter dead-zone for stable virtual finger cursor control.
 */
export class Point2DSmoother {
  private alpha: number;
  private deadZone: number;
  private value: Point2D | null = null;

  constructor(alpha = 0.42, deadZone = 0.0025) {
    this.alpha = Math.max(0.05, Math.min(1, alpha));
    this.deadZone = Math.max(0, deadZone);
  }

  public configure(alpha: number, deadZone: number): void {
    this.alpha = Math.max(0.05, Math.min(1, alpha));
    this.deadZone = Math.max(0, deadZone);
  }

  public update(next: Point2D | null): Point2D | null {
    if (!next || !Number.isFinite(next.x) || !Number.isFinite(next.y)) {
      return this.value;
    }

    if (!this.value) {
      this.value = { x: next.x, y: next.y };
      return { ...this.value };
    }

    const dx = next.x - this.value.x;
    const dy = next.y - this.value.y;
    const dist = Math.hypot(dx, dy);

    if (dist < this.deadZone) {
      return { ...this.value };
    }

    // Dynamic boost when moving quickly (keeps swipes crisp & zero-lag while calm pointing stays steady!)
    const adaptiveAlpha = dist > 0.06 ? Math.min(0.88, this.alpha + 0.32) : this.alpha;
    this.value = {
      x: this.value.x + adaptiveAlpha * dx,
      y: this.value.y + adaptiveAlpha * dy,
    };

    return { ...this.value };
  }

  public getValue(): Point2D | null {
    return this.value ? { ...this.value } : null;
  }

  public reset(): void {
    this.value = null;
  }
}

interface VelocitySample {
  x: number;
  y: number;
  t: number;
}

/**
 * Rolling velocity estimator over a short time window for robust finger swipe detection.
 */
export class VelocityTracker {
  private windowMs: number;
  private samples: VelocitySample[] = [];

  constructor(windowMs = 110) {
    this.windowMs = windowMs;
  }

  public push(point: Point2D, timestampMs: number): { vx: number; vy: number; speed: number } {
    this.samples.push({ x: point.x, y: point.y, t: timestampMs });
    const cutoff = timestampMs - this.windowMs;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) {
      this.samples.shift();
    }

    if (this.samples.length < 2) {
      return { vx: 0, vy: 0, speed: 0 };
    }

    const oldest = this.samples[0];
    const newest = this.samples[this.samples.length - 1];
    const dtSec = Math.max(0.012, (newest.t - oldest.t) / 1000);
    const vx = (newest.x - oldest.x) / dtSec;
    const vy = (newest.y - oldest.y) / dtSec;
    return { vx, vy, speed: Math.hypot(vx, vy) };
  }

  public reset(): void {
    this.samples = [];
  }
}

/**
 * Simple cooldown gate helper preventing accidental duplicate discrete triggers.
 */
export class CooldownGate {
  private lastFiredMs = -Infinity;
  private cooldownMs: number;

  constructor(cooldownMs: number) {
    this.cooldownMs = Math.max(0, cooldownMs);
  }

  public setCooldown(ms: number): void {
    this.cooldownMs = Math.max(0, ms);
  }

  public tryFire(nowMs: number): boolean {
    if (nowMs - this.lastFiredMs < this.cooldownMs) {
      return false;
    }
    this.lastFiredMs = nowMs;
    return true;
  }

  public reset(): void {
    this.lastFiredMs = -Infinity;
  }
}
