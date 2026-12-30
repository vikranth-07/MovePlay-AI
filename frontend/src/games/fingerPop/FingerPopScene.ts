import Phaser from 'phaser';
import type { GameControlService } from '../../services/gameControlService';
import { soundService } from '../../services/soundService';
import type { DifficultyLevel } from '../../types';
import { GAME_HEIGHT, GAME_WIDTH, type ManagedHandScene } from '../createPhaserGame';
import { createInitialHud, saveHighScore, type GameHUDState } from '../types';

interface Bubble {
  id: number;
  x: number;
  y: number;
  baseX: number;
  radius: number;
  vy: number;
  wobbleAmp: number;
  wobbleSpeed: number;
  phase: number;
  color: number;
  rim: number;
  isGold: boolean;
  points: number;
  hovered: boolean;
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface PopRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  color: number;
}

const BUBBLE_PALETTE = [
  { fill: 0x22d3ee, rim: 0xa5f3fc },
  { fill: 0xa855f7, rim: 0xe9d5ff },
  { fill: 0x6366f1, rim: 0xc7d2fe },
  { fill: 0xf43f5e, rim: 0xfecdd3 },
  { fill: 0x34d399, rim: 0xa7f3d0 },
];

const DURATION_BY_DIFF: Record<DifficultyLevel, number> = {
  easy: 60,
  medium: 60,
  hard: 55,
};

export class FingerPopScene extends Phaser.Scene implements ManagedHandScene {
  private control: GameControlService;
  private difficulty: DifficultyLevel;
  private highScore: number;
  private emitHud: (hud: GameHUDState) => void;
  private emitGameOver: (hud: GameHUDState) => void;

  private graphics!: Phaser.GameObjects.Graphics;
  private hud: GameHUDState;
  private bubbles: Bubble[] = [];
  private particles: PopParticle[] = [];
  private rings: PopRing[] = [];
  private spawnTimer = 0;
  private countdownTimer = 0;
  private hudTimer = 0;
  private seq = 0;
  private elapsed = 0;
  private comboResetTimer = 0;

  constructor(ctx: {
    control: GameControlService;
    difficulty: DifficultyLevel;
    highScore: number;
    emitHud: (hud: GameHUDState) => void;
    emitGameOver: (hud: GameHUDState) => void;
  }) {
    super('FingerPopScene');
    this.control = ctx.control;
    this.difficulty = ctx.difficulty;
    this.highScore = ctx.highScore;
    this.emitHud = ctx.emitHud;
    this.emitGameOver = ctx.emitGameOver;
    this.hud = createInitialHud('finger-pop', this.highScore, 3, DURATION_BY_DIFF[this.difficulty]);
  }

  public create(): void {
    this.graphics = this.add.graphics();
    // Seed a few decorative ambient bubbles on menu
    for (let i = 0; i < 6; i++) this.spawnBubble(true);
    this.draw(null);
    this.emitHud({ ...this.hud });
  }

  public startRun(): void {
    this.resetWorld();
  }

  public restartRun(): void {
    this.resetWorld();
  }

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
    if (this.hud.phase === 'menu' || this.hud.phase === 'gameover') {
      this.hud.timeRemainingSeconds = DURATION_BY_DIFF[difficulty];
      this.emitHud({ ...this.hud });
    }
  }

  private resetWorld(): void {
    this.control.clearPending();
    this.bubbles = [];
    this.particles = [];
    this.rings = [];
    this.spawnTimer = 0.25;
    this.countdownTimer = 3.2;
    this.elapsed = 0;
    this.comboResetTimer = 0;
    this.hud = createInitialHud('finger-pop', this.highScore, 3, DURATION_BY_DIFF[this.difficulty]);
    this.hud.phase = 'countdown';
    this.hud.countdown = 3;
    for (let i = 0; i < 4; i++) this.spawnBubble(true);
    this.emitHud({ ...this.hud });
  }

  private spawnBubble(randomY = false): void {
    const scoreFactor = Math.min(1, this.hud.score / 1200);
    const diffMult = this.difficulty === 'hard' ? 1.3 : this.difficulty === 'easy' ? 0.8 : 1;
    const isGold = Math.random() < 0.14;
    const baseRadius = isGold ? 28 : 34 + Math.random() * 18 - scoreFactor * 10;
    const radius = Math.max(22, baseRadius);
    const pal = BUBBLE_PALETTE[Math.floor(Math.random() * BUBBLE_PALETTE.length)];
    const x = radius + 40 + Math.random() * (GAME_WIDTH - (radius + 40) * 2);

    this.bubbles.push({
      id: ++this.seq,
      x,
      baseX: x,
      y: randomY ? 80 + Math.random() * (GAME_HEIGHT - 140) : GAME_HEIGHT + radius + 12,
      radius,
      vy: (48 + Math.random() * 44 + scoreFactor * 52) * diffMult,
      wobbleAmp: 12 + Math.random() * 18,
      wobbleSpeed: 1.5 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      color: isGold ? 0xf59e0b : pal.fill,
      rim: isGold ? 0xfef08a : pal.rim,
      isGold,
      points: isGold ? 50 : radius < 32 ? 25 : 15,
      hovered: false,
    });
  }

  private spawnPopFx(x: number, y: number, color: number, radius: number): void {
    this.rings.push({ x, y, r: radius * 0.6, maxR: radius * 1.9, life: 0.28, color });
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 90 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.38,
        maxLife: 0.38,
        color,
        size: 3.5 + Math.random() * 3.5,
      });
    }
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.elapsed += dt;

    // Update FX
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) {
      r.life -= dt;
      r.r += (r.maxR - r.r) * Math.min(1, dt * 14);
    }
    this.rings = this.rings.filter((r) => r.life > 0);

    const input = this.control.consumeFrameInput();

    if (this.hud.phase === 'menu' || this.hud.phase === 'gameover') {
      for (const b of this.bubbles) {
        b.y -= b.vy * 0.35 * dt;
        b.x = b.baseX + Math.sin(this.elapsed * b.wobbleSpeed + b.phase) * b.wobbleAmp;
        if (b.y < -b.radius - 10) b.y = GAME_HEIGHT + b.radius;
      }
      this.draw(input);
      return;
    }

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

    if (this.hud.phase === 'paused' || this.hud.phase === 'restart_confirm') {
      this.draw(input);
      return;
    }

    // Gesture pause / restart confirmation triggers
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

    // Timer & escalating difficulty
    this.hud.elapsedSeconds += dt;
    this.hud.timeRemainingSeconds = Math.max(0, DURATION_BY_DIFF[this.difficulty] - this.hud.elapsedSeconds);
    const scoreFactor = Math.min(1, this.hud.score / 1200);
    const diffMult = this.difficulty === 'hard' ? 1.35 : this.difficulty === 'easy' ? 0.8 : 1;
    this.hud.speedMultiplier = Math.round((1 + scoreFactor * 0.85) * diffMult * 100) / 100;

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.hud.combo = 0;
    }

    // Dynamic bubble spawning
    this.spawnTimer -= dt;
    const maxBubbles = this.difficulty === 'hard' ? 12 : 9;
    if (this.spawnTimer <= 0 && this.bubbles.length < maxBubbles) {
      this.spawnBubble(false);
      this.spawnTimer = Math.max(0.38, (1.08 - scoreFactor * 0.45) / diffMult);
    }

    const cx = input.cursor ? input.cursor.x * GAME_WIDTH : -999;
    const cy = input.cursor ? input.cursor.y * GAME_HEIGHT : -999;
    if (input.currentGesture !== 'NONE') {
      this.hud.lastGesture = input.currentGesture;
    }

    // Update bubbles + hover state
    for (const b of this.bubbles) {
      b.y -= b.vy * dt;
      b.x = b.baseX + Math.sin(this.elapsed * b.wobbleSpeed + b.phase) * b.wobbleAmp;
      b.hovered = Math.hypot(cx - b.x, cy - b.y) <= b.radius + 20;
    }

    // Single edge-triggered pinch click pops ONLY the closest hovered bubble (never spams!)
    if (input.pinchClicked && input.cursor) {
      let target: Bubble | null = null;
      let bestDist = Infinity;
      for (const b of this.bubbles) {
        const d = Math.hypot(cx - b.x, cy - b.y);
        if (d <= b.radius + 24 && d < bestDist) {
          bestDist = d;
          target = b;
        }
      }

      if (target) {
        this.bubbles = this.bubbles.filter((b) => b.id !== target!.id);
        this.hud.popped = (this.hud.popped ?? 0) + 1;
        this.hud.combo += 1;
        this.comboResetTimer = 2.6;
        const mult = 1 + Math.min(this.hud.combo - 1, 8) * 0.15;
        this.hud.score += Math.round(target.points * mult * diffMult);
        this.spawnPopFx(target.x, target.y, target.isGold ? 0xfde047 : target.color, target.radius);
        soundService.playPop(this.hud.combo);
      }
    }

    this.bubbles = this.bubbles.filter((b) => b.y > -b.radius - 20);

    if (this.hud.score > this.highScore) {
      this.highScore = this.hud.score;
      this.hud.highScore = this.highScore;
      this.hud.isNewHighScore = true;
    }

    if ((this.hud.timeRemainingSeconds ?? 0) <= 0) {
      this.hud.phase = 'gameover';
      this.hud.reason = `Popped ${this.hud.popped ?? 0} bubbles!`;
      const saved = saveHighScore('finger-pop', this.hud.score);
      this.highScore = saved;
      this.hud.highScore = saved;
      soundService.playWin();
      this.emitHud({ ...this.hud });
      this.emitGameOver({ ...this.hud });
      this.draw(input);
      return;
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud({ ...this.hud });
    }
    this.draw(input);
  }

  private draw(input: ReturnType<GameControlService['consumeFrameInput']> | null): void {
    const g = this.graphics;
    g.clear();

    // Backdrop gradient feel
    g.fillStyle(0x060b1d, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x1e1b4b, 0.32);
    g.fillCircle(240, 140, 260);
    g.fillStyle(0x3b0764, 0.28);
    g.fillCircle(740, 380, 290);

    // Pop expanding rings
    for (const r of this.rings) {
      g.lineStyle(4 * (r.life / 0.28), r.color, r.life / 0.28);
      g.strokeCircle(r.x, r.y, r.r);
    }

    // Bubbles
    for (const b of this.bubbles) {
      if (b.hovered) {
        g.fillStyle(0x34d399, 0.22);
        g.fillCircle(b.x, b.y, b.radius + 11);
      }
      g.fillStyle(b.color, b.isGold ? 0.5 : 0.34);
      g.fillCircle(b.x, b.y, b.radius);
      g.lineStyle(b.hovered ? 3.5 : 2.5, b.hovered ? 0x34d399 : b.rim, 0.9);
      g.strokeCircle(b.x, b.y, b.radius);
      // Specular shine
      g.fillStyle(0xffffff, 0.65);
      g.fillCircle(b.x - b.radius * 0.32, b.y - b.radius * 0.32, Math.max(4, b.radius * 0.17));
    }

    // Burst particles
    for (const p of this.particles) {
      g.fillStyle(p.color, Math.max(0, p.life / p.maxLife));
      g.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife));
    }

    // Virtual finger cursor
    if (input?.cursor) {
      const cx = input.cursor.x * GAME_WIDTH;
      const cy = input.cursor.y * GAME_HEIGHT;
      const pinching = input.isPinching;
      g.fillStyle(pinching ? 0x34d399 : 0x22d3ee, pinching ? 0.36 : 0.22);
      g.fillCircle(cx, cy, pinching ? 26 : 20);
      g.lineStyle(3, pinching ? 0x34d399 : 0xe0f2fe, 0.95);
      g.strokeCircle(cx, cy, pinching ? 13 : 16);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(cx, cy, 4.5);
    }
  }
}
