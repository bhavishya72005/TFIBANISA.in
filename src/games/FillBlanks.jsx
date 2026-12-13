import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import LivesBar from '../components/LivesBar.jsx';
import HintBox from '../components/HintBox.jsx';
import GuestBanner from '../components/GuestBanner.jsx';
import ReportButton from '../components/ReportButton.jsx';
import GameSummary from '../components/GameSummary.jsx';
import SettingsModal from '../components/SettingsModal.jsx';
import {
  loadGameData,
  getFilteredMovies,
  submitGameResult,
} from '../lib/gameData.js';
import { matchesAnswer } from '../lib/matcher.js';
import { calculateBlanksScore, GAME_CONFIG } from '../lib/scoring.js';
import { getFriendlyErrorMessage } from '../lib/supabase.js';
import { useAuth } from '../hooks/useAuth.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DIGITS = '0123456789'.split('');

export default function FillBlanks({
  includeDevotional,
  onToggleDevotional,
  onBackToSettings,
  roomConfig = null,
}) {
  const isRoomMode = Boolean(roomConfig);
  const { isAuthenticated, refreshProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [poolTooSmall, setPoolTooSmall] = useState(false);

  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [guessedChars, setGuessedChars] = useState([]);
  const [lives, setLives] = useState(GAME_CONFIG.blanks.maxLives);
  const [wrongCount, setWrongCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [fullGuess, setFullGuess] = useState('');
  const [lastWrongGuess, setLastWrongGuess] = useState('');
  const [shakeBoard, setShakeBoard] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [movieOutcome, setMovieOutcome] = useState(null); // null | 'won' | 'lost'

  const [totalScore, setTotalScore] = useState(0);
  const [roundResults, setRoundResults] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [saveStatus, setSaveStatus] = useState('idle');
  const [saveError, setSaveError] = useState(null);

  const movieStartRef = useRef(Date.now());
  const sessionStartRef = useRef(Date.now());
  const sessionAnswersRef = useRef([]);

  const initRound = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setLoadError(null);
    setPoolTooSmall(false);

    try {
      let filtered;
      if (isRoomMode && Array.isArray(roomConfig.moviesOverride)) {
        filtered = roomConfig.moviesOverride;
      } else {
        const dataset = await loadGameData({ forceRefresh });
        filtered = getFilteredMovies(dataset.movies, includeDevotional);
      }

      if (filtered.length < 3) {
        setPoolTooSmall(true);
        setLoading(false);
        return;
      }

      const limit = roomConfig?.questionCount || GAME_CONFIG.blanks.totalMovies;
      const selected = filtered.slice(0, limit);
      setMovies(selected);
      setCurrentIndex(0);
      setGuessedChars([]);
      setLives(GAME_CONFIG.blanks.maxLives);
      setWrongCount(0);
      setHintsUsed(0);
      setFullGuess('');
      setLastWrongGuess('');
      setFeedback(null);
      setMovieOutcome(null);
      setTotalScore(0);
      setRoundResults([]);
      setGameOver(false);
      setSaveStatus('idle');
      setSaveError(null);
      movieStartRef.current = Date.now();
      sessionStartRef.current = Date.now();
      sessionAnswersRef.current = [];
      setLoading(false);
    } catch (err) {
      setLoadError(getFriendlyErrorMessage(err));
      setLoading(false);
    }
  }, [includeDevotional, isRoomMode, roomConfig?.moviesOverride, roomConfig?.questionCount]);

  useEffect(() => {
    initRound(false);
  }, [initRound]);

  const currentMovie = movies[currentIndex] || null;

  const triggerShake = () => {
    setShakeBoard(true);
    window.setTimeout(() => setShakeBoard(false), 400);
  };

  const finalizeSession = useCallback(
    async (finalScore, finalAnswers) => {
      setGameOver(true);
      if (isRoomMode) {
        const correctCount = finalAnswers.filter((a) => a.is_correct).length;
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
          gameType: 'blanks',
          durationSeconds: durationSec,
          includeDevotional,
          score: finalScore,
          answers: finalAnswers,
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

  const handleMovieSolved = useCallback(
    (answerLabel) => {
      if (!currentMovie || movieOutcome) return;
      const elapsedMs = Date.now() - movieStartRef.current;
      const pts = calculateBlanksScore({
        wrongCount,
        hintsUsed,
        elapsedMs,
        solved: true,
      });

      const nextScore = totalScore + pts;
      setTotalScore(nextScore);
      setMovieOutcome('won');
      setFeedback({ type: 'success', text: `Adirindi! +${pts} points!` });

      const entry = {
        movie_id: currentMovie.id,
        answer_given: answerLabel,
        is_correct: true,
        time_taken_ms: elapsedMs,
        points: pts,
      };
      const updatedAnswers = [...sessionAnswersRef.current, entry];
      sessionAnswersRef.current = updatedAnswers;
      if (isRoomMode) {
        const correctCount = updatedAnswers.filter((a) => a.is_correct).length;
        roomConfig.onScoreProgress?.({ score: nextScore, correctCount });
      }
      setRoundResults((prev) => [
        ...prev,
        {
          label: currentMovie.title,
          sublabel: `Solved (${hintsUsed} hint${hintsUsed === 1 ? '' : 's'}, ${wrongCount} miss${wrongCount === 1 ? '' : 'es'})`,
          points: pts,
        },
      ]);
    },
    [currentMovie, movieOutcome, wrongCount, hintsUsed, totalScore, isRoomMode, roomConfig]
  );

  const handleMovieLost = useCallback(
    (lastAttempt) => {
      if (!currentMovie || movieOutcome) return;
      const elapsedMs = Date.now() - movieStartRef.current;
      setMovieOutcome('lost');
      setFeedback({
        type: 'error',
        text: `Oops! All 3 reels burnt out. Movie was "${currentMovie.title}".`,
      });

      const entry = {
        movie_id: currentMovie.id,
        answer_given: lastAttempt || '(out of lives)',
        is_correct: false,
        time_taken_ms: elapsedMs,
        points: 0,
      };
      sessionAnswersRef.current = [...sessionAnswersRef.current, entry];
      setRoundResults((prev) => [
        ...prev,
        {
          label: currentMovie.title,
          sublabel: 'Out of lives',
          points: 0,
        },
      ]);
    },
    [currentMovie, movieOutcome]
  );

  const handleCharGuess = useCallback(
    (char) => {
      if (!currentMovie || movieOutcome || settingsOpen) return;
      const upper = char.toUpperCase();
      if (guessedChars.includes(upper)) return;

      const nextGuessed = [...guessedChars, upper];
      setGuessedChars(nextGuessed);

      const titleUpper = currentMovie.title.toUpperCase();
      if (titleUpper.includes(upper)) {
        // Check if every alphanumeric character in title is now guessed
        const remaining = titleUpper
          .split('')
          .filter((c) => /[A-Z0-9]/.test(c) && !nextGuessed.includes(c));

        if (remaining.length === 0) {
          handleMovieSolved(currentMovie.title);
        } else {
          setFeedback({ type: 'success', text: `Mass! "${upper}" is in the title!` });
        }
      } else {
        const nextWrong = wrongCount + 1;
        const nextLives = lives - 1;
        setWrongCount(nextWrong);
        setLives(nextLives);
        triggerShake();

        if (nextLives <= 0) {
          handleMovieLost(upper);
        } else {
          setFeedback({ type: 'error', text: `Oops, no "${upper}"! Try again.` });
        }
      }
    },
    [
      currentMovie,
      movieOutcome,
      settingsOpen,
      guessedChars,
      wrongCount,
      lives,
      handleMovieSolved,
      handleMovieLost,
    ]
  );

  // Physical keyboard support (A-Z, 0-9) when not typing inside input
  useEffect(() => {
    const onKeyDown = (e) => {
      if (gameOver || movieOutcome || settingsOpen) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-zA-Z0-9]$/.test(e.key)) {
        handleCharGuess(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameOver, movieOutcome, settingsOpen, handleCharGuess]);

  const handleFullGuessSubmit = (e) => {
    e.preventDefault();
    if (!currentMovie || movieOutcome) return;
    const trimmed = fullGuess.trim();
    if (!trimmed) return;

    if (matchesAnswer(trimmed, currentMovie.preparedCandidates)) {
      setFullGuess('');
      setLastWrongGuess('');
      handleMovieSolved(trimmed);
    } else {
      const nextWrong = wrongCount + 1;
      const nextLives = lives - 1;
      setWrongCount(nextWrong);
      setLives(nextLives);
      setLastWrongGuess(trimmed);
      setFullGuess('');
      triggerShake();

      if (nextLives <= 0) {
        handleMovieLost(trimmed);
      } else {
        setFeedback({ type: 'error', text: `"${trimmed}" didn't match. Oops, try again!` });
      }
    }
  };

  const handleNextMovie = () => {
    if (currentIndex + 1 >= movies.length) {
      finalizeSession(totalScore, sessionAnswersRef.current);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setGuessedChars([]);
    setLives(GAME_CONFIG.blanks.maxLives);
    setWrongCount(0);
    setHintsUsed(0);
    setFullGuess('');
    setLastWrongGuess('');
    setFeedback(null);
    setMovieOutcome(null);
    movieStartRef.current = Date.now();
  };

  const handleStopEarly = () => {
    finalizeSession(totalScore, sessionAnswersRef.current);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-display text-4xl text-maroon">Waking up the theatre, please wait...</p>
        <p className="text-sm text-maroon/75">Loading Telugu movie reels into memory</p>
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
          <h1 className="font-display text-3xl text-maroon">Need More Movies!</h1>
          <p className="text-sm text-maroon/80">
            The current movie pool has fewer than 3 films. Try turning on devotional &amp; mythological films or adding more movies in Supabase!
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                onToggleDevotional(true);
              }}
              className="btn-poster-red"
            >
              Include Devotional Films
            </button>
            <button type="button" onClick={onBackToSettings} className="btn-poster-cream">
              Back to Settings
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameOver) {
    if (isRoomMode) {
      return null;
    }
    const solvedCount = roundResults.filter((r) => r.points > 0).length;
    return (
      <GameSummary
        title="Blanks Complete!"
        score={totalScore}
        stats={[
          { label: 'Movies Solved', value: `${solvedCount} / ${roundResults.length}` },
          { label: 'Movies Played', value: roundResults.length },
          { label: 'Mode', value: includeDevotional ? 'Mixed' : 'Mainstream' },
        ]}
        details={roundResults}
        saveStatus={saveStatus}
        saveError={saveError}
        onRetrySave={() => finalizeSession(totalScore, sessionAnswersRef.current)}
        onPlayAgain={() => initRound(false)}
        settingsPath="/games"
      />
    );
  }

  const titleHasDigits = /\d/.test(currentMovie?.title || '');

  return (
    <section className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      {!isRoomMode && <GuestBanner />}

      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-off-white border-4 border-maroon rounded-2xl p-4 shadow-poster-sm">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-xl bg-maroon text-cream font-display text-xl">
            Movie {currentIndex + 1} / {movies.length}
          </span>
          <span className="font-display text-2xl text-poster-red">
            {totalScore} pts
          </span>
        </div>

        <div className="flex items-center gap-2">
          <LivesBar lives={lives} maxLives={GAME_CONFIG.blanks.maxLives} />
          {!isRoomMode && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open game settings"
              className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-maroon bg-cream flex items-center justify-center hover:bg-poster-red hover:text-off-white"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Movie Title Blanks Board */}
      <div
        className={`bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-7 shadow-poster space-y-5 ${
          shakeBoard ? 'animate-shake' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-maroon/70">
          <span>{currentMovie.genre || 'Telugu Cinema'}</span>
          {currentMovie.is_devotional && (
            <span className="px-2 py-0.5 rounded-full bg-maroon text-cream">Devotional</span>
          )}
        </div>

        {/* Word-wrapped character boxes */}
        <div
          className="flex flex-wrap justify-center gap-x-5 gap-y-3 py-2"
          aria-label="Movie title blanks"
        >
          {currentMovie.title.split(' ').map((word, wIdx) => (
            <div key={wIdx} className="flex flex-wrap justify-center gap-1.5">
              {word.split('').map((ch, cIdx) => {
                const upper = ch.toUpperCase();
                const isGuessable = /[A-Z0-9]/.test(upper);

                if (!isGuessable) {
                  return (
                    <span
                      key={cIdx}
                      className="w-4 h-11 sm:h-12 flex items-center justify-center font-display text-2xl text-maroon/70"
                    >
                      {ch}
                    </span>
                  );
                }

                const revealed = Boolean(movieOutcome) || guessedChars.includes(upper);
                return (
                  <span
                    key={cIdx}
                    className={`w-9 h-11 sm:w-11 sm:h-13 rounded-xl border-[3px] border-maroon flex items-center justify-center font-display text-2xl sm:text-3xl transition-colors ${
                      movieOutcome === 'lost' && !guessedChars.includes(upper)
                        ? 'bg-error-red/15 text-error-red'
                        : revealed
                          ? 'bg-cream text-maroon'
                          : 'bg-maroon text-cream'
                    }`}
                  >
                    {revealed ? upper : ''}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        {/* Feedback Line */}
        {feedback && (
          <div
            role="status"
            className={`p-3 rounded-xl border-2 text-sm font-semibold flex flex-wrap items-center justify-between gap-2 ${
              feedback.type === 'success'
                ? 'bg-success-green/15 border-success-green text-maroon'
                : 'bg-error-red/15 border-error-red text-maroon'
            }`}
          >
            <span>{feedback.text}</span>
            {lastWrongGuess && (
              <ReportButton
                gameType="blanks"
                answerGiven={lastWrongGuess}
                movieId={currentMovie.id}
                note={`Expected: ${currentMovie.title}`}
              />
            )}
          </div>
        )}

        {/* Movie End Actions OR Active Guessing Controls */}
        {movieOutcome ? (
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button type="button" onClick={handleNextMovie} className="btn-poster-red flex-1">
              {currentIndex + 1 >= movies.length
                ? 'See Final Score'
                : 'Continue to Next Movie'}
            </button>
            {movieOutcome === 'lost' && currentIndex + 1 < movies.length && (
              <button type="button" onClick={handleStopEarly} className="btn-poster-cream">
                Stop Game
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Full Title Input */}
            <form onSubmit={handleFullGuessSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="blanks-full-guess" className="sr-only">
                Type full movie title
              </label>
              <input
                id="blanks-full-guess"
                type="text"
                value={fullGuess}
                onChange={(e) => setFullGuess(e.target.value)}
                placeholder="Know the full title? Type it here..."
                className="flex-1 min-h-[44px] px-4 rounded-xl border-[3px] border-maroon bg-cream text-maroon font-medium placeholder:text-maroon/50 focus:bg-off-white"
              />
              <button type="submit" className="btn-poster-red px-6">
                Guess Title
              </button>
            </form>

            {/* On-screen A-Z Keyboard */}
            <div className="space-y-2" role="group" aria-label="On-screen letter keyboard">
              <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5">
                {ALPHABET.map((letter) => {
                  const used = guessedChars.includes(letter);
                  const isHit = used && currentMovie.title.toUpperCase().includes(letter);
                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={used}
                      onClick={() => handleCharGuess(letter)}
                      className={`min-h-[44px] rounded-xl border-2 border-maroon font-display text-xl transition-all active:translate-y-0.5 ${
                        !used
                          ? 'bg-cream text-maroon hover:bg-poster-red hover:text-off-white shadow-poster-sm'
                          : isHit
                            ? 'bg-success-green text-off-white opacity-90'
                            : 'bg-maroon/20 text-maroon/40 line-through'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>

              {titleHasDigits && (
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 pt-1">
                  {DIGITS.map((digit) => {
                    const used = guessedChars.includes(digit);
                    const isHit = used && currentMovie.title.includes(digit);
                    return (
                      <button
                        key={digit}
                        type="button"
                        disabled={used}
                        onClick={() => handleCharGuess(digit)}
                        className={`min-h-[44px] rounded-xl border-2 border-maroon font-display text-xl ${
                          !used
                            ? 'bg-cream text-maroon hover:bg-poster-red hover:text-off-white'
                            : isHit
                              ? 'bg-success-green text-off-white'
                              : 'bg-maroon/20 text-maroon/40'
                        }`}
                      >
                        {digit}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hints */}
      <HintBox
        hint1={currentMovie.hint1}
        hint2={currentMovie.hint2}
        revealedCount={hintsUsed}
        onRevealHint={(num) => setHintsUsed((prev) => Math.max(prev, num))}
        disabled={Boolean(movieOutcome)}
      />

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
