import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatRoomCode } from '../lib/rooms.js';

const PODIUM_MEDALS = ['🥇', '🥈', '🥉'];

export default function RoomResults({ room }) {
  const navigate = useNavigate();
  const ranked = room.rankedResults;
  const topThree = ranked.slice(0, 3);

  const handleLeave = () => {
    room.leaveRoom();
    navigate('/rooms');
  };

  return (
    <section className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-maroon text-cream border-4 border-poster-red rounded-3xl p-6 sm:p-8 shadow-poster-lg text-center space-y-2">
        <span className="inline-block px-3 py-1 rounded-full bg-poster-red text-off-white text-xs font-bold uppercase tracking-widest">
          Room {formatRoomCode(room.code)} • Final Standings
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-off-white">
          Box Office Podium!
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-cream/85">
          Friendly match, points not counted on the main leaderboard
        </p>
      </div>

      {/* Top 3 Gold/Cream Podium */}
      {topThree.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3 items-end">
          {/* Render in 2nd, 1st, 3rd visual order on desktop if 3 players, else sequential */}
          {[
            topThree[1] ? { entry: topThree[1], rankIdx: 1, heightClass: 'sm:min-h-[175px]' } : null,
            topThree[0] ? { entry: topThree[0], rankIdx: 0, heightClass: 'sm:min-h-[210px]' } : null,
            topThree[2] ? { entry: topThree[2], rankIdx: 2, heightClass: 'sm:min-h-[155px]' } : null,
          ]
            .filter(Boolean)
            .map(({ entry, rankIdx, heightClass }) => {
              const isMe = entry.playerId === room.playerId;
              const isFirst = rankIdx === 0;
              return (
                <div
                  key={entry.playerId}
                  className={`rounded-3xl border-4 border-maroon p-5 text-center flex flex-col justify-between shadow-poster ${heightClass} ${
                    isFirst
                      ? 'bg-[#F6C85F] text-maroon order-first sm:order-none'
                      : 'bg-off-white text-maroon'
                  } ${isMe ? 'ring-4 ring-poster-red' : ''}`}
                >
                  <div className="space-y-1">
                    <div className="text-4xl" aria-label={`Rank ${rankIdx + 1}`}>
                      {PODIUM_MEDALS[rankIdx]}
                    </div>
                    <p className="font-bold text-lg truncate">
                      {entry.name}
                      {isMe && ' (You)'}
                    </p>
                    {entry.left && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-maroon/15 text-xs font-bold">
                        left
                      </span>
                    )}
                  </div>
                  <div className="pt-3">
                    <p className="font-display text-4xl text-poster-red leading-none">
                      {entry.score} pts
                    </p>
                    <p className="text-xs font-semibold text-maroon/75 mt-1">
                      {entry.correctCount} correct
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Full Ranked List */}
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-6 shadow-poster space-y-4">
        <h2 className="font-display text-3xl text-maroon">All Players</h2>
        <ol className="divide-y-2 divide-maroon/15">
          {ranked.map((entry, idx) => {
            const rank = idx + 1;
            const isMe = entry.playerId === room.playerId;
            return (
              <li
                key={entry.playerId}
                className={`py-3 px-3 rounded-xl flex flex-wrap items-center justify-between gap-3 ${
                  isMe ? 'bg-cream border-2 border-poster-red' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl border-2 border-maroon font-display text-xl flex items-center justify-center shrink-0 ${
                      rank <= 3 ? 'bg-poster-red text-off-white' : 'bg-cream text-maroon'
                    }`}
                  >
                    #{rank}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-maroon truncate">
                      {entry.name}
                      {isMe && (
                        <span className="ml-1.5 text-xs font-bold text-poster-red">(You)</span>
                      )}
                      {entry.left && (
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-maroon/15 text-maroon text-xs font-semibold">
                          left
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-maroon/70">{entry.correctCount} correct answers</p>
                  </div>
                </div>

                <span className="font-display text-2xl sm:text-3xl text-poster-red">
                  {entry.score} pts
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        {room.isHost ? (
          <button
            type="button"
            onClick={room.playAgain}
            className="btn-poster-red flex-1 text-2xl py-3"
          >
            Play Again
          </button>
        ) : (
          <div className="flex-1 min-h-[48px] px-4 py-3 rounded-xl border-[3px] border-maroon bg-off-white text-center text-sm font-bold text-maroon flex items-center justify-center">
            Waiting for host to click Play Again...
          </div>
        )}
        <button
          type="button"
          onClick={handleLeave}
          className="btn-poster-cream flex-1 sm:flex-none px-8"
        >
          Leave Room
        </button>
      </div>
    </section>
  );
}
