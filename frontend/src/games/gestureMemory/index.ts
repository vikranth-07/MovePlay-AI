import { createPhaserHandController } from '../createPhaserGame';
import type { GameControllerHandle, GameMountOptions } from '../types';
import { GestureMemoryScene } from './GestureMemoryScene';

export function mountGestureMemory(options: GameMountOptions): GameControllerHandle {
  return createPhaserHandController(options, (ctx) => new GestureMemoryScene(ctx));
}
