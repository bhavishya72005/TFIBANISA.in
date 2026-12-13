import React from 'react';

/**
 * Displays remaining lives (default 3) as retro cinema film reels.
 */
export default function LivesBar({ lives, maxLives = 3 }) {
  return (
    <div
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-off-white border-2 border-maroon"
      role="status"
      aria-label={`${lives} of ${maxLives} lives remaining`}
    >
      <span className="text-xs font-bold uppercase tracking-wider text-maroon/80 mr-1">
        Reels
      </span>
      {Array.from({ length: maxLives }).map((_, idx) => {
        const alive = idx < lives;
        return (
          <svg
            key={idx}
            viewBox="0 0 32 32"
            className={`w-6 h-6 transition-all duration-200 ${
              alive ? 'text-poster-red scale-100' : 'text-maroon/25 scale-90'
            }`}
            aria-hidden="true"
          >
            <circle cx="16" cy="16" r="13" fill="currentColor" stroke="#4A0D0D" strokeWidth="2" />
            <circle cx="16" cy="16" r="3.5" fill="#FFF8EC" />
            <circle cx="16" cy="8.5" r="2.2" fill="#FFF8EC" />
            <circle cx="16" cy="23.5" r="2.2" fill="#FFF8EC" />
            <circle cx="8.5" cy="16" r="2.2" fill="#FFF8EC" />
            <circle cx="23.5" cy="16" r="2.2" fill="#FFF8EC" />
          </svg>
        );
      })}
    </div>
  );
}
