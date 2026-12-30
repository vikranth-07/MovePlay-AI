/**
 * Conceptual vector hero artwork showing pose landmarks & motion rings.
 * Pure decorative SVG illustration — does not represent live webcam output.
 */
export function HeroMotionArt() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      {/* Ambient glow behind card */}
      <div className="animate-pulse-soft pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-indigo-600/35 via-purple-500/25 to-cyan-400/20 blur-2xl" />

      <div className="glass-panel animate-float-slow relative overflow-hidden rounded-[2rem] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-400" />
            <span className="text-xs font-medium tracking-wide text-slate-300">
              Motion Tracking Preview
            </span>
          </div>
          <span className="rounded-full border border-purple-400/30 bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-200">
            Concept Art
          </span>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080d1e]">
          <svg
            viewBox="0 0 420 340"
            className="h-auto w-full"
            aria-label="Illustration of full-body motion tracking keypoints"
          >
            <defs>
              <linearGradient id="hero-grid-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#0f172a" stopOpacity="0.02" />
              </linearGradient>
              <radialGradient id="hero-aura" cx="50%" cy="46%" r="48%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.32" />
                <stop offset="55%" stopColor="#6366f1" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#080d1e" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="420" height="340" fill="#080d1e" />
            <rect width="420" height="340" fill="url(#hero-grid-grad)" />
            <circle cx="210" cy="160" r="145" fill="url(#hero-aura)" />

            {/* Calibration frame corners */}
            <path d="M26 56 V26 H56" stroke="#818cf8" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M364 26 H394 V56" stroke="#818cf8" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M26 284 V314 H56" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M364 314 H394 V284" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />

            {/* Floor ellipse */}
            <ellipse cx="210" cy="292" rx="108" ry="18" fill="none" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.45" />
            <ellipse cx="210" cy="292" rx="64" ry="10" fill="none" stroke="#22d3ee" strokeWidth="1.2" opacity="0.45" />

            {/* Orbiting rings */}
            <ellipse cx="210" cy="148" rx="116" ry="38" fill="none" stroke="#a855f7" strokeWidth="1.2" opacity="0.3" transform="rotate(-14 210 148)" />
            <ellipse cx="210" cy="148" rx="124" ry="32" fill="none" stroke="#22d3ee" strokeWidth="1" opacity="0.25" transform="rotate(18 210 148)" />

            {/* Skeleton bone connections */}
            <g stroke="#a78bfa" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.92">
              {/* Spine / torso */}
              <line x1="210" y1="88" x2="210" y2="110" />
              <line x1="172" y1="112" x2="248" y2="112" />
              <line x1="172" y1="112" x2="186" y2="188" />
              <line x1="248" y1="112" x2="234" y2="188" />
              <line x1="186" y1="188" x2="234" y2="188" />
              {/* Left arm raised */}
              <line x1="172" y1="112" x2="132" y2="100" />
              <line x1="132" y1="100" x2="106" y2="66" />
              {/* Right arm extended */}
              <line x1="248" y1="112" x2="292" y2="128" />
              <line x1="292" y1="128" x2="324" y2="106" />
              {/* Left leg */}
              <line x1="186" y1="188" x2="168" y2="238" />
              <line x1="168" y1="238" x2="152" y2="288" />
              {/* Right leg */}
              <line x1="234" y1="188" x2="256" y2="236" />
              <line x1="256" y1="236" x2="270" y2="288" />
            </g>

            {/* Head */}
            <circle cx="210" cy="70" r="19" fill="#1e1b4b" stroke="#c084fc" strokeWidth="3" />
            <circle cx="210" cy="70" r="4" fill="#22d3ee" />

            {/* Landmark joints */}
            {[
              [172, 112],
              [248, 112],
              [132, 100],
              [292, 128],
              [106, 66],
              [324, 106],
              [186, 188],
              [234, 188],
              [168, 238],
              [256, 236],
              [152, 288],
              [270, 288],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="9" fill="#22d3ee" opacity="0.18" />
                <circle cx={cx} cy={cy} r="4.5" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.5" />
              </g>
            ))}

            {/* Target orb near left hand */}
            <circle cx="96" cy="56" r="16" fill="none" stroke="#c084fc" strokeWidth="1.5" opacity="0.6" />
            <circle cx="96" cy="56" r="6" fill="#e879f9" opacity="0.9" />
          </svg>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {[
            { label: 'Controls', value: 'Hands-Free' },
            { label: 'Engine', value: 'Phaser 3*' },
            { label: 'Tracking', value: 'Pose AI*' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-center"
            >
              <p className="text-[10px] uppercase tracking-wider text-slate-400">
                {item.label}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-100">
                {item.value}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-center text-[10px] text-slate-500">
          *Illustrative concept. MediaPipe &amp; Phaser 3 integrate in upcoming phases.
        </p>
      </div>
    </div>
  );
}
