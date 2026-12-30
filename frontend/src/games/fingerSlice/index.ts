import { createPhaserHandController } from '../createPhaserGame';
import type { GameControllerHandle, GameMountOptions } from '../types';
import { FingerSliceScene } from './FingerSliceScene';

export function mountFingerSlice(options: GameMountOptions): GameControllerHandle {
  return createPhaserHandController(options, (ctx) => new FingerSliceScene(ctx));
}
