import React, { useEffect } from 'react';
import { GAME_CONFIG } from '../lib/scoring.js';

export default function SettingsModal({
  isOpen,
  onClose,
  includeDevotional,
  onToggleDevotional,
  showDuration = false,
  letterRushMinutes = 5,
  onChangeMinutes,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-maroon/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-off-white border-4 border-maroon rounded-2xl p-6 shadow-poster-lg space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-modal-title" className="font-display text-3xl text-maroon">
            Theatre Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border-2 border-maroon bg-cream font-bold hover:bg-poster-red hover:text-off-white"
          >
            ✕
          </button>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-maroon">
            Include devotional &amp; mythological films?
          </p>
          <p className="text-xs text-maroon/75">
            Turn Yes to mix classics like Sri Rama Rajyam &amp; Annamayya into your game pool.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onToggleDevotional(false)}
              className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-bold transition-colors ${
                !includeDevotional
                  ? 'bg-poster-red text-off-white shadow-poster-sm'
                  : 'bg-cream text-maroon hover:bg-cream/70'
              }`}
            >
              No (Default)
            </button>
            <button
              type="button"
              onClick={() => onToggleDevotional(true)}
              className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-bold transition-colors ${
                includeDevotional
                  ? 'bg-poster-red text-off-white shadow-poster-sm'
                  : 'bg-cream text-maroon hover:bg-cream/70'
              }`}
            >
              Yes, Include
            </button>
          </div>
        </div>

        {showDuration && (
          <div className="space-y-2">
            <p className="font-semibold text-maroon">Letter Rush Timer</p>
            <div className="grid grid-cols-3 gap-2">
              {GAME_CONFIG.letter_rush.durationsMinutes.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeMinutes?.(mins)}
                  className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-bold ${
                    letterRushMinutes === mins
                      ? 'bg-poster-red text-off-white shadow-poster-sm'
                      : 'bg-cream text-maroon'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>
        )}

        <button type="button" onClick={onClose} className="btn-poster-red w-full">
          Done
        </button>
      </div>
    </div>
  );
}
