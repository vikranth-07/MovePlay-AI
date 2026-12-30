import { useMemo, useState } from 'react';
import { Gamepad2, Info } from 'lucide-react';
import { GameCard } from '../components/games/GameCard';
import { GameDetailsModal } from '../components/games/GameDetailsModal';
import { GlassCard } from '../components/ui/GlassCard';
import { GAMES_CATALOG } from '../data/games';
import type { GameCategory, GameDefinition } from '../types';

const categories: Array<'All' | GameCategory> = [
  'All',
  'Precision',
  'Reflex',
  'Puzzle',
  'Memory',
];

export function GamesPage() {
  const [activeCategory, setActiveCategory] = useState<'All' | GameCategory>('All');
  const [selectedGame, setSelectedGame] = useState<GameDefinition | null>(null);

  const filteredGames = useMemo(() => {
    if (activeCategory === 'All') return GAMES_CATALOG;
    return GAMES_CATALOG.filter((game) => game.category === activeCategory);
  }, [activeCategory]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-purple-300">
            <Gamepad2 className="h-3.5 w-3.5" />
            Games Library
          </div>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
            Choose Your Hand Gesture Game
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Control every game using your index finger, pinch clicks, fast swipes, open palm
            pause, and closed fist restart via MediaPipe Hand Landmarker.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter games by category"
          className="flex flex-wrap gap-2"
        >
          {categories.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-purple-400/50 bg-gradient-to-r from-indigo-500/30 to-purple-500/30 text-white shadow-sm shadow-purple-500/20'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-100'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Transparent roadmap banner */}
      <GlassCard padding="sm" className="flex items-start gap-3 border-indigo-400/25">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
        <p className="text-xs leading-relaxed text-slate-300">
          <span className="font-semibold text-white">Hand Gesture Arcade:</span> Click{' '}
          <span className="font-semibold text-purple-200">Play Now</span> on any game card to
          launch Phaser 3 with live webcam hand tracking, mirrored skeleton overlay, and high scores.
        </p>
      </GlassCard>

      {/* Games Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {filteredGames.map((game) => (
          <GameCard key={game.id} game={game} onSelect={setSelectedGame} />
        ))}
      </div>

      <GameDetailsModal game={selectedGame} onClose={() => setSelectedGame(null)} />
    </div>
  );
}
