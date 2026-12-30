import Phaser from 'phaser';
import { GameControlService } from '../services/gameControlService';
import type { DifficultyLevel, HandGestureState } from '../types';
import type { GameControllerHandle, GameHUDState, GameMountOptions } from './types';

export interface ManagedHandScene extends Phaser.Scene {
  startRun(): void;
  pauseRun(): void;
  resumeRun(): void;
  restartRun(): void;
  applyDifficulty(difficulty: DifficultyLevel): void;
}

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export function createPhaserHandController(
  options: GameMountOptions,
  sceneFactory: (ctx: {
    control: GameControlService;
    difficulty: DifficultyLevel;
    highScore: number;
    emitHud: (hud: GameHUDState) => void;
    emitGameOver: (hud: GameHUDState) => void;
  }) => ManagedHandScene
): GameControllerHandle {
  const control = new GameControlService();
  const scene = sceneFactory({
    control,
    difficulty: options.difficulty,
    highScore: options.highScore,
    emitHud: options.onHudUpdate,
    emitGameOver: options.onGameOver,
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: options.container,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#070b18',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance',
    },
    scene: [scene],
  });

  return {
    start: () => scene.startRun(),
    pause: () => scene.pauseRun(),
    resume: () => scene.resumeRun(),
    restart: () => scene.restartRun(),
    destroy: () => {
      control.reset();
      game.destroy(true);
    },
    pushHandState: (state: HandGestureState) => control.pushHandState(state),
    setPointerTestMode: (enabled: boolean) => control.setPointerTestMode(enabled),
    pushPointerMove: (x: number, y: number) => control.pushPointerMove(x, y),
    pushPointerDown: (x: number, y: number) => control.pushPointerDown(x, y),
    pushPointerUp: () => control.pushPointerUp(),
    setDifficulty: (difficulty: DifficultyLevel) => scene.applyDifficulty(difficulty),
  };
}
