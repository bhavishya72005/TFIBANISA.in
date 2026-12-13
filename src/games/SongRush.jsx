import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Timer from '../components/Timer.jsx';
import GuestBanner from '../components/GuestBanner.jsx';
import ReportButton from '../components/ReportButton.jsx';
import GameSummary from '../components/GameSummary.jsx';
import SettingsModal from '../components/SettingsModal.jsx';
import {
  loadGameData,
  getFilteredMovies,
  submitGameResult,
} from '../lib/gameData.js';
import { findMatchingEntry } from '../lib/matcher.js';
import {
  calculateSongGuessPoints,
  SONG_RUSH_BOTH_BONUS,
  GAME_CONFIG,
} from '../lib/scoring.js';
import { getFriendlyErrorMessage } from '../lib/supabase.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTimer } from '../hooks/useTimer.js';

export default function SongRush({
  includeDevotional,
  onToggleDevotional,
  onBackToSettings,
  roomConfig = null,
}) {
  const isRoomMode = Boolean(roomConfig);
  const { isAuthenticated, refreshProfile } = useAuth();
  const perMovieSeconds = GAME_CONFIG.song_rush.secondsPerMovie;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [poolTooSmall, setPoolTooSmall] = useState(false);

  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [songInput, setSongInput] = useState('');
  const [foundSongs, setFoundSongs] = useState([]); // array of song objects
  const [moviePoints, setMoviePoints] = useState(0);
  const [roundRevealed, setRoundRevealed] = useState(false);
  const [shakeInput, setShakeInput] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [lastWrongGuess, setLastWrongGuess] = useState('');

  const [totalScore, setTotalScore] = useState(0);
  const [roundResults, setRoundResults] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [saveStatus, setSaveStatus] = useState('idle');
  const [saveError, setSaveError] = useState(null);

  const sessionStartRef = useRef(Date.now());
  const movieStartRef = useRef(Date.now());
  const sessionAnswersRef = useRef([]);
  const foundSongsRef = useRef([]);
  const moviePointsRef = useRef(0);
  const currentMovieRef = useRef(null);

  useEffect(() => {
    foundSongsRef.current = foundSongs;
  }, [foundSongs]);

  useEffect(() => {
    moviePointsRef.current = moviePoints;
  }, [moviePoints]);

  const currentMovie = movies[currentIndex] || null;

  useEffect(() => {
    currentMovieRef.current = currentMovie;
  }, [currentMovie]);

  const finishMovieStep = useCallback((reasonText) => {
    setRoundRevealed(true);
    const activeMovie = currentMovieRef.current;
    if (!activeMovie) return;

    const count = foundSongsRef.current.length;
    const pts = moviePointsRef.current;

    setFeedback({
      type: count > 0 ? 'success' : 'error',
      text: reasonText,
    });

    setRoundResults((prev) => [
      ...prev,
      {
        label: activeMovie.title,
        sublabel: `${count}/2 songs found • Songs: ${activeMovie.songs.map((s) => s.title).join(', ')}`,
        points: pts,
      },
    ]);
  }, []);

  const timer = useTimer({
    initialSeconds: perMovieSeconds,
    autoStart: false,
    onExpire: () => {
      finishMovieStep('Time up! Here are the songs for this movie.');
    },
  });

  const initRound = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setLoadError(null);
      setPoolTooSmall(false);

      try {
        let eligible;
        if (isRoomMode && Array.isArray(roomConfig.moviesOverride)) {
          eligible = roomConfig.moviesOverride.filter((m) => m.songs && m.songs.length >= 2);
        } else {
          const dataset = await loadGameData({ forceRefresh });
          eligible = getFilteredMovies(dataset.movies, includeDevotional).filter(
            (m) => m.songs && m.songs.length >= 2
          );
        }

        if (eligible.length < 2) {
          setPoolTooSmall(true);
          setLoading(false);
          return;
        }

        const limit = roomConfig?.questionCount || GAME_CONFIG.song_rush.totalMovies;
        const selected = eligible.slice(0, limit);
        setMovies(selected);
        setCurrentIndex(0);
        setSongInput('');
        setFoundSongs([]);
        foundSongsRef.current = [];
        setMoviePoints(0);
        moviePointsRef.current = 0;
        setRoundRevealed(false);
        setFeedback(null);
        setLastWrongGuess('');
        setTotalScore(0);
        setRoundResults([]);
        setGameOver(false);
        setSaveStatus('idle');
        setSaveError(null);
        sessionStartRef.current = Date.now();
        movieStartRef.current = Date.now();
        sessionAnswersRef.current = [];
        setLoading(false);
        timer.start(perMovieSeconds);
      } catch (err) {
        setLoadError(getFriendlyErrorMessage(err));
        setLoading(false);
      }
    },
    [includeDevotional, perMovieSeconds, timer.start]
  );

  useEffect(() => {
    initRound(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeDevotional]);

  const finalizeSession = useCallback(
    async (finalScore) => {
      setGameOver(true);
      if (isRoomMode) {
        const correctCount = sessionAnswersRef.current.filter((a) => a.is_correct).length;
        roomConfig.onRoomFinish?.({
          score: finalScore,
          correctCount,
          finishedAtMs: Date.now(),
        });
        return;
      }
      if (!isAuthenticated) {
        setSaveStatus('guest');
        return;
      }
      setSaveStatus('saving');
      setSaveError(null);
      const durationSec = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
      try {
        await submitGameResult({
          gameType: 'song_rush',
          durationSeconds: durationSec,
          includeDevotional,
          score: finalScore,
          answers: sessionAnswersRef.current,
        });
        setSaveStatus('saved');
        refreshProfile();
      } catch (err) {
        setSaveStatus('error');
        setSaveError(getFriendlyErrorMessage(err));
      }
    },
    [isRoomMode, roomConfig, isAuthenticated, includeDevotional, refreshProfile]
  );

  const handleSongSubmit = (e) => {
    e.preventDefault();
    if (!currentMovie || roundRevealed) return;
    const trimmed = songInput.trim();
    if (!trimmed) return;

    const matchedSong = findMatchingEntry(trimmed, currentMovie.songs);
    if (!matchedSong) {
      setShakeInput(true);
      window.setTimeout(() => setShakeInput(false), 400);
      setLastWrongGuess(trimmed);
      setFeedback({
        type: 'error',
        text: `"${trimmed}" didn't match a song from ${currentMovie.title}. Try again!`,
      });
      return;
    }

    // Check duplicate match for same song
    if (foundSongs.some((s) => s.id === matchedSong.id)) {
      setFeedback({
        type: 'info',
        text: `You already got "${matchedSong.title}"! Name a second different song.`,
      });
      setSongInput('');
      return;
    }

    const nextFound = [...foundSongs, matchedSong];
    setFoundSongs(nextFound);
    foundSongsRef.current = nextFound;
    setSongInput('');
    setLastWrongGuess('');

    const songPts = calculateSongGuessPoints({
      remainingSeconds: timer.secondsLeft,
      totalSeconds: perMovieSeconds,
    });
    const bonusPts = nextFound.length === 2 ? SONG_RUSH_BOTH_BONUS : 0;
    const gained = songPts + bonusPts;

    const nextMoviePts = moviePoints + gained;
    const nextTotalScore = totalScore + gained;
    setMoviePoints(nextMoviePts);
    moviePointsRef.current = nextMoviePts;
    setTotalScore(nextTotalScore);

    const updatedAnswers = [
      ...sessionAnswersRef.current,
      {
        movie_id: currentMovie.id,
        answer_given: matchedSong.title,
        is_correct: true,
        time_taken_ms: Date.now() - movieStartRef.current,
        points: gained,
      },
    ];
    sessionAnswersRef.current = updatedAnswers;
    if (isRoomMode) {
      roomConfig.onScoreProgress?.({
        score: nextTotalScore,
        correctCount: updatedAnswers.length,
      });
    }

    if (nextFound.length >= 2) {
      timer.pause();
      finishMovieStep(
        `Mass! Got both songs for +${nextMoviePts} pts (includes +${SONG_RUSH_BOTH_BONUS} combo bonus)!`
      );
    } else {
      setFeedback({
        type: 'success',
        text: `Adirindi! "${matchedSong.title}" (+${songPts} pts). One more song fast!`,
      });
    }
  };

  const handleSkip = () => {
    if (roundRevealed) return;
    timer.pause();
    finishMovieStep('Skipped! Check out the movie songs below.');
  };

  const handleNextMovie = () => {
    if (currentIndex + 1 >= movies.length) {
      finalizeSession(totalScore);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSongInput('');
    setFoundSongs([]);
    foundSongsRef.current = [];
    setMoviePoints(0);
    moviePointsRef.current = 0;
    setRoundRevealed(false);
    setFeedback(null);
    setLastWrongGuess('');
    movieStartRef.current = Date.now();
    timer.start(perMovieSeconds);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-display text-4xl text-maroon">Waking up the theatre, please wait...</p>
        <p className="text-sm text-maroon/75">Loading hit Telugu soundtracks</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 shadow-poster space-y-4">
          <h1 className="font-display text-3xl text-maroon">Theatre Trouble</h1>
          <p className="text-sm text-maroon/80">{loadError}</p>
          <button type="button" onClick={() => initRound(true)} className="btn-poster-red">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (poolTooSmall) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 shadow-poster space-y-4">
          <h1 className="font-display text-3xl text-maroon">Need More Song Albums!</h1>
          <p className="text-sm text-maroon/80">
            Not enough movies with 2+ songs in this filter. Try including devotional classics!
          </p>
          <button type="button" onClick={onBackToSettings} className="btn-poster-cream">
            Back to Settings
          </button>
        </div>
      </div>
    );
  }

  if (gameOver) {
    if (isRoomMode) return null;
    const bothCount = roundResults.filter((r) => r.sublabel.startsWith('2/2')).length;
    return (
      <GameSummary
        title="Song Rush Complete!"
        score={totalScore}
        stats={[
          { label: '2/2 Combos', value: `${bothCount} / ${roundResults.length}` },
          { label: 'Movies Played', value: roundResults.length },
          { label: 'Mode', value: includeDevotional ? 'Mixed' : 'Mainstream' },
        ]}
        details={historySafe(roundResults)}
        saveStatus={saveStatus}
        saveError={saveError}
        onRetrySave={() => finalizeSession(totalScore)}
        onPlayAgain={() => initRound(false)}
        settingsPath="/games"
      />
    );
  }

  return (
    <section className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      {!isRoomMode && <GuestBanner />}

      {/* Top HUD */}
      <div className="bg-off-white border-4 border-maroon rounded-2xl p-4 shadow-poster-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-xl bg-maroon text-cream font-display text-xl">
              Movie {currentIndex + 1} / {movies.length}
            </span>
            <span className="font-display text-2xl text-poster-red">{totalScore} pts</span>
          </div>
          {!isRoomMode && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open game settings"
              className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-maroon bg-cream flex items-center justify-center hover:bg-poster-red hover:text-off-white"
            >
              ⚙
            </button>
          )}
        </div>

        <Timer
          secondsLeft={timer.secondsLeft}
          totalSeconds={perMovieSeconds}
          label="2-Minute Jukebox"
        />
      </div>

      {/* Active Movie Card */}
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-7 shadow-poster space-y-5">
        <div className="text-center space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-poster-red">
            Name 2 Different Songs From
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-maroon">
            {currentMovie.title}
          </h1>
          <p className="text-xs text-maroon/70">
            {currentMovie.year || ''} {currentMovie.genre ? `• ${currentMovie.genre}` : ''}
          </p>
        </div>

        {/* 2 Song Slots */}
        <div className="grid sm:grid-cols-2 gap-3">
          {[0, 1].map((slotIdx) => {
            const song = foundSongs[slotIdx];
            return (
              <div
                key={slotIdx}
                className={`p-4 rounded-2xl border-[3px] border-maroon text-center ${
                  song ? 'bg-success-green/15' : 'bg-cream/60'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-maroon/70">
                  Song {slotIdx + 1}
                </p>
                <p className="font-display text-2xl text-maroon mt-1">
                  {song ? song.title : 'Waiting...'}
                </p>
              </div>
            );
          })}
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-3 rounded-xl border-2 text-sm font-semibold flex flex-wrap items-center justify-between gap-2 ${
              feedback.type === 'success'
                ? 'bg-success-green/15 border-success-green text-maroon'
                : feedback.type === 'error'
                  ? 'bg-error-red/15 border-error-red text-maroon'
                  : 'bg-cream border-maroon text-maroon'
            }`}
          >
            <span>{feedback.text}</span>
            {lastWrongGuess && (
              <ReportButton
                gameType="song_rush"
                answerGiven={lastWrongGuess}
                movieId={currentMovie.id}
                note={`Movie: ${currentMovie.title}`}
              />
            )}
          </div>
        )}

        {roundRevealed ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-cream border-2 border-maroon space-y-2">
              <p className="font-display text-xl text-maroon">
                Songs from {currentMovie.title}:
              </p>
              <ul className="list-disc list-inside text-sm font-semibold text-maroon/90">
                {currentMovie.songs.map((s) => (
                  <li key={s.id}>{s.title}</li>
                ))}
              </ul>
            </div>
            <button type="button" onClick={handleNextMovie} className="btn-poster-red w-full">
              {currentIndex + 1 >= movies.length ? 'See Final Score' : 'Next Movie'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <form
              onSubmit={handleSongSubmit}
              className={`flex flex-col sm:flex-row gap-2.5 ${shakeInput ? 'animate-shake' : ''}`}
            >
              <label htmlFor="song-rush-input" className="sr-only">
                Type a song title
              </label>
              <input
                id="song-rush-input"
                type="text"
                value={songInput}
                onChange={(e) => setSongInput(e.target.value)}
                placeholder="Type song title & press Enter..."
                autoFocus
                className="flex-1 min-h-[44px] px-4 rounded-xl border-[3px] border-maroon bg-cream text-maroon font-medium focus:bg-off-white"
              />
              <button type="submit" className="btn-poster-red px-6">
                Submit Song
              </button>
            </form>

            <button type="button" onClick={handleSkip} className="btn-poster-cream w-full">
              Skip Movie
            </button>
          </div>
        )}
      </div>

      {!isRoomMode && (
        <>
          <div className="text-center">
            <Link to="/games" className="text-sm font-bold text-maroon/75 underline hover:text-maroon">
              Exit to Games Lobby
            </Link>
          </div>

          <SettingsModal
            isOpen={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            includeDevotional={includeDevotional}
            onToggleDevotional={onToggleDevotional}
          />
        </>
      )}
    </section>
  );
}

function historySafe(results) {
  return Array.isArray(results) ? results : [];
}
