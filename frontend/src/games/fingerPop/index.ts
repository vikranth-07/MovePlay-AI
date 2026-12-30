import { createPhaserHandController } from '../createPhaserGame';
import type { GameControllerHandle, GameMountOptions } from '../types';
import { FingerPopScene } from './FingerPopScene';

export function mountFingerPop(options: GameMountOptions): GameControllerHandle {
  return createPhaserHandController(options, (ctx) => new FingerPopScene(ctx));
}
