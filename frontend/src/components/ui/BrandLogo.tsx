interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-500 shadow-lg shadow-purple-500/30">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle cx="16" cy="7.5" r="2.7" fill="#FFFFFF" />
          <path
            d="M8.5 13.5C11.5 15.2 20.5 15.2 23.5 13.5M16 11.5V20M16 20L11 26.5M16 20L21 26.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-display text-lg font-bold tracking-tight text-white">
            MovePlay <span className="text-gradient-accent">AI</span>
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
            Motion Gaming
          </span>
        </div>
      )}
    </div>
  );
}
