/**
 * Utilities for TFIBANISA.in Multiplayer Rooms.
 * Uses deterministic seeded shuffling (mulberry32) so every player in a room
 * receives the exact same movie order without storing room questions in a database.
 */

export const ROOM_CAPACITIES = [7, 15];

// 32 uppercase alphanumeric characters excluding confusing 0, O, 1, I
export const ALLOWED_ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
export const LOBBY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const SCORE_THROTTLE_MS = 4000; // At most one score_update every 4 seconds
export const RESULTS_GRACE_MS = 5000; // Wait up to 5 seconds for missing final results

export const DEFAULT_ROOM_SETTINGS = {
  gameType: 'blanks', // 'blanks' | 'letter_rush' | 'song_rush'
  includeDevotional: false,
  letterRushMinutes: 5, // 5 | 10 | 15
  blanksCount: 10, // number of movies for Blanks
  songRushCount: 8, // number of movies for Song Rush
};

/**
 * Generate a 6-character room code using only unambiguous uppercase letters and digits.
 */
export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    const idx = Math.floor(Math.random() * ALLOWED_ROOM_CHARS.length);
    code += ALLOWED_ROOM_CHARS[idx];
  }
  return code;
}

/**
 * Normalize user-typed room codes (accepts "7K2Q9M", "tfi-7k2q9m", "TFI 7K2Q9M").
 */
export function normalizeRoomCode(input) {
  if (!input || typeof input !== 'string') return '';
  let cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.startsWith('TFI') && cleaned.length === ROOM_CODE_LENGTH + 3) {
    cleaned = cleaned.slice(3);
  }
  return cleaned;
}

/**
 * Check whether a normalized 6-character code uses only allowed characters.
 */
export function isValidRoomCode(code) {
  if (!code || typeof code !== 'string' || code.length !== ROOM_CODE_LENGTH) {
    return false;
  }
  for (const ch of code) {
    if (!ALLOWED_ROOM_CHARS.includes(ch)) {
      return false;
    }
  }
  return true;
}

/**
 * Format a 6-character code for display, e.g. TFI-7K2Q9M.
 */
export function formatRoomCode(code) {
  const clean = normalizeRoomCode(code);
  return clean ? `TFI-${clean}` : '';
}

/**
 * Mulberry32 fast deterministic 32-bit PRNG.
 * Given the same integer seed, every client produces the exact same sequence of floats.
 */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic Fisher-Yates shuffle using mulberry32(seed).
 * Does not mutate the original array.
 */
export function seededShuffle(items, seed) {
  const copy = [...items];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Prepare the exact same ordered movie list for every player in a room.
 * 1. Sort movies deterministically by `id` so browser/network row order never differs.
 * 2. Apply the shared devotional filter and game-specific eligibility filter.
 * 3. Shuffle with the host-broadcast `seed` using mulberry32.
 */
export function prepareRoomMovies(allMovies, settings, seed) {
  const sorted = [...(allMovies || [])].sort((a, b) =>
    String(a.id).localeCompare(String(b.id))
  );

  let eligible = settings.includeDevotional
    ? sorted
    : sorted.filter((m) => !m.is_devotional);

  if (settings.gameType === 'letter_rush') {
    eligible = eligible.filter(
      (m) => m.heroes?.length > 0 && m.heroines?.length > 0
    );
  } else if (settings.gameType === 'song_rush') {
    eligible = eligible.filter((m) => m.songs?.length >= 2);
  }

  return seededShuffle(eligible, seed);
}

/**
 * Start button is enabled ONLY when the connected player count equals the chosen capacity.
 */
export function canStartRoom(playerCount, capacity) {
  if (!ROOM_CAPACITIES.includes(Number(capacity))) return false;
  return Number(playerCount) === Number(capacity);
}

/**
 * Human-readable lobby status under the host Start button.
 */
export function getWaitingMessage(playerCount, capacity) {
  const remaining = Math.max(0, Number(capacity) - Number(playerCount));
  if (remaining === 0) {
    return 'Room is full! Ready to start!';
  }
  return `Waiting for ${remaining} more ${remaining === 1 ? 'player' : 'players'}`;
}

/**
 * Assign numeric suffixes ("Name 2", "Name 3") deterministically when players share a display name.
 * Expects players sorted in deterministic join order (joinedAt, playerId).
 */
export function deduplicateDisplayNames(players) {
  const counts = new Map();
  return players.map((player) => {
    const baseName = (player.rawName || player.name || 'Banisa').trim() || 'Banisa';
    const key = baseName.toLowerCase();
    const seen = (counts.get(key) || 0) + 1;
    counts.set(key, seen);
    const displayName = seen === 1 ? baseName : `${baseName} ${seen}`;
    return {
      ...player,
      rawName: baseName,
      name: displayName,
    };
  });
}

/**
 * Sort room results by score descending; break ties by earlier finish time.
 */
export function sortRoomResults(results) {
  return [...results].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aFinish = typeof a.finishedAtMs === 'number' ? a.finishedAtMs : Number.MAX_SAFE_INTEGER;
    const bFinish = typeof b.finishedAtMs === 'number' ? b.finishedAtMs : Number.MAX_SAFE_INTEGER;
    if (aFinish !== bFinish) return aFinish - bFinish;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

/**
 * Estimate maximum round duration (seconds) so Blanks/Song Rush rooms can auto-finish
 * if a disconnected or stalled player doesn't submit.
 */
export function getRoomRoundTimeoutSeconds(settings, movieCount) {
  if (settings.gameType === 'letter_rush') {
    return (Number(settings.letterRushMinutes) || 5) * 60;
  }
  if (settings.gameType === 'song_rush') {
    const count = Math.min(Number(settings.songRushCount) || 8, Math.max(1, movieCount));
    return count * 35 + 15;
  }
  const count = Math.min(Number(settings.blanksCount) || 10, Math.max(1, movieCount));
  return count * 90;
}
