import React from 'react';
import { Link } from 'react-router-dom';
import GuestBanner from '../components/GuestBanner.jsx';
import GameCard from '../components/GameCard.jsx';
import { GAME_CONFIG } from '../lib/scoring.js';

/**
 * Shared pre-game settings screen shown before every game starts.
 * Also acts as the /games hub when no specific gameType is passed.
 */
export default function GameSettings({
  gameType,
  includeDevotional,
  onToggleDevotional,
  letterRushMinutes,
  onChangeMinutes,
  onStartGame,
}) {
  if (!gameType) {
    return (
      <section className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-8">
        <div className="text-center space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-maroon text-cream text-xs font-bold uppercase tracking-widest">
            TFI Theatre Lobby
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-maroon">
            Pick Your Cinema Challenge
          </h1>
          <p className="text-sm text-maroon/80">
            Ready aa? Choose one of our three Telugu movie guessing games below.
          </p>
        </div>

        <GuestBanner />

        <div className="grid gap-6 md:grid-cols-3">
          <GameCard
            gameKey="blanks"
            title="Blanks"
            badge="10 Movies • 3 Reels"
            description="Guess missing letters A–Z or type the full title. 2 hints available per movie."
            to="/play/blanks"
          />
          <GameCard
            gameKey="letter_rush"
            title="Letter Rush"
            badge="5 / 10 / 15 Min"
            description="Crack the Movie, Hero & Heroine from just their first letters before time runs out."
            to="/play/letter_rush"
          />
          <GameCard
            gameKey="song_rush"
            title="Song Rush"
            badge="30 Sec / Movie"
            description="Name 2 different hit songs from each movie within 30 seconds."
            to="/play/song_rush"
          />
        </div>
      </section>
    );
  }

  const config = GAME_CONFIG[gameType];

  if (!config) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-4xl text-maroon">Game Not Found</h1>
        <Link to="/games" className="btn-poster-red">
          Back to Games
        </Link>
      </div>
    );
  }

  return (
    <section className="max-w-xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <GuestBanner />

      <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 sm:p-8 shadow-poster-lg space-y-6">
        <div className="space-y-1.5">
          <span className="inline-block px-3 py-0.5 rounded-full bg-poster-red text-off-white text-xs font-bold uppercase tracking-widest">
            Pre-Show Settings
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-maroon">{config.name}</h1>
          <p className="text-sm text-maroon/80">{config.subtitle}</p>
        </div>

        {/* Devotional & Mythological Toggle */}
        <div className="space-y-2.5 pt-2 border-t-2 border-maroon/15">
          <p className="font-bold text-maroon">
            Include devotional &amp; mythological films?
          </p>
          <p className="text-xs text-maroon/75">
            Default is No. Turn Yes to mix classics like Sri Rama Rajyam and Annamayya.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onToggleDevotional(false)}
              aria-pressed={!includeDevotional}
              className={`min-h-[48px] rounded-xl border-[3px] border-maroon font-bold transition-colors ${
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
              aria-pressed={includeDevotional}
              className={`min-h-[48px] rounded-xl border-[3px] border-maroon font-bold transition-colors ${
                includeDevotional
                  ? 'bg-poster-red text-off-white shadow-poster-sm'
                  : 'bg-cream text-maroon hover:bg-cream/70'
              }`}
            >
              Yes, Include
            </button>
          </div>
        </div>

        {/* Letter Rush Duration Selector */}
        {gameType === 'letter_rush' && (
          <div className="space-y-2.5 pt-2 border-t-2 border-maroon/15">
            <p className="font-bold text-maroon">Choose Time Limit</p>
            <div className="grid grid-cols-3 gap-3">
              {GAME_CONFIG.letter_rush.durationsMinutes.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeMinutes(mins)}
                  aria-pressed={letterRushMinutes === mins}
                  className={`min-h-[48px] rounded-xl border-[3px] border-maroon font-display text-2xl tracking-wider transition-colors ${
                    letterRushMinutes === mins
                      ? 'bg-poster-red text-off-white shadow-poster-sm'
                      : 'bg-cream text-maroon hover:bg-cream/70'
                  }`}
                >
                  {mins} Min
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Rules Box */}
        <div className="p-4 rounded-2xl bg-cream/80 border-2 border-maroon/40 text-xs sm:text-sm text-maroon space-y-1.5">
          {gameType === 'blanks' && (
            <>
              <p><strong>How to play:</strong> 10 movies per round, 3 film-reel lives per movie.</p>
              <p><strong>Scoring:</strong> 100 base − 15 per wrong guess − 20 per hint + up to 30 speed bonus.</p>
            </>
          )}
          {gameType === 'letter_rush' && (
            <>
              <p><strong>How to play:</strong> Guess Movie, Hero &amp; Heroine in any order from their first letters.</p>
              <p><strong>Bonus:</strong> 10 pts per slot, +10 for all 3, plus consecutive card streak bonus!</p>
            </>
          )}
          {gameType === 'song_rush' && (
            <>
              <p><strong>How to play:</strong> 8 movies, 30 seconds per movie. Type 2 different songs!</p>
              <p><strong>Scoring:</strong> 50 pts per song + up to 25 speed bonus + 20 bonus for getting both.</p>
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={onStartGame}
            className="btn-poster-red flex-1 text-2xl py-3"
          >
            Start Game!
          </button>
          <Link to="/games" className="btn-poster-cream">
            Back
          </Link>
        </div>
      </div>
    </section>
  );
}
