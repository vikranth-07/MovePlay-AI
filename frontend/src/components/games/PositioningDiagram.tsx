/**
 * Instructional vector diagram illustrating optimal camera framing & standing distance.
 */
export function PositioningDiagram() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#080e20] p-4">
      <svg
        viewBox="0 0 640 240"
        className="h-auto w-full"
        aria-label="Diagram showing recommended 6 to 8 feet distance from webcam with full body visible"
      >
        <defs>
          <linearGradient id="cone" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Camera field-of-view cone */}
        <polygon points="88,118 470,22 470,214" fill="url(#cone)" />
        <line x1="88" y1="118" x2="470" y2="22" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.6" />
        <line x1="88" y1="118" x2="470" y2="214" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.6" />

        {/* Floor line */}
        <line x1="28" y1="208" x2="612" y2="208" stroke="#334155" strokeWidth="2" />

        {/* Laptop/Webcam stand */}
        <rect x="44" y="128" width="52" height="6" rx="2" fill="#64748b" />
        <rect x="52" y="96" width="38" height="32" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="88" cy="112" r="5" fill="#22d3ee" />
        <rect x="64" y="134" width="12" height="74" rx="2" fill="#334155" />
        <rect x="46" y="204" width="48" height="5" rx="2" fill="#475569" />
        <text x="70" y="228" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="Inter, sans-serif">
          Webcam (Chest Height)
        </text>

        {/* Distance arrow */}
        <line x1="112" y1="186" x2="442" y2="186" stroke="#22d3ee" strokeWidth="2" />
        <polygon points="112,186 122,181 122,191" fill="#22d3ee" />
        <polygon points="442,186 432,181 432,191" fill="#22d3ee" />
        <rect x="218" y="172" width="118" height="24" rx="12" fill="#0d1428" stroke="#22d3ee" strokeWidth="1.2" />
        <text x="277" y="188" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
          6 – 8 ft (2 – 2.5 m)
        </text>

        {/* Player silhouette box */}
        <rect x="434" y="34" width="76" height="174" rx="10" fill="none" stroke="#c084fc" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.7" />
        <circle cx="472" cy="60" r="11" fill="#f1f5f9" />
        <line x1="472" y1="74" x2="472" y2="132" stroke="#f1f5f9" strokeWidth="6" strokeLinecap="round" />
        <path d="M446 92 L472 84 L498 92" stroke="#f1f5f9" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M454 202 L472 132 L490 202" stroke="#f1f5f9" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />

        <text x="472" y="228" textAnchor="middle" fill="#c4b5fd" fontSize="11" fontFamily="Inter, sans-serif">
          Full Body in Frame
        </text>

        {/* Side clearance icon */}
        <text x="562" y="106" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="Inter, sans-serif">
          Clear Space
        </text>
        <text x="562" y="122" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
          Arms Extended
        </text>
        <line x1="528" y1="136" x2="596" y2="136" stroke="#a855f7" strokeWidth="1.5" opacity="0.7" />
        <polygon points="528,136 536,132 536,140" fill="#a855f7" />
        <polygon points="596,136 588,132 588,140" fill="#a855f7" />
      </svg>
    </div>
  );
}
