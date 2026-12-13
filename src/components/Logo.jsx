import React from 'react';

/**
 * Inline SVG recreation of the TFIBANISA.in retro cinema camera logo
 * and "TFI BANISALA ADDA" marquee banner. No external image files used.
 */
export default function Logo({ compact = false, showTagline = true, className = '' }) {
  if (compact) {
    return (
      <div className={`inline-flex items-center gap-2.5 ${className}`}>
        <svg
          viewBox="0 0 120 100"
          className="w-10 h-9 shrink-0"
          aria-hidden="true"
        >
          {/* Left smaller reel */}
          <circle cx="38" cy="28" r="19" fill="#4A0D0D" />
          <circle cx="38" cy="28" r="6.5" fill="#F3DDB5" />
          {/* Right larger reel */}
          <circle cx="76" cy="24" r="23" fill="#4A0D0D" />
          <circle cx="76" cy="24" r="8" fill="#F3DDB5" />
          {/* Camera body */}
          <rect x="14" y="42" width="76" height="46" rx="11" fill="#4A0D0D" stroke="#F3DDB5" strokeWidth="2.5" />
          {/* Flared lens */}
          <polygon points="91,52 114,44 114,86 91,78" fill="#4A0D0D" />
          {/* Play triangle detail */}
          <polygon points="46,56 46,74 62,65" fill="#F3DDB5" />
        </svg>
        <div className="flex flex-col leading-none">
          <span className="font-display text-2xl sm:text-3xl tracking-wider text-cream">
            TFIBANISA<span className="text-poster-red">.in</span>
          </span>
          {showTagline && (
            <span className="text-[10px] font-bold tracking-[0.18em] text-off-white/90 uppercase">
              TFI BANISALA ADDA
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <svg
        viewBox="0 0 320 230"
        className="w-56 sm:w-64 md:w-72 h-auto drop-shadow-[0_6px_0_rgba(74,13,13,0.35)]"
        role="img"
        aria-label="TFIBANISA.in retro movie camera logo"
      >
        {/* Left film reel */}
        <circle cx="100" cy="64" r="46" fill="#4A0D0D" />
        <circle cx="100" cy="64" r="14" fill="#F3DDB5" />
        {/* Right larger film reel */}
        <circle cx="192" cy="56" r="56" fill="#4A0D0D" />
        <circle cx="192" cy="56" r="18" fill="#F3DDB5" />

        {/* Subtle cream cutout separation above camera body */}
        <path
          d="M 42 104 L 136 104 Q 165 138 228 112 L 246 104"
          fill="none"
          stroke="#F3DDB5"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Camera main body */}
        <rect x="40" y="106" width="206" height="114" rx="26" fill="#4A0D0D" />

        {/* Lens hood on the right */}
        <path
          d="M 250 132 L 304 114 Q 312 112 312 122 L 312 204 Q 312 214 304 212 L 250 194 Z"
          fill="#4A0D0D"
        />

        {/* Brand name inside camera body */}
        <text
          x="143"
          y="194"
          textAnchor="middle"
          fill="#F3DDB5"
          fontFamily="'Bebas Neue', 'Anton', Impact, sans-serif"
          fontSize="44"
          letterSpacing="2"
        >
          TFIBANISA.in
        </text>
      </svg>

      {showTagline && (
        <div className="relative -mt-2 bg-poster-red border-[3px] border-maroon rounded-lg px-5 py-1.5 shadow-poster">
          {/* Decorative marquee bulb dots along top & bottom */}
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-off-white inline-block" aria-hidden="true" />
            <span className="font-display text-xl sm:text-2xl md:text-3xl tracking-[0.12em] text-off-white tagline-outline">
              TFI BANISALA ADDA
            </span>
            <span className="w-2 h-2 rounded-full bg-off-white inline-block" aria-hidden="true" />
          </div>
        </div>
      )}
    </div>
  );
}
