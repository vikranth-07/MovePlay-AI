import Phaser from 'phaser';
import type { GameControlService } from '../../services/gameControlService';
import { soundService } from '../../services/soundService';
import type { DifficultyLevel } from '../../types';
import { GAME_HEIGHT, GAME_WIDTH, type ManagedHandScene } from '../createPhaserGame';
import { createInitialHud, saveHighScore, type GameHUDState } from '../types';

interface WallRect { x: number; y: number; w: number; h: number }
interface StarItem { x: number; y: number; collected: boolean }
interface MovingHazard { x: number; y: number; r: number; minX: number; maxX: number; minY: number; maxY: number; speed: number; phase: number }

interface MazeLevel {
  start: { x: number; y: number };
  goal: { x: number; y: number; r: number };
  walls: WallRect[];
  stars: Array<{ x: number; y: number }>;
  hazards: MovingHazard[];
}

const LEVELS: MazeLevel[] = [
  {
    start: { x: 110, y: 110 },
    goal: { x: 845, y: 425, r: 30 },
    walls: [
      { x: 40, y: 36, w: 880, h: 18 },
      { x: 40, y: 486, w: 880, h: 18 },
      { x: 40, y: 36, w: 18, h: 468 },
      { x: 902, y: 36, w: 18, h: 468 },
      { x: 240, y: 54, w: 22, h: 280 },
      { x: 470, y: 206, w: 22, h: 280 },
      { x: 700, y: 54, w: 22, h: 280 },
    ],
    stars: [
      { x: 150, y: 410 },
      { x: 365, y: 140 },
      { x: 590, y: 410 },
    ],
    hazards: [],
  },
  {
    start: { x: 100, y: 430 },
    goal: { x: 855, y: 105, r: 28 },
    walls: [
      { x: 40, y: 36, w: 880, h: 18 },
      { x: 40, y: 486, w: 880, h: 18 },
      { x: 40, y: 36, w: 18, h: 468 },
      { x: 902, y: 36, w: 18, h: 468 },
      { x: 195, y: 170, w: 22, h: 316 },
      { x: 195, y: 170, w: 260, h: 22 },
      { x: 435, y: 170, w: 22, h: 185 },
      { x: 330, y: 355, w: 320, h: 22 },
      { x: 650, y: 120, w: 22, h: 257 },
      { x: 750, y: 220, w: 152, h: 22 },
    ],
    stars: [
      { x: 125, y: 110 },
      { x: 330, y: 270 },
      { x: 550, y: 245 },
      { x: 785, y: 410 },
    ],
    hazards: [
      { x: 555, y: 105, r: 16, minX: 485, maxX: 615, minY: 105, maxY: 105, speed: 1.8, phase: 0 },
    ],
  },
  {
    start: { x: 105, y: 105 },
    goal: { x: 845, y: 105, r: 28 },
    walls: [
      { x: 40, y: 36, w: 880, h: 18 },
      { x: 40, y: 486, w: 880, h: 18 },
      { x: 40, y: 36, w: 18, h: 468 },
      { x: 902, y: 36, w: 18, h: 468 },
      { x: 185, y: 54, w: 22, h: 300 },
      { x: 185, y: 354, w: 170, h: 22 },
      { x: 355, y: 145, w: 22, h: 231 },
      { x: 480, y: 54, w: 22, h: 280 },
      { x: 480, y: 334, w: 160, h: 22 },
      { x: 640, y: 150, w: 22, h: 206 },
      { x: 760, y: 240, w: 22, h: 246 },
    ],
    stars: [
      { x: 120, y: 420 },
      { x: 270, y: 210 },
      { x: 560, y: 210 },
      { x: 830, y: 410 },
    ],
    hazards: [
      { x: 425, y: 280, r: 15, minX: 425, maxX: 425, minY: 110, maxY: 420, speed: 1.9, phase: 0 },
      { x: 710, y: 280, r: 15, minX: 710, maxX: 710, minY: 110, maxY: 420, speed: 2.2, phase: 1.5 },
    ],
  },
];

const BALL_RADIUS = 16;

function circleRectOverlap(cx: number, cy: number, r: number, rect: WallRect): boolean {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return Math.hypot(cx - nearestX, cy - nearestY) < r;
}

export class FingerMazeScene extends Phaser.Scene implements ManagedHandScene {
  private control: GameControlService;
  private difficulty: DifficultyLevel;
  private highScore: number;
  private emitHud: (hud: GameHUDState) => void;
  private emitGameOver: (hud: GameHUDState) => void;

  private graphics!: Phaser.GameObjects.Graphics;
  private hud: GameHUDState;
  private levelIndex = 0;
  private ball = { x: 110, y: 110 };
  private stars: StarItem[] = [];
  private hazards: MovingHazard[] = [];
  private countdownTimer = 0;
  private hudTimer = 0;
  private t = 0;
  private invulnTimer = 0;

  constructor(ctx: {
    control: GameControlService;
    difficulty: DifficultyLevel;
    highScore: number;
    emitHud: (hud: GameHUDState) => void;
    emitGameOver: (hud: GameHUDState) => void;
  }) {
    super('FingerMazeScene');
    this.control = ctx.control;
    this.difficulty = ctx.difficulty;
    this.highScore = ctx.highScore;
    this.emitHud = ctx.emitHud;
    this.emitGameOver = ctx.emitGameOver;
    this.hud = createInitialHud('finger-maze', this.highScore, 3, 120);
    this.hud.level = 1;
    this.hud.totalLevels = LEVELS.length;
  }

  public create(): void {
    this.graphics = this.add.graphics();
    this.loadLevel(0);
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

  private loadLevel(index: number): void {
    this.levelIndex = index;
    const lv = LEVELS[index];
    this.ball = { x: lv.start.x, y: lv.start.y };
    this.stars = lv.stars.map((s) => ({ x: s.x, y: s.y, collected: false }));
    this.hazards = lv.hazards.map((h) => ({ ...h }));
    this.hud.level = index + 1;
    this.hud.totalLevels = LEVELS.length;
  }

  private resetWorld(): void {
    this.control.clearPending();
    this.countdownTimer = 3.2;
    this.invulnTimer = 0;
    const timeLimit = this.difficulty === 'hard' ? 90 : this.difficulty === 'easy' ? 150 : 120;
    this.hud = createInitialHud('finger-maze', this.highScore, 3, timeLimit);
    this.hud.phase = 'countdown';
    this.hud.countdown = 3;
    this.loadLevel(0);
    this.emitHud({ ...this.hud });
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    const input = this.control.consumeFrameInput();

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

    const timeLimit = this.difficulty === 'hard' ? 90 : this.difficulty === 'easy' ? 150 : 120;
    this.hud.elapsedSeconds += dt;
    this.hud.timeRemainingSeconds = Math.max(0, timeLimit - this.hud.elapsedSeconds);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    const lv = LEVELS[this.levelIndex];

    // Steer ball smoothly toward finger cursor using sub-step collision sliding (prevents wall tunneling!)
    if (input.cursor) {
      if (input.currentGesture !== 'NONE') this.hud.lastGesture = input.currentGesture;
      const tx = input.cursor.x * GAME_WIDTH;
      const ty = input.cursor.y * GAME_HEIGHT;
      const dx = tx - this.ball.x;
      const dy = ty - this.ball.y;
      const stepFactor = Math.min(1, dt * 7.5);
      const maxMove = Math.hypot(dx * stepFactor, dy * stepFactor);
      const steps = Math.max(1, Math.ceil(maxMove / 6));
      const sx = (dx * stepFactor) / steps;
      const sy = (dy * stepFactor) / steps;

      for (let i = 0; i < steps; i++) {
        const nx = this.ball.x + sx;
        if (!lv.walls.some((w) => circleRectOverlap(nx, this.ball.y, BALL_RADIUS, w))) {
          this.ball.x = nx;
        }
        const ny = this.ball.y + sy;
        if (!lv.walls.some((w) => circleRectOverlap(this.ball.x, ny, BALL_RADIUS, w))) {
          this.ball.y = ny;
        }
      }
    }

    // Collect bonus stars
    for (const s of this.stars) {
      if (!s.collected && Math.hypot(this.ball.x - s.x, this.ball.y - s.y) < BALL_RADIUS + 18) {
        s.collected = true;
        this.hud.score += 100;
        soundService.playStar();
      }
    }

    // Update moving hazards
    const diffMult = this.difficulty === 'hard' ? 1.3 : this.difficulty === 'easy' ? 0.75 : 1;
    for (const h of this.hazards) {
      const wave = (Math.sin(this.t * h.speed * diffMult + h.phase) + 1) / 2;
      h.x = h.minX + (h.maxX - h.minX) * wave;
      h.y = h.minY + (h.maxY - h.minY) * wave;

      if (this.invulnTimer <= 0 && Math.hypot(this.ball.x - h.x, this.ball.y - h.y) < BALL_RADIUS + h.r) {
        this.hud.lives -= 1;
        this.invulnTimer = 1.2;
        this.ball = { x: lv.start.x, y: lv.start.y };
        soundService.playBomb();
        if (this.hud.lives <= 0) {
          this.finish('gameover', 'Out of lives!');
          return;
        }
      }
    }

    // Check finish portal
    if (Math.hypot(this.ball.x - lv.goal.x, this.ball.y - lv.goal.y) < lv.goal.r + BALL_RADIUS * 0.4) {
      this.hud.score += 250 + Math.round((this.hud.timeRemainingSeconds ?? 0) * 3);
      soundService.playMatch();
      if (this.levelIndex < LEVELS.length - 1) {
        this.loadLevel(this.levelIndex + 1);
      } else {
        this.finish('victory', 'All 3 maze levels cleared!');
        return;
      }
    }

    if (this.hud.score > this.highScore) {
      this.highScore = this.hud.score;
      this.hud.highScore = this.highScore;
      this.hud.isNewHighScore = true;
    }

    if ((this.hud.timeRemainingSeconds ?? 0) <= 0) {
      this.finish('gameover', 'Time expired!');
      return;
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud({ ...this.hud });
    }
    this.draw(input);
  }

  private finish(phase: 'gameover' | 'victory', reason: string): void {
    this.hud.phase = phase;
    this.hud.reason = reason;
    const saved = saveHighScore('finger-maze', this.hud.score);
    this.highScore = saved;
    this.hud.highScore = saved;
    if (phase === 'victory') soundService.playWin();
    this.emitHud({ ...this.hud });
    this.emitGameOver({ ...this.hud });
    this.draw(null);
  }

  private draw(input: ReturnType<GameControlService['consumeFrameInput']> | null): void {
    const g = this.graphics;
    g.clear();

    const lv = LEVELS[this.levelIndex];
    g.fillStyle(0x05141a, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Walls
    for (const w of lv.walls) {
      g.fillStyle(0x312e81, 0.95);
      g.fillRoundedRect(w.x, w.y, w.w, w.h, 6);
      g.lineStyle(2, 0x818cf8, 0.85);
      g.strokeRoundedRect(w.x, w.y, w.w, w.h, 6);
    }

    // Finish portal
    const pulse = 1 + Math.sin(this.t * 5) * 0.14;
    g.fillStyle(0x10b981, 0.25);
    g.fillCircle(lv.goal.x, lv.goal.y, lv.goal.r * 1.45 * pulse);
    g.lineStyle(4, 0x34d399, 0.95);
    g.strokeCircle(lv.goal.x, lv.goal.y, lv.goal.r);
    g.fillStyle(0xd1fae5, 0.95);
    g.fillCircle(lv.goal.x, lv.goal.y, 9);

    // Stars
    for (const s of this.stars) {
      if (s.collected) continue;
      g.fillStyle(0xfde047, 0.24);
      g.fillCircle(s.x, s.y, 18);
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(s.x, s.y, 9);
    }

    // Moving hazards
    for (const h of this.hazards) {
      g.fillStyle(0xf43f5e, 0.26);
      g.fillCircle(h.x, h.y, h.r + 8);
      g.fillStyle(0xe11d48, 1);
      g.fillCircle(h.x, h.y, h.r);
    }

    // Target finger tether line
    if (input?.cursor && this.hud.phase === 'playing') {
      g.lineStyle(1.5, 0x22d3ee, 0.35);
      g.lineBetween(this.ball.x, this.ball.y, input.cursor.x * GAME_WIDTH, input.cursor.y * GAME_HEIGHT);
      g.strokeCircle(input.cursor.x * GAME_WIDTH, input.cursor.y * GAME_HEIGHT, 9);
    }

    // Ball
    if (!(this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0)) {
      g.fillStyle(0x22d3ee, 0.32);
      g.fillCircle(this.ball.x, this.ball.y, BALL_RADIUS + 8);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(this.ball.x, this.ball.y, BALL_RADIUS);
      g.fillStyle(0xe0f2fe, 0.95);
      g.fillCircle(this.ball.x - 4, this.ball.y - 4, 5);
    }
  }
}
