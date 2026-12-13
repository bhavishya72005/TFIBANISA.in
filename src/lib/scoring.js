/**
 * Scoring helpers for all three TFIBANISA.in games.
 * Matches server-side validation caps in supabase/schema.sql.
 */

export const GAME_CONFIG = {
  blanks: {
    id: 'blanks',
    name: 'Blanks',
    subtitle: 'Fill the missing letters before your 3 reels burn out!',
    totalMovies: 10,
    maxLives: 3,
    maxScore: 1300,
  },
  letter_rush: {
    id: 'letter_rush',
    name: 'Letter Rush',
    subtitle: 'Movie, Hero & Heroine from just their first letters!',
    durationsMinutes: [5, 10, 15],
    defaultMinutes: 5,
    maxScore: 15000,
  },
  song_rush: {
    id: 'song_rush',
    name: 'Song Rush',
    subtitle: 'Name 2 hit songs from the movie in 30 seconds flat!',
    totalMovies: 8,
    secondsPerMovie: 60,
    maxScore: 1360,
  },
};

/**
 * Game 1 (Blanks):
 * 100 base points, -15 per wrong guess, -20 per hint used,
 * plus up to 30 speed bonus for completing quickly (<= 60s). Minimum 0.
 */
export function calculateBlanksScore({ wrongCount, hintsUsed, elapsedMs, solved }) {
  if (!solved) return 0;
  const elapsedSeconds = Math.max(0, elapsedMs / 1000);
  // Full 30 speed bonus under 10s, tapering down to 0 at 70s
  const speedBonus = Math.max(0, Math.min(30, Math.round(30 * (1 - Math.max(0, elapsedSeconds - 10) / 60))));
  const raw = 100 - wrongCount * 15 - hintsUsed * 20 + speedBonus;
  return Math.max(0, raw);
}

/**
 * Game 2 (Letter Rush):
 * 10 points per correct slot, +10 bonus if all 3 slots on a card are correct,
 * plus a small streak bonus (2 pts per consecutive completed card with all 3 right, capped at 10).
 */
export function calculateLetterRushCardBonus({ slotsCorrect, streak }) {
  if (slotsCorrect < 3) return { allThreeBonus: 0, streakBonus: 0 };
  const allThreeBonus = 10;
  const streakBonus = Math.min(10, Math.max(0, streak - 1) * 2);
  return { allThreeBonus, streakBonus };
}

/**
 * Game 3 (Song Rush):
 * 50 points per correct song + speed bonus (up to 25 per song, decreasing across 30s).
 * +20 bonus when both songs are guessed for a movie.
 */
export function calculateSongGuessPoints({ remainingSeconds, totalSeconds = 30 }) {
  const ratio = Math.max(0, Math.min(1, remainingSeconds / totalSeconds));
  const speedBonus = Math.round(25 * ratio);
  return 50 + speedBonus;
}

export const SONG_RUSH_BOTH_BONUS = 20;
