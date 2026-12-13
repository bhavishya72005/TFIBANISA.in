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
import { matchesAnswer } from '../lib/matcher.js';
import { calculateLetterRushCardBonus, GAME_CONFIG } from '../lib/scoring.js';
import { getFriendlyErrorMessage } from '../lib/supabase.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTimer } from '../hooks/useTimer.js';

function buildRushCards(movies, includeDevotional, skipShuffle = false) {
  const filtered = (
    skipShuffle ? [...movies] : getFilteredMovies(movies, includeDevotional)
  ).filter((m) => m.heroes.length > 0 && m.heroines.length > 0);

  return filtered.map((movie) => {
    const displayHero = movie.heroes[0];
    const displayHeroine = movie.heroines[0];
    return {
      movie,
      hero: displayHero,
      heroine: displayHeroine,
      movieLetter: movie.firstLetter,
      heroLetter: displayHero.firstLetter,
      heroineLetter: displayHeroine.firstLetter,
    };
  });
}

export default function LetterRush({
  includeDevotional,
  onToggleDevotional,
  letterRushMinutes,
  onChangeMinutes,
  onBackToSettings,
  roomConfig = null,
}) {
  const isRoomMode = Boolean(roomConfig);
  const { isAuthenticated, refreshProfile } = useAuth();
  const totalSeconds = letterRushMinutes * 60;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [poolTooSmall, setPoolTooSmall] = useState(false);

  const [allMovies, setAllMovies] = useState([]);
  const [cards, setCards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);

  const [movieInput, setMovieInput] = useState('');
  const [heroInput, setHeroInput] = useState('');
  const [heroineInput, setHeroineInput] = useState('');

  // Track solved slots on the active card
  const [solvedSlots, setSolvedSlots] = useState({
    movie: null,
    hero: null,
    heroine: null,
  });
  const [shakeSlot, setShakeSlot] = useState(null);
  const [slotFeedback, setSlotFeedback] = useState(null);
  const [lastWrongReport, setLastWrongReport] = useState(null);

  const [totalScore, setTotalScore] = useState(0);
  const [correctSlotsCount, setCorrectSlotsCount] = useState(0);
  const [cardsCompleted, setCardsCompleted] = useState(0);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [saveStatus, setSaveStatus] = useState('idle');
  const [saveError, setSaveError] = useState(null);

  const cardStartRef = useRef(Date.now());
  const sessionAnswersRef = useRef([]);
  const totalScoreRef = useRef(0);
  const gameOverRef = useRef(false);

  const correctSlotsRef = useRef(0);

  useEffect(() => {
    totalScoreRef.current = totalScore;
  }, [totalScore]);

  useEffect(() => {
    correctSlotsRef.current = correctSlotsCount;
  }, [correctSlotsCount]);

  const finalizeSession = useCallback(
    async (finalScore, elapsedDurationSec) => {
      if (gameOverRef.current) return;
      gameOverRef.current = true;
      setGameOver(true);

      if (isRoomMode) {
        roomConfig.onRoomFinish?.({
          score: finalScore,
          correctCount: correctSlotsRef.current,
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
      try {
        await submitGameResult({
          gameType: 'letter_rush',
          durationSeconds: Math.min(totalSeconds, Math.max(1, elapsedDurationSec)),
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
    [isRoomMode, roomConfig, isAuthenticated, includeDevotional, totalSeconds, refreshProfile]
  );

  const timer = useTimer({
    initialSeconds: totalSeconds,
    autoStart: false,
    onExpire: () => {
      finalizeSession(totalScoreRef.current, totalSeconds);
    },
  });

  const initGame = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setLoadError(null);
      setPoolTooSmall(false);
      gameOverRef.current = false;

      try {
        let rushCards;
        let poolForAltMovies;

        if (isRoomMode && Array.isArray(roomConfig.moviesOverride)) {
          rushCards = buildRushCards(roomConfig.moviesOverride, includeDevotional, true);
          poolForAltMovies = roomConfig.allMoviesOverride || roomConfig.moviesOverride;
        } else {
          const dataset = await loadGameData({ forceRefresh });
          rushCards = buildRushCards(dataset.movies, includeDevotional);
          poolForAltMovies = dataset.movies;
        }

        if (rushCards.length < 2) {
          setPoolTooSmall(true);
          setLoading(false);
          return;
        }

        setAllMovies(poolForAltMovies);
        setCards(rushCards);
        setCardIndex(0);
        setMovieInput('');
        setHeroInput('');
        setHeroineInput('');
        setSolvedSlots({ movie: null, hero: null, heroine: null });
        setSlotFeedback(null);
        setLastWrongReport(null);
        setTotalScore(0);
        totalScoreRef.current = 0;
        setCorrectSlotsCount(0);
        setCardsCompleted(0);
        setStreak(0);
        setHistory([]);
        setGameOver(false);
        setSaveStatus('idle');
        setSaveError(null);
        sessionAnswersRef.current = [];
        cardStartRef.current = Date.now();
        setLoading(false);

        if (isRoomMode && roomConfig.startAtMs) {
          const endMs = roomConfig.startAtMs + letterRushMinutes * 60 * 1000;
          const remainingSec = Math.max(1, Math.ceil((endMs - Date.now()) / 1000));
          timer.start(remainingSec);
        } else {
          timer.start(letterRushMinutes * 60);
        }
      } catch (err) {
        setLoadError(getFriendlyErrorMessage(err));
        setLoading(false);
      }
    },
    [includeDevotional, letterRushMinutes, timer.start]
  );

  useEffect(() => {
    initGame(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeDevotional, letterRushMinutes]);

  const currentCard = cards[cardIndex % Math.max(1, cards.length)] || null;

  const triggerShake = (slotKey) => {
    setShakeSlot(slotKey);
    window.setTimeout(() => setShakeSlot(null), 400);
  };

  const advanceToNextCard = (wasAllThree, cardPoints, labelSummary) => {
    setCardsCompleted((c) => c + 1);
    setHistory((prev) => [
      ...prev,
      {
        label: labelSummary,
        sublabel: wasAllThree ? 'All 3 solved!' : 'Partial / Skipped',
        points: cardPoints,
      },
    ]);

    setMovieInput('');
    setHeroInput('');
    setHeroineInput('');
    setSolvedSlots({ movie: null, hero: null, heroine: null });
    setLastWrongReport(null);
    cardStartRef.current = Date.now();

    if (cardIndex + 1 >= cards.length) {
      // Reshuffle for endless rush until timer ends
      const reshuffled = buildRushCards(allMovies, includeDevotional);
      setCards(reshuffled);
      setCardIndex(0);
    } else {
      setCardIndex((prev) => prev + 1);
    }
  };

  const handleSlotSubmit = (slotKey, e) => {
    e.preventDefault();
    if (!currentCard || gameOver || solvedSlots[slotKey]) return;

    const rawValue =
      slotKey === 'movie'
        ? movieInput.trim()
        : slotKey === 'hero'
          ? heroInput.trim()
          : heroineInput.trim();

    if (!rawValue) return;

    let matchedLabel = null;

    if (slotKey === 'movie') {
      // 1. Direct match on card's movie
      if (matchesAnswer(rawValue, currentCard.movie.preparedCandidates)) {
        matchedLabel = currentCard.movie.title;
      } else {
        // 2. Any other movie starting with that letter AND featuring card's hero or heroine
        const altMovie = allMovies.find(
          (m) =>
            (includeDevotional || !m.is_devotional) &&
            m.firstLetter === currentCard.movieLetter &&
            (m.hero_ids.includes(currentCard.hero.id) ||
              m.heroine_ids.includes(currentCard.heroine.id)) &&
            matchesAnswer(rawValue, m.preparedCandidates)
        );
        if (altMovie) {
          matchedLabel = altMovie.title;
        }
      }
    } else if (slotKey === 'hero') {
      const matchingHero = currentCard.movie.heroes.find(
        (h) =>
          h.firstLetter === currentCard.heroLetter &&
          matchesAnswer(rawValue, h.preparedCandidates)
      );
      if (matchingHero) matchedLabel = matchingHero.name;
    } else if (slotKey === 'heroine') {
      const matchingHeroine = currentCard.movie.heroines.find(
        (h) =>
          h.firstLetter === currentCard.heroineLetter &&
          matchesAnswer(rawValue, h.preparedCandidates)
      );
      if (matchingHeroine) matchedLabel = matchingHeroine.name;
    }

    if (!matchedLabel) {
      triggerShake(slotKey);
      setSlotFeedback({ type: 'error', text: `"${rawValue}" didn't match ${slotKey}. Oops, try again!` });
      setLastWrongReport({
        slotKey,
        answerGiven: rawValue,
        movieId: currentCard.movie.id,
      });
      return;
    }

    // Correct slot!
    const nextSolved = { ...solvedSlots, [slotKey]: matchedLabel };
    setSolvedSlots(nextSolved);
    setLastWrongReport(null);

    const solvedCount = Object.values(nextSolved).filter(Boolean).length;
    let gained = 10;
    let bonusMsg = '+10 pts!';

    if (solvedCount === 3) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const { allThreeBonus, streakBonus } = calculateLetterRushCardBonus({
        slotsCorrect: 3,
        streak: nextStreak,
      });
      gained += allThreeBonus + streakBonus;
      bonusMsg = `Mass! +${gained} pts (incl. +${allThreeBonus} combo${
        streakBonus > 0 ? ` & +${streakBonus} streak` : ''
      })!`;
    }

    const nextTotal = totalScore + gained;
    const nextCorrectSlots = correctSlotsCount + 1;
    setTotalScore(nextTotal);
    setCorrectSlotsCount(nextCorrectSlots);
    correctSlotsRef.current = nextCorrectSlots;
    setSlotFeedback({ type: 'success', text: `${matchedLabel} — ${bonusMsg}` });
    if (isRoomMode) {
      roomConfig.onScoreProgress?.({ score: nextTotal, correctCount: nextCorrectSlots });
    }

    sessionAnswersRef.current = [
      ...sessionAnswersRef.current,
      {
        movie_id: currentCard.movie.id,
        answer_given: `${slotKey}: ${matchedLabel}`,
        is_correct: true,
        time_taken_ms: Date.now() - cardStartRef.current,
        points: gained,
      },
    ];

    if (solvedCount === 3) {
      const cardPointsTotal = 30 + calculateLetterRushCardBonus({ slotsCorrect: 3, streak: streak + 1 }).allThreeBonus +
        calculateLetterRushCardBonus({ slotsCorrect: 3, streak: streak + 1 }).streakBonus;
      window.setTimeout(() => {
        if (!gameOverRef.current) {
          advanceToNextCard(true, cardPointsTotal, `${nextSolved.movie} (${nextSolved.hero} / ${nextSolved.heroine})`);
        }
      }, 450);
    }
  };

  const handleSkipCard = () => {
    if (!currentCard || gameOver) return;
    const partialSolved = Object.values(solvedSlots).filter(Boolean).length;
    setStreak(0);
    setSlotFeedback({
      type: 'info',
      text: `Skipped! Card was: ${currentCard.movie.title} • ${currentCard.hero.name} • ${currentCard.heroine.name}`,
    });
    advanceToNextCard(
      false,
      partialSolved * 10,
      `${currentCard.movie.title} (${partialSolved}/3 slots)`
    );
  };

  const handleFinishEarly = () => {
    timer.pause();
    const elapsed = Math.max(1, totalSeconds - timer.secondsLeft);
    finalizeSession(totalScoreRef.current, elapsed);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-display text-4xl text-maroon">Waking up the theatre, please wait...</p>
        <p className="text-sm text-maroon/75">Shuffling first-letter cards</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="bg-off-white border-4 border-maroon rounded-3xl p-6 shadow-poster space-y-4">
          <h1 className="font-display text-3xl text-maroon">Theatre Trouble</h1>
          <p className="text-sm text-maroon/80">{loadError}</p>
          <button type="button" onClick={() => initGame(true)} className="btn-poster-red">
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
            Not enough movies with hero &amp; heroine metadata to start Letter Rush.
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
    return (
      <GameSummary
        title="Letter Rush Time Up!"
        score={totalScore}
        stats={[
          { label: 'Correct Slots', value: correctSlotsCount },
          { label: 'Cards Completed', value: cardsCompleted },
          { label: 'Time Mode', value: `${letterRushMinutes} min` },
        ]}
        details={history}
        saveStatus={saveStatus}
        saveError={saveError}
        onRetrySave={() => finalizeSession(totalScore, Math.max(1, totalSeconds - timer.secondsLeft))}
        onPlayAgain={() => initGame(false)}
        settingsPath="/games"
      />
    );
  }

  return (
    <section className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      {!isRoomMode && <GuestBanner />}

      {/* Top Timer & Score */}
      <div className="bg-off-white border-4 border-maroon rounded-2xl p-4 shadow-poster-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="font-display text-3xl text-poster-red">{totalScore} pts</span>
            <span className="px-2.5 py-0.5 rounded-full bg-cream border-2 border-maroon text-xs font-bold">
              Streak: {streak}
            </span>
          </div>
          {!isRoomMode && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFinishEarly}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border-2 border-maroon bg-cream text-xs font-bold hover:bg-maroon hover:text-cream"
              >
                Finish Early
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-maroon bg-cream flex items-center justify-center hover:bg-poster-red hover:text-off-white"
              >
                ⚙
              </button>
            </div>
          )}
        </div>
        <Timer secondsLeft={timer.secondsLeft} totalSeconds={totalSeconds} label="Rush Clock" />
      </div>

      {/* Letter Clues Card */}
      <div className="bg-off-white border-4 border-maroon rounded-3xl p-5 sm:p-7 shadow-poster space-y-5">
        <div className="bg-maroon text-cream rounded-2xl p-4 text-center border-[3px] border-poster-red">
          <p className="text-xs uppercase tracking-[0.2em] text-cream/75 mb-1">
            First Letter Combo
          </p>
          <p className="font-display text-3xl sm:text-4xl tracking-wider text-off-white">
            {currentCard.movieLetter} _ _ &nbsp;|&nbsp; H: {currentCard.heroLetter} &nbsp;|&nbsp; H: {currentCard.heroineLetter}
          </p>
        </div>

        {slotFeedback && (
          <div
            role="status"
            className={`p-3 rounded-xl border-2 text-sm font-semibold flex flex-wrap items-center justify-between gap-2 ${
              slotFeedback.type === 'success'
                ? 'bg-success-green/15 border-success-green text-maroon'
                : slotFeedback.type === 'error'
                  ? 'bg-error-red/15 border-error-red text-maroon'
                  : 'bg-cream border-maroon text-maroon'
            }`}
          >
            <span>{slotFeedback.text}</span>
            {lastWrongReport && (
              <ReportButton
                gameType="letter_rush"
                answerGiven={lastWrongReport.answerGiven}
                movieId={lastWrongReport.movieId}
                note={`Slot: ${lastWrongReport.slotKey}`}
              />
            )}
          </div>
        )}

        {/* Three independent slots */}
        <div className="space-y-4">
          {/* Movie Slot */}
          <form
            onSubmit={(e) => handleSlotSubmit('movie', e)}
            className={`p-3.5 rounded-2xl border-[3px] border-maroon ${
              solvedSlots.movie ? 'bg-success-green/15' : 'bg-cream/60'
            } ${shakeSlot === 'movie' ? 'animate-shake' : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="rush-movie" className="font-display text-2xl text-maroon">
                Movie (Starts with {currentCard.movieLetter})
              </label>
              {solvedSlots.movie && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-success-green text-off-white">
                  Solved!
                </span>
              )}
            </div>
            {solvedSlots.movie ? (
              <p className="font-bold text-lg text-maroon">{solvedSlots.movie}</p>
            ) : (
              <div className="flex gap-2">
                <input
                  id="rush-movie"
                  type="text"
                  value={movieInput}
                  onChange={(e) => setMovieInput(e.target.value)}
                  placeholder={`Movie starting with ${currentCard.movieLetter}...`}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border-2 border-maroon bg-off-white text-maroon font-medium"
                />
                <button type="submit" className="btn-poster-red px-5 text-lg">
                  Check
                </button>
              </div>
            )}
          </form>

          {/* Hero Slot */}
          <form
            onSubmit={(e) => handleSlotSubmit('hero', e)}
            className={`p-3.5 rounded-2xl border-[3px] border-maroon ${
              solvedSlots.hero ? 'bg-success-green/15' : 'bg-cream/60'
            } ${shakeSlot === 'hero' ? 'animate-shake' : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="rush-hero" className="font-display text-2xl text-maroon">
                Hero (Starts with {currentCard.heroLetter})
              </label>
              {solvedSlots.hero && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-success-green text-off-white">
                  Solved!
                </span>
              )}
            </div>
            {solvedSlots.hero ? (
              <p className="font-bold text-lg text-maroon">{solvedSlots.hero}</p>
            ) : (
              <div className="flex gap-2">
                <input
                  id="rush-hero"
                  type="text"
                  value={heroInput}
                  onChange={(e) => setHeroInput(e.target.value)}
                  placeholder={`Hero starting with ${currentCard.heroLetter}...`}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border-2 border-maroon bg-off-white text-maroon font-medium"
                />
                <button type="submit" className="btn-poster-red px-5 text-lg">
                  Check
                </button>
              </div>
            )}
          </form>

          {/* Heroine Slot */}
          <form
            onSubmit={(e) => handleSlotSubmit('heroine', e)}
            className={`p-3.5 rounded-2xl border-[3px] border-maroon ${
              solvedSlots.heroine ? 'bg-success-green/15' : 'bg-cream/60'
            } ${shakeSlot === 'heroine' ? 'animate-shake' : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="rush-heroine" className="font-display text-2xl text-maroon">
                Heroine (Starts with {currentCard.heroineLetter})
              </label>
              {solvedSlots.heroine && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-success-green text-off-white">
                  Solved!
                </span>
              )}
            </div>
            {solvedSlots.heroine ? (
              <p className="font-bold text-lg text-maroon">{solvedSlots.heroine}</p>
            ) : (
              <div className="flex gap-2">
                <input
                  id="rush-heroine"
                  type="text"
                  value={heroineInput}
                  onChange={(e) => setHeroineInput(e.target.value)}
                  placeholder={`Heroine starting with ${currentCard.heroineLetter}...`}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border-2 border-maroon bg-off-white text-maroon font-medium"
                />
                <button type="submit" className="btn-poster-red px-5 text-lg">
                  Check
                </button>
              </div>
            )}
          </form>
        </div>

        <button type="button" onClick={handleSkipCard} className="btn-poster-cream w-full">
          Skip to Next Card
        </button>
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
            showDuration
            letterRushMinutes={letterRushMinutes}
            onChangeMinutes={onChangeMinutes}
          />
        </>
      )}
    </section>
  );
}
