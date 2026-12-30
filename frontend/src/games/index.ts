import type { GameId } from '../types';
import { mountFingerMaze } from './fingerMaze';
import { mountFingerPop } from './fingerPop';
import { mountFingerSlice } from './fingerSlice';
import { mountGestureMemory } from './gestureMemory';
import type { GameControllerHandle, GameMountOptions } from './types';

export { GAMES_CATALOG } from '../data/games';
export * from './types';
export { GameControlService } from '../services/gameControlService';

export function mountGameById(
  gameId: GameId,
  options: GameMountOptions
): GameControllerHandle {
  switch (gameId) {
    case 'finger-pop':
      return mountFingerPop(options);
    case 'finger-slice':
      return mountFingerSlice(options);
    case 'finger-maze':
      return mountFingerMaze(options);
    case 'gesture-memory':
      return mountGestureMemory(options);
  }
}
