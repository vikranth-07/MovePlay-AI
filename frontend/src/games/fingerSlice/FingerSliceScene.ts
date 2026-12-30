import Phaser from 'phaser';
import type { GameControlService } from '../../services/gameControlService';
import { soundService } from '../../services/soundService';
import type { DifficultyLevel } from '../../types';
import { GAME_HEIGHT, GAME_WIDTH, type ManagedHandScene } from '../createPhaserGame';
import { createInitialHud, saveHighScore, type GameHUDState } from '../types';

interface FruitItem {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  color: number;
  innerColor: number;
  isBomb: boolean;
  sliced: boolean;
}

interface HalfPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  radius: number;
  color: number;
  innerColor: number;
  life: number;
  side: -1 | 1;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  life: number;
  size: number;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

const FRUIT_TYPES = [
  { color: 0x16a34a, inner: 0xf43f5e }, // watermelon
  { color: 0xf97316, inner: 0xfdba74 }, // orange
  { color: 0xa855f7, inner: 0xe9d5ff }, // plum
  { color: 0xeab308, inner: 0xfef08a }, // lemon
  { color: 0x22c55e, inner: 0xbef264 }, // lime
];

function segmentCircleHit(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  r: number
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(cx - ax, cy - ay) <= r;
  const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / lenSq));
  const px = ax + t * dx;
  const py = ay + t * dy;
  return Math.hypot(cx - px, cy - py) <= r;
}

export class FingerSliceScene extends Phaser.Scene implements ManagedHandScene {
  private control: GameControlService;
  private difficulty: DifficultyLevel;
  private highScore: number;
  private emitHud: (hud: GameHUDState) => void;
  private emitGameOver: (hud: GameHUDState) => void;

  private graphics!: Phaser.GameObjects.Graphics;
  private hud: GameHUDState;
  private items: FruitItem[] = [];
  private halves: HalfPiece[] = [];
  private drops: SplashDrop[] = [];
  private trail: TrailPoint[] = [];
  private spawnTimer = 0;
  private countdownTimer = 0;
  private hudTimer = 0;
  private comboWindow = 0;
  private seq = 0;
  private shakeTimer = 0;

  constructor(ctx: {
    control: GameControlService;
    difficulty: DifficultyLevel;
    highScore: number;
    emitHud: (hud: GameHUDState) => void;
    emitGameOver: (hud: GameHUDState) => void;
  }) {
    super('FingerSliceScene');
    this.control = ctx.control;
    this.difficulty = ctx.difficulty;
    this.highScore = ctx.highScore;
    this.emitHud = ctx.emitHud;
    this.emitGameOver = ctx.emitGameOver;
    this.hud = createInitialHud('finger-slice', this.highScore, 3, 60);
  }

  public create(): void {
    this.graphics = this.add.graphics();
    this.draw(null);
    this.emitHud({ ...this.hud });
  }

  public startRun(): void { this.resetWorld(); }
  public restartRun(): void { this.resetWorld(); }

  public pauseRun(): void {
    if (this.hud.phase === 'playing') {
      this.hud.phase = 'paused';
      this.emitHud({ ...this.hud });
    }
  }

  public resumeRun(): void {
    if (this.hud.phase === 'paused' || this.hud.phase === 'restart_confirm') {
      this.hud.phase = 'playing';
      this.control.clearPending();
      this.emitHud({ ...this.hud });
    }
  }

  public applyDifficulty(difficulty: DifficultyLevel): void {
    this.difficulty = difficulty;
  }

  private resetWorld(): void {
    this.control.clearPending();
    this.items = [];
    this.halves = [];
    this.drops = [];
    this.trail = [];
    this.spawnTimer = 0.4;
    this.countdownTimer = 3.2;
    this.comboWindow = 0;
    this.shakeTimer = 0;
    this.hud = createInitialHud('finger-slice', this.highScore, 3, 60);
    this.hud.phase = 'countdown';
    this.hud.countdown = 3;
    this.emitHud({ ...this.hud });
  }

  private launchWave(): void {
    const diffMult = this.difficulty === 'hard' ? 1.3 : this.difficulty === 'easy' ? 0.8 : 1;
    const count = this.difficulty === 'hard' ? 3 : Math.random() < 0.55 ? 2 : 1;
    const bombChance = this.difficulty === 'hard' ? 0.28 : this.difficulty === 'easy' ? 0.14 : 0.2;

    for (let i = 0; i < count; i++) {
      const isBomb = Math.random() < bombChance;
      const ft = FRUIT_TYPES[Math.floor(Math.random() * FRUIT_TYPES.length)];
      const x = 140 + Math.random() * (GAME_WIDTH - 280);
      const targetX = GAME_WIDTH / 2 + (Math.random() - 0.5) * 320;
      const vx = (targetX - x) * (0.45 + Math.random() * 0.25);
      const vy = -(590 + Math.random() * 145) * (0.94 + diffMult * 0.06);

      this.items.push({
        id: ++this.seq,
        x,
        y: GAME_HEIGHT + 45,
        vx,
        vy,
        radius: isBomb ? 28 : 30 + Math.random() * 8,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 4,
        color: isBomb ? 0x1e293b : ft.color,
        innerColor: isBomb ? 0xf43f5e : ft.inner,
        isBomb,
        sliced: false,
      });
    }
  }

  private sliceFruit(item: FruitItem): void {
    item.sliced = true;
    this.hud.sliced = (this.hud.sliced ?? 0) + 1;
    this.hud.combo = this.comboWindow > 0 ? this.hud.combo + 1 : 1;
    this.comboWindow = 0.75;
    const bonus = this.hud.combo >= 3 ? this.hud.combo * 15 : 0;
    this.hud.score += 25 + bonus;
    soundService.playSlice();

    for (const side of [-1, 1] as const) {
      this.halves.push({
        x: item.x + side * 8,
        y: item.y,
        vx: item.vx + side * 120,
        vy: item.vy * 0.4 - 60,
        angle: item.angle,
        spin: side * 5,
        radius: item.radius,
        color: item.color,
        innerColor: item.innerColor,
        life: 1.1,
        side,
      });
    }

    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 180;
      this.drops.push({
        x: item.x,
        y: item.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        color: item.innerColor,
        life: 0.45,
        size: 3 + Math.random() * 4,
      });
    }
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    const input = this.control.consumeFrameInput();

    // Update FX
    for (const t of this.trail) t.life -= dt;
    this.trail = this.trail.filter((t) => t.life > 0);
    for (const h of this.halves) {
      h.life -= dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.vy += 680 * dt;
      h.angle += h.spin * dt;
    }
    this.halves = this.halves.filter((h) => h.life > 0);
    for (const d of this.drops) {
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 500 * dt;
    }
    this.drops = this.drops.filter((d) => d.life > 0);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.hud.phase === 'countdown') {
      this.countdownTimer -= dt;
      const c = Math.max(0, Math.ceil(this.countdownTimer - 0.3));
      if (c !== this.hud.countdown) {
        this.hud.countdown = c;
        this.emitHud({ ...this.hud });
      }
      if (this.countdownTimer <= 0) {
        this.hud.phase = 'playing';
        this.hud.countdown = 0;
        this.control.clearPending();
        this.emitHud({ ...this.hud });
      }
      this.draw(input);
      return;
    }

    if (this.hud.phase !== 'playing') {
      this.draw(input);
      return;
    }

    if (input.pauseRequested) {
      this.hud.phase = 'paused';
      this.hud.lastGesture = 'OPEN_PALM';
      this.emitHud({ ...this.hud });
      return;
    }
    if (input.restartRequested) {
      this.hud.phase = 'restart_confirm';
      this.hud.lastGesture = 'CLOSED_FIST';
      this.emitHud({ ...this.hud });
      return;
    }

    this.hud.elapsedSeconds += dt;
    this.hud.timeRemainingSeconds = Math.max(0, 60 - this.hud.elapsedSeconds);
    if (this.comboWindow > 0) {
      this.comboWindow -= dt;
      if (this.comboWindow <= 0) this.hud.combo = 0;
    }

    const ramp = 1 + Math.min(0.65, this.hud.elapsedSeconds / 65);
    const diffMult = this.difficulty === 'hard' ? 1.25 : this.difficulty === 'easy' ? 0.8 : 1;
    this.hud.speedMultiplier = Math.round(ramp * diffMult * 100) / 100;

    // Record finger trail + check slice collisions
    if (input.cursor) {
      const cx = input.cursor.x * GAME_WIDTH;
      const cy = input.cursor.y * GAME_HEIGHT;
      const px = (input.prevCursor ?? input.cursor).x * GAME_WIDTH;
      const py = (input.prevCursor ?? input.cursor).y * GAME_HEIGHT;
      const movePx = Math.hypot(cx - px, cy - py);

      if (movePx > 2) {
        this.trail.push({ x: cx, y: cy, life: 0.22 });
        if (this.trail.length > 22) this.trail.shift();
      }

      const isSlicing = input.speed > 0.38 || movePx > 9 || input.swipeDirection !== null;
      if (input.currentGesture !== 'NONE') this.hud.lastGesture = input.currentGesture;

      if (isSlicing) {
        for (const item of this.items) {
          if (item.sliced) continue;
          if (segmentCircleHit(px, py, cx, cy, item.x, item.y, item.radius + 14)) {
            if (item.isBomb) {
              item.sliced = true;
              this.hud.lives -= 1;
              this.hud.combo = 0;
              this.shakeTimer = 0.28;
              soundService.playBomb();
              for (let i = 0; i < 16; i++) {
                const a = (Math.PI * 2 * i) / 16;
                this.drops.push({
                  x: item.x,
                  y: item.y,
                  vx: Math.cos(a) * 210,
                  vy: Math.sin(a) * 210,
                  color: i % 2 === 0 ? 0xf43f5e : 0xfde047,
                  life: 0.5,
                  size: 6,
                });
              }
              if (this.hud.lives <= 0) {
                this.finish('Bomb hit!');
                return;
              }
            } else {
              this.sliceFruit(item);
            }
          }
        }
      }
    }

    // Spawn waves
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.launchWave();
      this.spawnTimer = Math.max(0.75, 1.55 / (ramp * diffMult));
    }

    // Physics update
    for (const item of this.items) {
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vy += 650 * dt;
      item.angle += item.spin * dt;
    }
    this.items = this.items.filter((i) => !i.sliced && i.y < GAME_HEIGHT + 90);

    if (this.hud.score > this.highScore) {
      this.highScore = this.hud.score;
      this.hud.highScore = this.highScore;
      this.hud.isNewHighScore = true;
    }

    if ((this.hud.timeRemainingSeconds ?? 0) <= 0) {
      this.finish(`Sliced ${this.hud.sliced ?? 0} fruits!`);
      return;
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud({ ...this.hud });
    }
    this.draw(input);
  }

  private finish(reason: string): void {
    this.hud.phase = 'gameover';
    this.hud.reason = reason;
    const saved = saveHighScore('finger-slice', this.hud.score);
    this.highScore = saved;
    this.hud.highScore = saved;
    if (this.hud.lives > 0) soundService.playWin();
    this.emitHud({ ...this.hud });
    this.emitGameOver({ ...this.hud });
    this.draw(null);
  }

  private draw(input: ReturnType<GameControlService['consumeFrameInput']> | null): void {
    const g = this.graphics;
    g.clear();
    const sx = this.shakeTimer > 0 ? (Math.random() - 0.5) * 14 : 0;
    const sy = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;

    g.fillStyle(0x0c0719, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x4c0519, 0.2);
    g.fillCircle(GAME_WIDTH / 2 + sx, GAME_HEIGHT / 2 + sy, 320);

    // Fruits & Bombs
    for (const item of this.items) {
      const ix = item.x + sx;
      const iy = item.y + sy;
      if (item.isBomb) {
        g.fillStyle(0xf43f5e, 0.22);
        g.fillCircle(ix, iy, item.radius + 9);
        g.fillStyle(0x1e293b, 1);
        g.fillCircle(ix, iy, item.radius);
        g.lineStyle(3, 0xf43f5e, 0.95);
        g.strokeCircle(ix, iy, item.radius);
        g.fillStyle(0xfde047, 1);
        g.fillCircle(ix + 10, iy - item.radius - 4, 6);
        g.lineStyle(2.5, 0xfecdd3, 0.9);
        g.lineBetween(ix - 8, iy - 8, ix + 8, iy + 8);
        g.lineBetween(ix + 8, iy - 8, ix - 8, iy + 8);
      } else {
        g.fillStyle(item.color, 1);
        g.fillCircle(ix, iy, item.radius);
        g.fillStyle(item.innerColor, 0.9);
        g.fillCircle(ix, iy, item.radius * 0.72);
        g.fillStyle(0xffffff, 0.55);
        g.fillCircle(ix - item.radius * 0.3, iy - item.radius * 0.3, item.radius * 0.18);
      }
    }

    // Sliced halves
    for (const h of this.halves) {
      const alpha = Math.max(0, Math.min(1, h.life));
      g.fillStyle(h.color, alpha);
      g.slice(h.x, h.y, h.radius, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5, false);
      g.fillPath();
      g.fillStyle(h.innerColor, alpha);
      g.slice(h.x, h.y, h.radius * 0.72, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5, false);
      g.fillPath();
    }

    // Splash drops
    for (const d of this.drops) {
      g.fillStyle(d.color, Math.max(0, d.life / 0.45));
      g.fillCircle(d.x, d.y, d.size);
    }

    // Glowing blade slicing trail
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const t = i / this.trail.length;
        g.lineStyle(2 + t * 10, 0x38bdf8, t * 0.85);
        g.lineBetween(a.x, a.y, b.x, b.y);
        g.lineStyle(1 + t * 4, 0xffffff, t * 0.9);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
    }

    if (input?.cursor) {
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(input.cursor.x * GAME_WIDTH, input.cursor.y * GAME_HEIGHT, 6);
    }
  }
}
