import React, { useEffect, useState, useMemo } from 'react';
import FillBlanks from '../games/FillBlanks.jsx';
import LetterRush from '../games/LetterRush.jsx';
import SongRush from '../games/SongRush.jsx';
import { loadGameData } from '../lib/gameData.js';
import { getFriendlyErrorMessage } from '../lib/supabase.js';
import {
  prepareRoomMovies,
  getRoomRoundTimeoutSeconds,
  formatRoomCode,
  sortRoomResults,
} from '../lib/rooms.js';

export default function RoomGame({ room }) {
  const [dataset, setDataset] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [countdownLabel, setCountdownLabel] = useState('3');

  useEffect(() => {
    let active = true;
    loadGameData({ forceRefresh: false })
      .then((data) => {
        if (!active) return;
        setDataset(data);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(getFriendlyErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  // Synchronized 3, 2, 1, Go! countdown based on host's startAtMs
  useEffect(() => {
    if (room.phase !== 'countdown' || !room.startAtMs) return undefined;

    const tick = () => {
      const remainingMs = room.startAtMs - Date.now();
      if (remainingMs <= 0) {
        setCountdownLabel('GO!');
        room.setPhase('playing');
        return;
      }
      if (remainingMs <= 800) {
        setCountdownLabel('GO!');
      } else {
        setCountdownLabel(String(Math.ceil((remainingMs - 800) / 1000)));
      }
    };

    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [room.phase, room.startAtMs, room.setPhase]);

  // Build identical question list using deterministic sort + mulberry32 seeded shuffle
  const orderedMovies = useMemo(() => {
    if (!dataset?.movies || !room.seed) return [];
    return prepareRoomMovies(dataset.movies, room.settings, room.seed);
  }, [dataset, room.settings, room.seed]);

  // Global round safety timeout: triggers 5-second grace wait if any player stalls
  useEffect(() => {
    if (room.phase !== 'playing' || !room.startAtMs || orderedMovies.length === 0) {
      return undefined;
    }
    const maxSeconds = getRoomRoundTimeoutSeconds(room.settings, orderedMovies.length);
    const endAtMs = room.startAtMs + maxSeconds * 1000;
    const msLeft = endAtMs - Date.now();

    if (msLeft <= 0) {
      room.startGraceWaitForResults();
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      room.startGraceWaitForResults();
    }, msLeft);

    return () => window.clearTimeout(timerId);
  }, [room.phase, room.startAtMs, room.settings, orderedMovies.length, room.startGraceWaitForResults]);

  const totalRosterCount = room.rosterSnapshot.length || room.players.length;

  const liveLeaderboardPreview = useMemo(() => {
    const base = room.rosterSnapshot.length > 0 ? room.rosterSnapshot : room.players;
    const combined = base.map((p) => {
      const fin = room.finalResults[p.playerId];
      const live = room.liveScores[p.playerId];
      return {
        playerId: p.playerId,
        name: p.name,
        score: fin?.score ?? live?.score ?? 0,
        finished: Boolean(fin),
      };
    });
    return sortRoomResults(combined);
  }, [room.rosterSnapshot, room.players, room.finalResults, room.liveScores]);

  if (loadError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 shadow-poster space-y-4">
          <h1 className="font-display text-3xl text-maroon">Theatre Trouble</h1>
          <p className="text-sm text-maroon/80">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-display text-4xl text-maroon">Waking up the theatre, please wait...</p>
        <p className="text-sm text-maroon/75">Syncing race reels with room {formatRoomCode(room.code)}</p>
      </div>
    );
  }

  if (room.phase === 'countdown') {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-maroon text-cream border-4 border-poster-red rounded-3xl p-10 shadow-poster-lg space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-cream/80">
            Room {formatRoomCode(room.code)} • Ready aa?
          </p>
          <p className="font-display text-8xl sm:text-9xl text-poster-red drop-shadow-[0_4px_0_#FFF8EC]">
            {countdownLabel}
          </p>
          <p className="text-sm text-cream/85">
            Everyone gets the exact same movies in the same order!
          </p>
        </div>
      </section>
    );
  }

  if (room.phase === 'waiting_results') {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-8 shadow-poster-lg space-y-4">
          <h1 className="font-display text-4xl text-maroon">Cut! Show Over!</h1>
          <p className="text-sm text-maroon/80">
            Waiting up to {room.graceSecondsLeft ?? 5}s for everyone&apos;s final score...
          </p>
          <p className="font-display text-2xl text-poster-red">
            {room.finishedCount} / {totalRosterCount} finished
          </p>
        </div>
      </section>
    );
  }

  const questionCount =
    room.settings.gameType === 'song_rush'
      ? room.settings.songRushCount || 8
      : room.settings.blanksCount || 10;

  const roomConfig = {
    moviesOverride: orderedMovies,
    allMoviesOverride: dataset.movies,
    questionCount,
    startAtMs: room.startAtMs,
    onScoreProgress: ({ score, correctCount }) => {
      room.sendScoreUpdate({ score, correctCount });
    },
    onRoomFinish: async ({ score, correctCount, finishedAtMs }) => {
      await room.sendFinalResult({ score, correctCount, finishedAtMs });
      // Check if all currently connected players are done; otherwise wait for others
      const activeIds = new Set(room.players.map((p) => p.playerId));
      const activeRoster = (room.rosterSnapshot.length ? room.rosterSnapshot : room.players).filter(
        (p) => activeIds.has(p.playerId)
      );
      const othersRemaining = activeRoster.some(
        (p) => p.playerId !== room.playerId && !room.finalResults[p.playerId]
      );
      if (!othersRemaining) {
        room.startGraceWaitForResults();
      }
    },
  };

  return (
    <div className="space-y-4">
      {/* Live Room Race Header */}
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="bg-maroon text-cream border-[3px] border-poster-red rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-xl text-off-white tracking-wider">
              {formatRoomCode(room.code)}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-poster-red text-off-white font-bold">
              Friendly Race
            </span>
          </div>
          <span className="font-bold text-cream">
            {room.finishedCount} / {totalRosterCount} players finished
          </span>
        </div>
      </div>

      {/* If local player finished early, show live waiting board */}
      {room.localFinished ? (
        <section className="max-w-2xl mx-auto px-4 py-6 space-y-5">
          <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 shadow-poster text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-success-green text-off-white text-xs font-bold uppercase tracking-widest">
              Adirindi! You Finished!
            </span>
            <h1 className="font-display text-4xl text-maroon">
              Waiting For Other Banisalu...
            </h1>
            <p className="text-sm text-maroon/80">
              {room.finishedCount} of {totalRosterCount} players have crossed the finish line. Final podium opens as soon as everyone finishes!
            </p>
          </div>

          <div className="bg-off-white border-4 border-maroon rounded-2xl p-5 shadow-poster space-y-3">
            <h2 className="font-display text-2xl text-maroon">Live Standings</h2>
            <ul className="divide-y-2 divide-maroon/15">
              {liveLeaderboardPreview.map((row, idx) => (
                <li
                  key={row.playerId}
                  className={`py-2.5 px-2 rounded-lg flex items-center justify-between text-sm ${
                    row.playerId === room.playerId ? 'bg-cream font-bold' : ''
                  }`}
                >
                  <span>
                    #{idx + 1} {row.name}{' '}
                    {row.finished ? (
                      <span className="ml-1 text-xs text-success-green font-bold">✓ Done</span>
                    ) : (
                      <span className="ml-1 text-xs text-maroon/60">Playing...</span>
                    )}
                  </span>
                  <span className="font-display text-xl text-poster-red">{row.score} pts</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <>
          {room.settings.gameType === 'blanks' && (
            <FillBlanks
              includeDevotional={room.settings.includeDevotional}
              onToggleDevotional={() => {}}
              onBackToSettings={() => {}}
              roomConfig={roomConfig}
            />
          )}
          {room.settings.gameType === 'letter_rush' && (
            <LetterRush
              includeDevotional={room.settings.includeDevotional}
              onToggleDevotional={() => {}}
              letterRushMinutes={room.settings.letterRushMinutes || 5}
              onChangeMinutes={() => {}}
              onBackToSettings={() => {}}
              roomConfig={roomConfig}
            />
          )}
          {room.settings.gameType === 'song_rush' && (
            <SongRush
              includeDevotional={room.settings.includeDevotional}
              onToggleDevotional={() => {}}
              onBackToSettings={() => {}}
              roomConfig={roomConfig}
            />
          )}
        </>
      )}
    </div>
  );
}
