import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import {
  ROOM_CAPACITIES,
  DEFAULT_ROOM_SETTINGS,
  generateRoomCode,
  normalizeRoomCode,
  isValidRoomCode,
} from '../lib/rooms.js';
import {
  savePendingRoomCreate,
  getStoredGuestName,
  setStoredGuestName,
} from '../hooks/useRoom.js';
import { isSupabaseConfigured } from '../lib/supabase.js';

export default function RoomCreate() {
  const navigate = useNavigate();
  const { isAuthenticated, profile } = useAuth();

  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');

  const [capacity, setCapacity] = useState(7);
  const [gameType, setGameType] = useState(DEFAULT_ROOM_SETTINGS.gameType);
  const [letterRushMinutes, setLetterRushMinutes] = useState(DEFAULT_ROOM_SETTINGS.letterRushMinutes);
  const [blanksCount, setBlanksCount] = useState(DEFAULT_ROOM_SETTINGS.blanksCount);
  const [songRushCount, setSongRushCount] = useState(DEFAULT_ROOM_SETTINGS.songRushCount);
  const [includeDevotional, setIncludeDevotional] = useState(false);
  const [guestName, setGuestName] = useState(() => getStoredGuestName());
  const [createError, setCreateError] = useState('');

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const clean = normalizeRoomCode(joinInput);
    if (!isValidRoomCode(clean)) {
      setJoinError('Enter a valid 6-character room code (no 0, O, 1, or I).');
      return;
    }
    setJoinError('');
    navigate(`/room/${clean}`);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setCreateError('Supabase environment variables are not configured yet.');
      return;
    }
    if (!isAuthenticated && !guestName.trim()) {
      setCreateError('Enter your display name so friends know who you are!');
      return;
    }

    if (!isAuthenticated) {
      setStoredGuestName(guestName.trim().slice(0, 20));
    }

    const code = generateRoomCode();
    const settings = {
      gameType,
      includeDevotional,
      letterRushMinutes,
      blanksCount,
      songRushCount,
    };

    savePendingRoomCreate(code, { capacity, settings });
    navigate(`/room/${code}`);
  };

  return (
    <section className="max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-8">
      <div className="text-center space-y-2">
        <span className="inline-block px-3 py-1 rounded-full bg-maroon text-cream text-xs font-bold uppercase tracking-widest">
          Multiplayer Adda • Friendly Match
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-maroon">
          Play With Friends
        </h1>
        <p className="text-sm text-maroon/80 max-w-xl mx-auto">
          Create a 7-player or 15-player room, share the invite link, and race through the exact same Telugu movie questions at the same time!
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-5 items-start">
        {/* JOIN BY CODE */}
        <div className="md:col-span-2 bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-6 shadow-poster space-y-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-poster-red">
              Got a Code?
            </span>
            <h2 className="font-display text-3xl text-maroon">Join a Room</h2>
          </div>

          <form onSubmit={handleJoinSubmit} className="space-y-3">
            <label htmlFor="join-room-code" className="block text-xs font-bold uppercase text-maroon/80">
              Room Code (e.g. TFI-7K2Q9M)
            </label>
            <input
              id="join-room-code"
              type="text"
              value={joinInput}
              onChange={(e) => {
                setJoinInput(e.target.value.toUpperCase());
                setJoinError('');
              }}
              placeholder="Enter 6-char code"
              maxLength={12}
              className="w-full min-h-[44px] px-4 rounded-xl border-[3px] border-maroon bg-cream font-display text-2xl tracking-widest text-maroon uppercase placeholder:text-maroon/40 focus:bg-off-white"
            />
            {joinError && <p className="text-xs font-semibold text-error-red">{joinError}</p>}
            <button type="submit" className="btn-poster-maroon w-full">
              Join Room
            </button>
          </form>

          <p className="text-xs text-maroon/70 leading-relaxed pt-2 border-t-2 border-maroon/15">
            Rooms are friendly matches — points won in rooms are not added to the main All-Time or Weekly leaderboard.
          </p>
        </div>

        {/* CREATE A ROOM */}
        <form
          onSubmit={handleCreateSubmit}
          className="md:col-span-3 bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-6 shadow-poster-lg space-y-5"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-poster-red">
              Host a Show
            </span>
            <h2 className="font-display text-3xl text-maroon">Create New Room</h2>
          </div>

          {/* Host Name */}
          {isAuthenticated ? (
            <div className="p-3 rounded-xl bg-cream border-2 border-maroon text-sm">
              Hosting as <strong className="text-poster-red">{profile?.username || 'Banisa'}</strong>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="host-guest-name" className="block text-sm font-bold text-maroon">
                Your Display Name
              </label>
              <input
                id="host-guest-name"
                type="text"
                value={guestName}
                onChange={(e) => {
                  setGuestName(e.target.value);
                  setCreateError('');
                }}
                maxLength={20}
                placeholder="e.g. Rebel_Macha"
                className="w-full min-h-[44px] px-4 rounded-xl border-[3px] border-maroon bg-cream text-maroon font-medium focus:bg-off-white"
              />
            </div>
          )}

          {/* Capacity (strictly 7 or 15) */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-maroon">Room Capacity (exact)</p>
            <div className="grid grid-cols-2 gap-3">
              {ROOM_CAPACITIES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setCapacity(size)}
                  aria-pressed={capacity === size}
                  className={`min-h-[48px] rounded-xl border-[3px] border-maroon font-display text-2xl tracking-wider transition-colors ${
                    capacity === size
                      ? 'bg-poster-red text-off-white shadow-poster-sm'
                      : 'bg-cream text-maroon hover:bg-cream/70'
                  }`}
                >
                  {size} Players
                </button>
              ))}
            </div>
            <p className="text-xs text-maroon/70">
              Start unlocks only when all {capacity} seats are filled.
            </p>
          </div>

          {/* Game Selection */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-maroon">Choose Game</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'blanks', label: 'Blanks' },
                { id: 'letter_rush', label: 'Letter Rush' },
                { id: 'song_rush', label: 'Song Rush' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGameType(g.id)}
                  aria-pressed={gameType === g.id}
                  className={`min-h-[44px] px-2 rounded-xl border-[3px] border-maroon font-display text-lg sm:text-xl tracking-wider transition-colors ${
                    gameType === g.id
                      ? 'bg-poster-red text-off-white shadow-poster-sm'
                      : 'bg-cream text-maroon hover:bg-cream/70'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Game-specific Time / Questions */}
          {gameType === 'letter_rush' && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-maroon">Time Limit</p>
              <div className="grid grid-cols-3 gap-2">
                {[5, 10, 15].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setLetterRushMinutes(mins)}
                    aria-pressed={letterRushMinutes === mins}
                    className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-display text-xl ${
                      letterRushMinutes === mins
                        ? 'bg-maroon text-cream'
                        : 'bg-cream text-maroon'
                    }`}
                  >
                    {mins} Min
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameType === 'blanks' && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-maroon">Number of Movies</p>
              <div className="grid grid-cols-2 gap-2">
                {[5, 10].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setBlanksCount(cnt)}
                    aria-pressed={blanksCount === cnt}
                    className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-display text-xl ${
                      blanksCount === cnt
                        ? 'bg-maroon text-cream'
                        : 'bg-cream text-maroon'
                    }`}
                  >
                    {cnt} Movies
                  </button>
                ))}
              </div>
            </div>
          )}

          {gameType === 'song_rush' && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-maroon">Number of Movies</p>
              <div className="grid grid-cols-2 gap-2">
                {[5, 8].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setSongRushCount(cnt)}
                    aria-pressed={songRushCount === cnt}
                    className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-display text-xl ${
                      songRushCount === cnt
                        ? 'bg-maroon text-cream'
                        : 'bg-cream text-maroon'
                    }`}
                  >
                    {cnt} Movies
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Devotional Filter */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-maroon">
              Include devotional &amp; mythological films?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIncludeDevotional(false)}
                aria-pressed={!includeDevotional}
                className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-bold text-sm ${
                  !includeDevotional ? 'bg-poster-red text-off-white' : 'bg-cream text-maroon'
                }`}
              >
                No (Default)
              </button>
              <button
                type="button"
                onClick={() => setIncludeDevotional(true)}
                aria-pressed={includeDevotional}
                className={`min-h-[44px] rounded-xl border-[3px] border-maroon font-bold text-sm ${
                  includeDevotional ? 'bg-poster-red text-off-white' : 'bg-cream text-maroon'
                }`}
              >
                Yes, Include
              </button>
            </div>
          </div>

          {createError && (
            <p role="alert" className="text-sm font-semibold text-error-red">
              {createError}
            </p>
          )}

          <button type="submit" className="btn-poster-red w-full text-2xl py-3">
            Create Room
          </button>
        </form>
      </div>
    </section>
  );
}
