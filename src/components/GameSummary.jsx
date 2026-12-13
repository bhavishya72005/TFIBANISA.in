import React from 'react';
import { Link } from 'react-router-dom';
import GuestBanner from './GuestBanner.jsx';

export default function GameSummary({
  title,
  score,
  stats = [],
  details = [],
  saveStatus, // 'idle' | 'saving' | 'saved' | 'error' | 'guest'
  saveError,
  onRetrySave,
  onPlayAgain,
  settingsPath,
}) {
  return (
    <section className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-8 shadow-poster-lg text-center space-y-5">
        <span className="inline-block px-3 py-1 rounded-full bg-maroon text-cream text-xs font-bold uppercase tracking-widest">
          Show Over • Mass Performance!
        </span>

        <h1 className="font-display text-4xl sm:text-5xl text-maroon">{title}</h1>

        <div className="py-4 px-6 rounded-2xl bg-cream border-[3px] border-maroon inline-block">
          <p className="text-xs font-bold uppercase tracking-widest text-maroon/70">
            Total Score
          </p>
          <p className="font-display text-6xl text-poster-red leading-none mt-1">
            {score}
          </p>
        </div>

        {/* Save status (runs in background after showing result) */}
        <div className="text-sm font-medium min-h-[24px]">
          {saveStatus === 'saving' && (
            <span className="text-maroon/75">Saving your points to leaderboard...</span>
          )}
          {saveStatus === 'saved' && (
            <span className="text-success-green font-bold">
              Adirindi! Points saved to your profile!
            </span>
          )}
          {saveStatus === 'error' && (
            <div className="flex flex-col items-center gap-2 text-error-red">
              <span>{saveError || 'Could not save score right now.'}</span>
              {onRetrySave && (
                <button
                  type="button"
                  onClick={onRetrySave}
                  className="min-h-[44px] px-4 py-1.5 rounded-xl border-2 border-maroon bg-cream text-maroon font-bold text-xs"
                >
                  Retry Save
                </button>
              )}
            </div>
          )}
        </div>

        {stats.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            {stats.map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-xl bg-cream/70 border-2 border-maroon text-center"
              >
                <p className="text-xs font-semibold text-maroon/70 uppercase">{item.label}</p>
                <p className="font-display text-3xl text-maroon mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button type="button" onClick={onPlayAgain} className="btn-poster-red flex-1">
            Play Again
          </button>
          <Link to={settingsPath} className="btn-poster-cream flex-1">
            Change Settings
          </Link>
          <Link to="/leaderboard" className="btn-poster-maroon flex-1">
            Leaderboard
          </Link>
        </div>
      </div>

      <GuestBanner />

      {details.length > 0 && (
        <div className="bg-off-white border-4 border-maroon rounded-2xl p-5 shadow-poster space-y-3">
          <h2 className="font-display text-2xl text-maroon">Round Breakdown</h2>
          <ul className="divide-y-2 divide-maroon/15">
            {details.map((row, idx) => (
              <li key={idx} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-maroon">{row.label}</p>
                  {row.sublabel && <p className="text-xs text-maroon/70">{row.sublabel}</p>}
                </div>
                <span
                  className={`font-display text-xl px-2.5 py-0.5 rounded-lg border-2 border-maroon ${
                    row.points > 0 ? 'bg-success-green text-off-white' : 'bg-cream text-maroon/70'
                  }`}
                >
                  +{row.points}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
