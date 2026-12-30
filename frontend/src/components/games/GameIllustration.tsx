import type { GameId } from '../../types';

interface GameIllustrationProps {
  gameId: GameId;
  className?: string;
}

/**
 * Custom vector artwork for each MovePlay AI finger/hand gesture game.
 */
export function GameIllustration({ gameId, className = '' }: GameIllustrationProps) {
  switch (gameId) {
    case 'finger-pop':
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="fp-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#082f49" />
              <stop offset="55%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#3b0764" />
            </linearGradient>
            <radialGradient id="fp-b1" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#cffafe" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#0e7490" stopOpacity="0.18" />
            </radialGradient>
            <radialGradient id="fp-b2" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#f5d0fe" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#a855f7" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#581c87" stopOpacity="0.18" />
            </radialGradient>
            <radialGradient id="fp-gold" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="1" />
              <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#b45309" stopOpacity="0.2" />
            </radialGradient>
          </defs>
          <rect width="400" height="220" fill="url(#fp-bg)" />
          <circle cx="96" cy="76" r="44" fill="url(#fp-b1)" stroke="#67e8f9" strokeWidth="2" />
          <circle cx="80" cy="60" r="8" fill="#ffffff" opacity="0.65" />
          <circle cx="298" cy="68" r="38" fill="url(#fp-b2)" stroke="#e879f9" strokeWidth="2" />
          <circle cx="284" cy="54" r="6" fill="#ffffff" opacity="0.6" />
          <circle cx="204" cy="116" r="36" fill="url(#fp-gold)" stroke="#fde047" strokeWidth="2.5" />
          <circle cx="191" cy="103" r="6" fill="#ffffff" opacity="0.7" />
          <circle cx="122" cy="164" r="24" fill="url(#fp-b2)" stroke="#c084fc" strokeWidth="1.5" />
          <circle cx="316" cy="162" r="28" fill="url(#fp-b1)" stroke="#22d3ee" strokeWidth="1.5" />
          {/* Pop burst around center cursor */}
          <g stroke="#34d399" strokeWidth="2.5" strokeLinecap="round">
            <line x1="204" y1="68" x2="204" y2="54" />
            <line x1="246" y1="88" x2="256" y2="78" />
            <line x1="162" y1="88" x2="152" y2="78" />
            <line x1="252" y1="126" x2="266" y2="132" />
          </g>
          {/* Virtual index finger cursor */}
          <circle cx="204" cy="116" r="14" fill="none" stroke="#34d399" strokeWidth="2.5" />
          <circle cx="204" cy="116" r="5" fill="#ecfdf5" />
        </svg>
      );

    case 'finger-slice':
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="fs-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1035" />
              <stop offset="55%" stopColor="#4c0519" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="fs-trail" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
              <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#f8fafc" stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#fs-bg)" />
          {/* Sliced watermelon halves */}
          <g transform="translate(152 104) rotate(-22)">
            <path d="M-38,0 A38,38 0 0,0 38,0 Z" fill="#16a34a" />
            <path d="M-31,0 A31,31 0 0,0 31,0 Z" fill="#f43f5e" />
            <circle cx="-12" cy="12" r="2.5" fill="#0f172a" />
            <circle cx="0" cy="18" r="2.5" fill="#0f172a" />
            <circle cx="12" cy="11" r="2.5" fill="#0f172a" />
          </g>
          <g transform="translate(174 88) rotate(14)">
            <path d="M-38,0 A38,38 0 0,1 38,0 Z" fill="#16a34a" />
            <path d="M-31,0 A31,31 0 0,1 31,0 Z" fill="#fb7185" />
          </g>
          {/* Orange */}
          <circle cx="278" cy="118" r="30" fill="#f97316" />
          <circle cx="278" cy="118" r="24" fill="#fb923c" />
          <circle cx="270" cy="108" r="6" fill="#fed7aa" opacity="0.65" />
          {/* Bomb */}
          <circle cx="96" cy="158" r="22" fill="#1e293b" stroke="#f43f5e" strokeWidth="2.5" />
          <path d="M96 136 Q104 122 114 126" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="116" cy="126" r="5" fill="#fde047" />
          {/* Swipe slash trail */}
          <path d="M68 154 Q188 122 332 48" fill="none" stroke="url(#fs-trail)" strokeWidth="8" strokeLinecap="round" />
          {/* Splash drops */}
          <circle cx="196" cy="70" r="4" fill="#fb7185" />
          <circle cx="212" cy="134" r="5" fill="#fda4af" />
          <circle cx="238" cy="82" r="3.5" fill="#fb923c" />
        </svg>
      );

    case 'finger-maze':
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="fm-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#042f2e" />
              <stop offset="55%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#090f24" />
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#fm-bg)" />
          {/* Maze walls */}
          <g fill="none" stroke="#818cf8" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
            <rect x="64" y="34" width="272" height="152" rx="10" stroke="#6366f1" strokeWidth="7" />
            <line x1="128" y1="34" x2="128" y2="132" />
            <line x1="192" y1="88" x2="192" y2="186" />
            <line x1="256" y1="34" x2="256" y2="136" />
            <line x1="128" y1="132" x2="158" y2="132" />
            <line x1="256" y1="136" x2="296" y2="136" />
          </g>
          {/* Glowing path */}
          <path d="M96 66 V158 H160 V62 H224 V160 H298 V66" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 6" opacity="0.6" />
          {/* Player glowing orb */}
          <circle cx="96" cy="66" r="18" fill="#22d3ee" opacity="0.28" />
          <circle cx="96" cy="66" r="10" fill="#e0f2fe" stroke="#22d3ee" strokeWidth="2.5" />
          {/* Goal portal */}
          <circle cx="302" cy="68" r="20" fill="#34d399" opacity="0.24" />
          <circle cx="302" cy="68" r="12" fill="none" stroke="#34d399" strokeWidth="3.5" />
          <circle cx="302" cy="68" r="5" fill="#d1fae5" />
          {/* Star */}
          <circle cx="224" cy="112" r="7" fill="#fde047" />
        </svg>
      );

    case 'gesture-memory':
      return (
        <svg viewBox="0 0 400 220" className={`h-full w-full ${className}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="gm-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="55%" stopColor="#31105f" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#gm-bg)" />
          {/* Face-down cards */}
          <rect x="66" y="34" width="76" height="96" rx="12" fill="#1e293b" stroke="#6366f1" strokeWidth="2.5" />
          <circle cx="104" cy="82" r="14" fill="none" stroke="#818cf8" strokeWidth="2" opacity="0.6" />
          <rect x="258" y="34" width="76" height="96" rx="12" fill="#1e293b" stroke="#6366f1" strokeWidth="2.5" />
          <circle cx="296" cy="82" r="14" fill="none" stroke="#818cf8" strokeWidth="2" opacity="0.6" />
          {/* Matched glowing pair */}
          <g transform="translate(158 26)">
            <rect width="84" height="106" rx="14" fill="#312e81" stroke="#34d399" strokeWidth="3" />
            <polygon points="42,26 52,48 74,50 56,64 62,86 42,74 22,86 28,64 10,50 32,48" fill="#fde047" />
          </g>
          {/* Lower peek row */}
          <rect x="114" y="148" width="76" height="58" rx="10" fill="#1e293b" stroke="#a855f7" strokeWidth="2.5" />
          <rect x="210" y="148" width="76" height="58" rx="10" fill="#4c1d95" stroke="#e879f9" strokeWidth="2.5" />
          {/* Cursor ring pinching */}
          <circle cx="200" cy="78" r="22" fill="none" stroke="#34d399" strokeWidth="2.5" strokeDasharray="5 4" />
        </svg>
      );
  }
}
