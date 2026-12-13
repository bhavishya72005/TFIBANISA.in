import React from 'react';

export default function HintBox({
  hint1,
  hint2,
  revealedCount,
  onRevealHint,
  disabled = false,
}) {
  return (
    <div className="bg-off-white border-[3px] border-maroon rounded-2xl p-4 shadow-poster-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl tracking-wider text-maroon">
          Director&apos;s Clues (-20 pts each)
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={disabled || revealedCount >= 1 || !hint1}
            onClick={() => onRevealHint(1)}
            className="min-h-[44px] px-3.5 py-1.5 rounded-xl border-2 border-maroon bg-cream font-bold text-sm text-maroon hover:bg-poster-red hover:text-off-white transition-colors disabled:opacity-45 disabled:pointer-events-none"
          >
            {revealedCount >= 1 ? 'Hint 1 Shown' : 'Reveal Hint 1'}
          </button>
          <button
            type="button"
            disabled={disabled || revealedCount >= 2 || revealedCount < 1 || !hint2}
            onClick={() => onRevealHint(2)}
            className="min-h-[44px] px-3.5 py-1.5 rounded-xl border-2 border-maroon bg-cream font-bold text-sm text-maroon hover:bg-poster-red hover:text-off-white transition-colors disabled:opacity-45 disabled:pointer-events-none"
          >
            {revealedCount >= 2 ? 'Hint 2 Shown' : 'Reveal Hint 2'}
          </button>
        </div>
      </div>

      {revealedCount === 0 && (
        <p className="text-sm text-maroon/70">
          Stuck? Tap Hint 1 for a clue. Guessing without hints earns max mass points!
        </p>
      )}

      {revealedCount >= 1 && hint1 && (
        <div className="p-3 rounded-xl bg-cream/70 border-2 border-maroon/30 text-sm">
          <span className="font-bold text-poster-red uppercase mr-1.5">Hint 1:</span>
          <span>{hint1}</span>
        </div>
      )}

      {revealedCount >= 2 && hint2 && (
        <div className="p-3 rounded-xl bg-cream/70 border-2 border-maroon/30 text-sm">
          <span className="font-bold text-poster-red uppercase mr-1.5">Hint 2:</span>
          <span>{hint2}</span>
        </div>
      )}
    </div>
  );
}
