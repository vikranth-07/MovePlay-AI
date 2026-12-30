import { createPhaserHandController } from '../createPhaserGame';
import type { GameControllerHandle, GameMountOptions } from '../types';
import { FingerMazeScene } from './FingerMazeScene';

export function mountFingerMaze(options: GameMountOptions): GameControllerHandle {
  return createPhaserHandController(options, (ctx) => new FingerMazeScene(ctx));
}
