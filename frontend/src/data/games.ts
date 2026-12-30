import type { GameDefinition } from '../types';

export const GAMES_CATALOG: GameDefinition[] = [
  {
    id: 'finger-pop',
    title: 'Finger Pop Challenge',
    tagline: 'Point with your index finger and pinch to pop glowing bubbles.',
    description:
      'Colorful bubbles float across the arena at rising speeds. Guide your virtual index cursor over each bubble and pinch thumb + index finger to pop combos before time runs out.',
    category: 'Precision',
    difficulty: 'Beginner',
    durationLabel: '1–2 min',
    primaryMovements: ['Point', 'Pinch', 'Open Palm Pause'],
    targetMuscles: 'Finger Precision & Coordination',
    accentGradient: 'from-cyan-500 via-indigo-500 to-purple-500',
    badgeColor: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/30',
    phaseTarget: 'MediaPipe Hand Landmarker + Phaser 3',
    objectives: [
      'Move your index finger tip to hover the cursor over colorful bubbles.',
      'Pinch your thumb and index finger together once to pop each bubble.',
      'Grab golden bonus bubbles and chain streaks as spawn speed increases.',
    ],
  },
  {
    id: 'finger-slice',
    title: 'Finger Slice',
    tagline: 'Swipe fast across arcing fruit — dodge the bombs!',
    description:
      'Vibrant fruits launch across the screen with juicy particle splashes. Slash fast with your index finger to build multi-fruit swipe combos while avoiding explosive bombs.',
    category: 'Reflex',
    difficulty: 'All Levels',
    durationLabel: '1–3 min',
    primaryMovements: ['Swipe', 'Point', 'Open Palm Pause'],
    targetMuscles: 'Hand Speed & Reaction Time',
    accentGradient: 'from-fuchsia-500 via-rose-500 to-amber-500',
    badgeColor: 'text-rose-300 bg-rose-500/15 border-rose-400/30',
    phaseTarget: 'MediaPipe Hand Landmarker + Phaser 3',
    objectives: [
      'Sweep your index finger quickly across launching fruit to slice them.',
      'Slice multiple fruits in a single swipe for combo bonus points.',
      'Keep clear of red bombs to preserve all 3 lives.',
    ],
  },
  {
    id: 'finger-maze',
    title: 'Finger Maze',
    tagline: 'Guide the glowing orb cleanly through multi-level neon mazes.',
    description:
      'Use steady index-finger positioning to steer a luminous ball around tight walls, moving hazards, and bonus stars across escalating labyrinth levels.',
    category: 'Puzzle',
    difficulty: 'Intermediate',
    durationLabel: '2–5 min',
    primaryMovements: ['Point', 'Hold Steady', 'Closed Fist Restart'],
    targetMuscles: 'Fine Motor Control & Focus',
    accentGradient: 'from-emerald-400 via-teal-500 to-indigo-500',
    badgeColor: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
    phaseTarget: 'MediaPipe Hand Landmarker + Phaser 3',
    objectives: [
      'Lead the glowing ball smoothly using your mirrored index finger.',
      'Collect bonus stars and avoid moving barrier patrols.',
      'Reach the glowing finish portal across all 3 levels for top speed bonus.',
    ],
  },
  {
    id: 'gesture-memory',
    title: 'Gesture Memory Match',
    tagline: 'Point and pinch cards to uncover matching pairs fast.',
    description:
      'Flip face-down neon cards using index-finger pointing and crisp thumb-index pinches. Match every pair before the countdown expires in the fewest moves possible.',
    category: 'Memory',
    difficulty: 'All Levels',
    durationLabel: '1–4 min',
    primaryMovements: ['Point', 'Pinch', 'Open Palm Pause'],
    targetMuscles: 'Working Memory & Pinch Accuracy',
    accentGradient: 'from-purple-500 via-violet-500 to-cyan-500',
    badgeColor: 'text-purple-300 bg-purple-500/15 border-purple-400/30',
    phaseTarget: 'MediaPipe Hand Landmarker + Phaser 3',
    objectives: [
      'Hover your index finger over any face-down card to highlight it.',
      'Pinch once to flip a card (holding pinch will not double-click).',
      'Match all pairs before the timer hits zero for bonus points.',
    ],
  },
];
