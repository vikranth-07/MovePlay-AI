import Phaser from 'phaser';
import type { GameControlService } from '../../services/gameControlService';
import { soundService } from '../../services/soundService';
import type { DifficultyLevel } from '../../types';
import { GAME_HEIGHT, GAME_WIDTH, type ManagedHandScene } from '../createPhaserGame';
import { createInitialHud, saveHighScore, type GameHUDState } from '../types';

interface MemoryCard {
  id: number;
  symbolId: number;
  x: number;
  y: number;
  w: number;
  h: number;
  faceUp: boolean;
  matched: boolean;
  hovered: boolean;
}

const SYMBOL_COLORS = [
  0x22d3ee, 0xa855f7, 0xf43f5e, 0xfacc15, 0x34d399,
  0xf97316, 0x818cf8, 0xe879f9, 0x38bdf8, 0x84cc16,
];

function getGridConfig(diff: DifficultyLevel): { cols: number; rows: number; time: number } {
  if (diff === 'easy') return { cols: 4, rows: 3, time: 90 }; // 6 pairs
  if (diff === 'hard') return { cols: 5, rows: 4, time: 110 }; // 10 pairs
  return { cols: 4, rows: 4, time: 95 }; // 8 pairs
}

export class GestureMemoryScene extends Phaser.Scene implements ManagedHandScene {
  private control: GameControlService;
  private difficulty: DifficultyLevel;
  private highScore: number;
  private emitHud: (hud: GameHUDState) => void;
  private emitGameOver: (hud: GameHUDState) => void;

  private graphics!: Phaser.GameObjects.Graphics;
  private hud: GameHUDState;
  private cards: MemoryCard[] = [];
  private flippedIds: number[] = [];
  private mismatchTimer = 0;
  private countdownTimer = 0;
  private hudTimer = 0;

  constructor(ctx: {
    control: GameControlService;
    difficulty: DifficultyLevel;
    highScore: number;
    emitHud: (hud: GameHUDState) => void;
    emitGameOver: (hud: GameHUDState) => void;
  }) {
    super('GestureMemoryScene');
    this.control = ctx.control;
    this.difficulty = ctx.difficulty;
    this.highScore = ctx.highScore;
    this.emitHud = ctx.emitHud;
    this.emitGameOver = ctx.emitGameOver;
    const cfg = getGridConfig(this.difficulty);
    this.hud = createInitialHud('gesture-memory', this.highScore, 3, cfg.time);
    this.hud.totalPairs = (cfg.cols * cfg.rows) / 2;
  }

  public create(): void {
    this.graphics = this.add.graphics();
    this.buildDeck();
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
    if (this.hud.phase === 'menu' || this.hud.phase === 'gameover' || this.hud.phase === 'victory') {
      const cfg = getGridConfig(difficulty);
      this.hud.timeRemainingSeconds = cfg.time;
      this.hud.totalPairs = (cfg.cols * cfg.rows) / 2;
      this.buildDeck();
      this.draw(null);
      this.emitHud({ ...this.hud });
    }
  }

  private buildDeck(): void {
    const cfg = getGridConfig(this.difficulty);
    const total = cfg.cols * cfg.rows;
    const pairs = total / 2;
    const symbols: number[] = [];
    for (let i = 0; i < pairs; i++) {
      symbols.push(i, i);
    }
    // Fisher-Yates shuffle
    for (let i = symbols.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [symbols[i], symbols[j]] = [symbols[j], symbols[i]];
    }

    const gap = 16;
    const padX = 110;
    const padY = 44;
    const cardW = (GAME_WIDTH - padX * 2 - gap * (cfg.cols - 1)) / cfg.cols;
    const cardH = (GAME_HEIGHT - padY * 2 - gap * (cfg.rows - 1)) / cfg.rows;

    this.cards = [];
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        const idx = r * cfg.cols + c;
        this.cards.push({
          id: idx,
          symbolId: symbols[idx],
          x: padX + c * (cardW + gap),
          y: padY + r * (cardH + gap),
          w: cardW,
          h: cardH,
          faceUp: false,
          matched: false,
          hovered: false,
        });
      }
    }
  }

  private resetWorld(): void {
    const cfg = getGridConfig(this.difficulty);
    this.control.clearPending();
    this.flippedIds = [];
    this.mismatchTimer = 0;
    this.countdownTimer = 3.2;
    this.hud = createInitialHud('gesture-memory', this.highScore, 3, cfg.time);
    this.hud.totalPairs = (cfg.cols * cfg.rows) / 2;
    this.hud.phase = 'countdown';
    this.hud.countdown = 3;
    this.buildDeck();
    this.emitHud({ ...this.hud });
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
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

    const cfg = getGridConfig(this.difficulty);
    this.hud.elapsedSeconds += dt;
    this.hud.timeRemainingSeconds = Math.max(0, cfg.time - this.hud.elapsedSeconds);

    // Handle mismatch flip-back timer
    if (this.mismatchTimer > 0) {
      this.mismatchTimer -= dt;
      if (this.mismatchTimer <= 0) {
        for (const id of this.flippedIds) {
          const card = this.cards[id];
          if (card && !card.matched) card.faceUp = false;
        }
        this.flippedIds = [];
      }
    }

    const cx = input.cursor ? input.cursor.x * GAME_WIDTH : -999;
    const cy = input.cursor ? input.cursor.y * GAME_HEIGHT : -999;
    if (input.currentGesture !== 'NONE') this.hud.lastGesture = input.currentGesture;

    let hoveredCard: MemoryCard | null = null;
    for (const card of this.cards) {
      const hit = cx >= card.x && cx <= card.x + card.w && cy >= card.y && cy <= card.y + card.h;
      card.hovered = hit && !card.matched;
      if (card.hovered) hoveredCard = card;
    }

    // Pinch once to flip hovered card
    if (input.pinchClicked && hoveredCard && !hoveredCard.faceUp && this.mismatchTimer <= 0 && this.flippedIds.length < 2) {
      hoveredCard.faceUp = true;
      this.flippedIds.push(hoveredCard.id);
      soundService.playFlip();

      if (this.flippedIds.length === 2) {
        this.hud.moves = (this.hud.moves ?? 0) + 1;
        const c1 = this.cards[this.flippedIds[0]];
        const c2 = this.cards[this.flippedIds[1]];
        if (c1.symbolId === c2.symbolId) {
          c1.matched = true;
          c2.matched = true;
          this.flippedIds = [];
          this.hud.matches = (this.hud.matches ?? 0) + 1;
          this.hud.combo += 1;
          this.hud.score += 120 + this.hud.combo * 20;
          soundService.playMatch();

          if ((this.hud.matches ?? 0) >= (this.hud.totalPairs ?? 8)) {
            this.hud.score += Math.round((this.hud.timeRemainingSeconds ?? 0) * 5);
            this.finish('victory', `Matched all pairs in ${this.hud.moves} moves!`);
            return;
          }
        } else {
          this.hud.combo = 0;
          this.mismatchTimer = 0.75;
          soundService.playMismatch();
        }
      }
    }

    if (this.hud.score > this.highScore) {
      this.highScore = this.hud.score;
      this.hud.highScore = this.highScore;
      this.hud.isNewHighScore = true;
    }

    if ((this.hud.timeRemainingSeconds ?? 0) <= 0) {
      this.finish('gameover', 'Time up!');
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
    const saved = saveHighScore('gesture-memory', this.hud.score);
    this.highScore = saved;
    this.hud.highScore = saved;
    if (phase === 'victory') soundService.playWin();
    this.emitHud({ ...this.hud });
    this.emitGameOver({ ...this.hud });
    this.draw(null);
  }

  private drawSymbol(g: Phaser.GameObjects.Graphics, symbolId: number, cx: number, cy: number, size: number): void {
    const color = SYMBOL_COLORS[symbolId % SYMBOL_COLORS.length];
    g.fillStyle(color, 1);
    g.lineStyle(3, 0xffffff, 0.7);
    const s = size * 0.42;

    switch (symbolId % 10) {
      case 0: // Circle
        g.fillCircle(cx, cy, s * 0.85);
        g.strokeCircle(cx, cy, s * 0.85);
        break;
      case 1: // Diamond
        g.beginPath();
        g.moveTo(cx, cy - s);
        g.lineTo(cx + s * 0.85, cy);
        g.lineTo(cx, cy + s);
        g.lineTo(cx - s * 0.85, cy);
        g.closePath();
        g.fillPath();
        break;
      case 2: // Triangle
        g.beginPath();
        g.moveTo(cx, cy - s);
        g.lineTo(cx + s, cy + s * 0.8);
        g.lineTo(cx - s, cy + s * 0.8);
        g.closePath();
        g.fillPath();
        break;
      case 3: // Square
        g.fillRoundedRect(cx - s * 0.75, cy - s * 0.75, s * 1.5, s * 1.5, 6);
        break;
      case 4: // Cross
        g.fillRect(cx - s * 0.28, cy - s, s * 0.56, s * 2);
        g.fillRect(cx - s, cy - s * 0.28, s * 2, s * 0.56);
        break;
      case 5: // Ring
        g.lineStyle(8, color, 1);
        g.strokeCircle(cx, cy, s * 0.72);
        break;
      case 6: // Twin bars
        g.fillRoundedRect(cx - s * 0.7, cy - s * 0.8, s * 0.5, s * 1.6, 5);
        g.fillRoundedRect(cx + s * 0.2, cy - s * 0.8, s * 0.5, s * 1.6, 5);
        break;
      case 7: // Inverted triangle
        g.beginPath();
        g.moveTo(cx - s, cy - s * 0.8);
        g.lineTo(cx + s, cy - s * 0.8);
        g.lineTo(cx, cy + s);
        g.closePath();
        g.fillPath();
        break;
      case 8: // Horizontal capsule
        g.fillRoundedRect(cx - s, cy - s * 0.42, s * 2, s * 0.84, 12);
        break;
      default: // Hexagon-ish badge
        g.fillCircle(cx, cy, s * 0.7);
        g.strokeCircle(cx, cy, s * 0.95);
        break;
    }
  }

  private draw(input: ReturnType<GameControlService['consumeFrameInput']> | null): void {
    const g = this.graphics;
    g.clear();

    g.fillStyle(0x09081c, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    for (const card of this.cards) {
      const cx = card.x + card.w / 2;
      const cy = card.y + card.h / 2;

      if (card.matched) {
        g.fillStyle(0x10b981, 0.16);
        g.fillRoundedRect(card.x, card.y, card.w, card.h, 14);
        g.lineStyle(3, 0x34d399, 0.8);
        g.strokeRoundedRect(card.x, card.y, card.w, card.h, 14);
        this.drawSymbol(g, card.symbolId, cx, cy, Math.min(card.w, card.h) * 0.8);
      } else if (card.faceUp) {
        g.fillStyle(0x312e81, 0.95);
        g.fillRoundedRect(card.x, card.y, card.w, card.h, 14);
        g.lineStyle(3, 0xc084fc, 0.95);
        g.strokeRoundedRect(card.x, card.y, card.w, card.h, 14);
        this.drawSymbol(g, card.symbolId, cx, cy, Math.min(card.w, card.h) * 0.8);
      } else {
        g.fillStyle(card.hovered ? 0x1e2959 : 0x141c38, 0.96);
        g.fillRoundedRect(card.x, card.y, card.w, card.h, 14);
        g.lineStyle(card.hovered ? 3.5 : 2, card.hovered ? 0x22d3ee : 0x6366f1, card.hovered ? 0.95 : 0.55);
        g.strokeRoundedRect(card.x, card.y, card.w, card.h, 14);
        g.lineStyle(2, 0x818cf8, 0.3);
        g.strokeCircle(cx, cy, Math.min(card.w, card.h) * 0.2);
      }
    }

    if (input?.cursor) {
      const x = input.cursor.x * GAME_WIDTH;
      const y = input.cursor.y * GAME_HEIGHT;
      g.fillStyle(input.isPinching ? 0x34d399 : 0x22d3ee, input.isPinching ? 0.38 : 0.22);
      g.fillCircle(x, y, input.isPinching ? 24 : 18);
      g.lineStyle(2.5, input.isPinching ? 0x34d399 : 0xe0f2fe, 0.95);
      g.strokeCircle(x, y, input.isPinching ? 12 : 15);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(x, y, 4);
    }
  }
}
