import React from 'react';

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function Timer({ secondsLeft, totalSeconds, label = 'Time Left' }) {
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100)) : 0;
  const isUrgent = secondsLeft <= 10;

  return (
    <div className="w-full" aria-live="off">
      <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-1.5">
        <span className="uppercase tracking-wider text-maroon/80">{label}</span>
        <span
          className={`font-display text-xl sm:text-2xl tracking-wider px-2.5 py-0.5 rounded-lg border-2 border-maroon ${
            isUrgent ? 'bg-error-red text-off-white animate-pulse' : 'bg-off-white text-maroon'
          }`}
        >
          {formatTime(secondsLeft)}
        </span>
      </div>
      <div className="w-full h-3.5 bg-off-white border-2 border-maroon rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            isUrgent ? 'bg-error-red' : 'bg-poster-red'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
