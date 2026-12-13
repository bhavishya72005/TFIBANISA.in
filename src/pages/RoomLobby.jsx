import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ROOM_CAPACITIES,
  formatRoomCode,
  canStartRoom,
  getWaitingMessage,
} from '../lib/rooms.js';

const GAME_NAMES = {
  blanks: 'Blanks',
  letter_rush: 'Letter Rush',
  song_rush: 'Song Rush',
};

export default function RoomLobby({ room }) {
  const navigate = useNavigate();
  const [copiedType, setCopiedType] = useState(null);

  const formattedCode = formatRoomCode(room.code);
  const inviteUrl = `${window.location.origin}/room/${room.code}`;
  const isFull = canStartRoom(room.players.length, room.capacity);

  const handleCopy = async (type, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleLeave = () => {
    room.leaveRoom();
    navigate('/rooms');
  };

  const handleCloseRoom = async () => {
    await room.closeRoom();
    navigate('/rooms');
  };

  return (
    <section className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Room Code & Invite Header */}
      <div className="bg-maroon text-cream border-4 border-poster-red rounded-3xl p-5 sm:p-7 shadow-poster flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="text-center md:text-left space-y-1">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-cream/75">
            Room Code • Share With Friends
          </span>
          <h1 className="font-display text-4xl sm:text-5xl tracking-widest text-off-white">
            {formattedCode}
          </h1>
          <p className="text-xs text-cream/75">
            Friendly match, points not counted on the main leaderboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handleCopy('code', formattedCode)}
            className="btn-poster-cream text-base"
          >
            {copiedType === 'code' ? 'Code Copied!' : 'Copy Code'}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('link', inviteUrl)}
            className="btn-poster-red text-base border-cream"
          >
            {copiedType === 'link' ? 'Link Copied!' : 'Copy Invite Link'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-5 items-start">
        {/* PLAYER LIST (Left / Top) */}
        <div className="md:col-span-3 bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-6 shadow-poster space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-3xl text-maroon">Theatre Audience</h2>
            <span
              className={`px-3 py-1 rounded-full border-2 border-maroon font-display text-xl ${
                isFull ? 'bg-success-green text-off-white' : 'bg-cream text-maroon'
              }`}
            >
              {room.players.length}/{room.capacity} joined
            </span>
          </div>

          <ul className="divide-y-2 divide-maroon/15">
            {room.players.map((p) => {
              const isMe = p.playerId === room.playerId;
              const isPlayerHost = p.playerId === room.hostId;
              return (
                <li
                  key={p.playerId}
                  className={`py-3 px-2 rounded-xl flex items-center justify-between gap-3 ${
                    isMe ? 'bg-cream/70' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isPlayerHost && (
                      <span title="Room Host" aria-label="Host" className="text-lg">
                        👑
                      </span>
                    )}
                    <span className="font-bold text-maroon truncate">
                      {p.name}
                      {isMe && (
                        <span className="ml-1.5 text-xs font-semibold text-poster-red">(You)</span>
                      )}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold border border-maroon ${
                      p.ready
                        ? 'bg-success-green/20 text-maroon'
                        : 'bg-cream text-maroon/70'
                    }`}
                  >
                    {p.ready ? 'Ready' : 'Chilling'}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap gap-3 pt-2 border-t-2 border-maroon/15">
            <button
              type="button"
              onClick={room.toggleReady}
              className={`min-h-[44px] px-4 py-2 rounded-xl border-2 border-maroon font-bold text-sm transition-colors ${
                room.isReady
                  ? 'bg-cream text-maroon hover:bg-cream/70'
                  : 'bg-success-green text-off-white'
              }`}
            >
              {room.isReady ? 'Mark Not Ready' : 'Mark Ready!'}
            </button>
            <button
              type="button"
              onClick={handleLeave}
              className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-maroon/50 bg-off-white text-sm font-bold text-maroon hover:border-maroon"
            >
              Leave Room
            </button>
          </div>
        </div>

        {/* SETTINGS & HOST CONTROLS */}
        <div className="md:col-span-2 bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-6 shadow-poster space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl text-maroon">Match Rules</h2>
            {!room.isHost && (
              <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-cream border border-maroon">
                Host Controls
              </span>
            )}
          </div>

          {room.isHost ? (
            <div className="space-y-4">
              {/* Host Capacity Edit */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase text-maroon/75">Capacity</p>
                <div className="grid grid-cols-2 gap-2">
                  {ROOM_CAPACITIES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => room.updateRoomSettings({}, size)}
                      disabled={room.players.length > size}
                      className={`min-h-[44px] rounded-xl border-2 border-maroon font-display text-lg ${
                        room.capacity === size
                          ? 'bg-poster-red text-off-white'
                          : 'bg-cream text-maroon'
                      } disabled:opacity-45`}
                    >
                      {size} Players
                    </button>
                  ))}
                </div>
              </div>

              {/* Host Game Edit */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase text-maroon/75">Game</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'blanks', label: 'Blanks' },
                    { id: 'letter_rush', label: 'Letter' },
                    { id: 'song_rush', label: 'Song' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => room.updateRoomSettings({ gameType: g.id })}
                      className={`min-h-[44px] rounded-xl border-2 border-maroon font-display text-base ${
                        room.settings.gameType === g.id
                          ? 'bg-poster-red text-off-white'
                          : 'bg-cream text-maroon'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Game-specific duration / count */}
              {room.settings.gameType === 'letter_rush' && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase text-maroon/75">Timer</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[5, 10, 15].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => room.updateRoomSettings({ letterRushMinutes: m })}
                        className={`min-h-[44px] rounded-xl border-2 border-maroon font-bold text-xs ${
                          room.settings.letterRushMinutes === m
                            ? 'bg-maroon text-cream'
                            : 'bg-cream text-maroon'
                        }`}
                      >
                        {m} min
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {room.settings.gameType === 'blanks' && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase text-maroon/75">Movies</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[5, 10].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => room.updateRoomSettings({ blanksCount: c })}
                        className={`min-h-[44px] rounded-xl border-2 border-maroon font-bold text-xs ${
                          room.settings.blanksCount === c
                            ? 'bg-maroon text-cream'
                            : 'bg-cream text-maroon'
                        }`}
                      >
                        {c} Movies
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {room.settings.gameType === 'song_rush' && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase text-maroon/75">Movies</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[5, 8].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => room.updateRoomSettings({ songRushCount: c })}
                        className={`min-h-[44px] rounded-xl border-2 border-maroon font-bold text-xs ${
                          room.settings.songRushCount === c
                            ? 'bg-maroon text-cream'
                            : 'bg-cream text-maroon'
                        }`}
                      >
                        {c} Movies
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Devotional */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase text-maroon/75">
                  Devotional &amp; Mythological
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => room.updateRoomSettings({ includeDevotional: false })}
                    className={`min-h-[44px] rounded-xl border-2 border-maroon font-bold text-xs ${
                      !room.settings.includeDevotional
                        ? 'bg-poster-red text-off-white'
                        : 'bg-cream text-maroon'
                    }`}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    onClick={() => room.updateRoomSettings({ includeDevotional: true })}
                    className={`min-h-[44px] rounded-xl border-2 border-maroon font-bold text-xs ${
                      room.settings.includeDevotional
                        ? 'bg-poster-red text-off-white'
                        : 'bg-cream text-maroon'
                    }`}
                  >
                    Yes
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between p-2.5 rounded-xl bg-cream border border-maroon/30">
                <dt className="font-semibold text-maroon/75">Game</dt>
                <dd className="font-bold text-maroon">{GAME_NAMES[room.settings.gameType]}</dd>
              </div>
              <div className="flex justify-between p-2.5 rounded-xl bg-cream border border-maroon/30">
                <dt className="font-semibold text-maroon/75">Format</dt>
                <dd className="font-bold text-maroon">
                  {room.settings.gameType === 'letter_rush'
                    ? `${room.settings.letterRushMinutes} Minutes`
                    : room.settings.gameType === 'song_rush'
                      ? `${room.settings.songRushCount} Movies`
                      : `${room.settings.blanksCount} Movies`}
                </dd>
              </div>
              <div className="flex justify-between p-2.5 rounded-xl bg-cream border border-maroon/30">
                <dt className="font-semibold text-maroon/75">Devotional Mix</dt>
                <dd className="font-bold text-maroon">
                  {room.settings.includeDevotional ? 'Yes' : 'No'}
                </dd>
              </div>
            </dl>
          )}

          {/* Host Start / Waiting Message */}
          {room.isHost ? (
            <div className="space-y-2.5 pt-2 border-t-2 border-maroon/15">
              <button
                type="button"
                disabled={!isFull}
                onClick={room.startGame}
                className={`btn-poster-red w-full text-2xl py-3 ${
                  isFull ? 'animate-pulse' : ''
                }`}
              >
                Start Match!
              </button>
              <p className="text-center text-xs font-bold text-maroon/80">
                {getWaitingMessage(room.players.length, room.capacity)}
              </p>

              <button
                type="button"
                onClick={handleCloseRoom}
                className="w-full min-h-[44px] rounded-xl border-2 border-error-red/60 text-error-red font-bold text-xs hover:bg-error-red hover:text-off-white transition-colors"
              >
                Close Room
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-cream border-2 border-maroon/40 text-center space-y-1">
              <p className="font-bold text-sm text-maroon">
                {getWaitingMessage(room.players.length, room.capacity)}
              </p>
              <p className="text-xs text-maroon/70">
                Host will start the race once {room.capacity} players have joined!
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
