import { supabase, isSupabaseConfigured, getFriendlyErrorMessage } from './supabase.js';
import { prepareCandidates, normalizeText } from './matcher.js';

/**
 * In-memory cache per page visit so answer checking runs locally and instantly.
 */
let memoryCache = null;
let inflightPromise = null;

function buildDataset(moviesRaw, peopleRaw, songsRaw) {
  const peopleById = new Map();
  const preparedPeople = (peopleRaw || []).map((person) => {
    const item = {
      ...person,
      preparedCandidates: prepareCandidates(person.name, person.aliases || []),
      firstLetter: (person.name || '').trim().charAt(0).toUpperCase(),
    };
    peopleById.set(item.id, item);
    return item;
  });

  const songsByMovieId = new Map();
  for (const song of songsRaw || []) {
    const preparedSong = {
      ...song,
      preparedCandidates: prepareCandidates(song.title, song.aliases || []),
    };
    if (!songsByMovieId.has(song.movie_id)) {
      songsByMovieId.set(song.movie_id, []);
    }
    songsByMovieId.get(song.movie_id).push(preparedSong);
  }

  const preparedMovies = (moviesRaw || []).map((movie) => {
    const heroes = (movie.hero_ids || []).map((id) => peopleById.get(id)).filter(Boolean);
    const heroines = (movie.heroine_ids || []).map((id) => peopleById.get(id)).filter(Boolean);
    const songs = songsByMovieId.get(movie.id) || [];
    const cleanTitle = (movie.title || '').trim();
    const firstLetter = cleanTitle.replace(/[^a-zA-Z0-9]/g, '').charAt(0).toUpperCase();

    return {
      ...movie,
      heroes,
      heroines,
      songs,
      firstLetter,
      normTitle: normalizeText(cleanTitle),
      preparedCandidates: prepareCandidates(cleanTitle, movie.aliases || []),
    };
  });

  return {
    movies: preparedMovies,
    people: preparedPeople,
    peopleById,
    songsByMovieId,
    loadedAt: Date.now(),
  };
}

/**
 * Load active movies, people, and songs from Supabase once per visit.
 * Pass { forceRefresh: true } to explicitly refresh from Supabase.
 */
export async function loadGameData({ forceRefresh = false } = {}) {
  if (!isSupabaseConfigured) {
    throw new Error(getFriendlyErrorMessage());
  }

  if (memoryCache && !forceRefresh) {
    return memoryCache;
  }

  if (inflightPromise && !forceRefresh) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      const [moviesRes, peopleRes, songsRes] = await Promise.all([
        supabase
          .from('movies')
          .select('id, title, aliases, year, hero_ids, heroine_ids, genre, is_devotional, difficulty, hint1, hint2, active')
          .eq('active', true),
        supabase.from('people').select('id, name, aliases, role'),
        supabase.from('songs').select('id, movie_id, title, aliases'),
      ]);

      if (moviesRes.error) throw moviesRes.error;
      if (peopleRes.error) throw peopleRes.error;
      if (songsRes.error) throw songsRes.error;

      memoryCache = buildDataset(moviesRes.data, peopleRes.data, songsRes.data);
      return memoryCache;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export function clearGameDataCache() {
  memoryCache = null;
}

/**
 * Filter movies by the devotional toggle and shuffle using Fisher-Yates.
 */
export function getFilteredMovies(movies, includeDevotional) {
  const pool = includeDevotional
    ? [...movies]
    : movies.filter((m) => !m.is_devotional);

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool;
}

/**
 * Submit a completed game session via the secure Postgres RPC.
 * Never writes points directly to profiles from the client.
 */
export async function submitGameResult({
  gameType,
  durationSeconds,
  includeDevotional,
  score,
  answers = [],
}) {
  if (!isSupabaseConfigured) return { saved: false, reason: 'unconfigured' };

  const { data, error } = await supabase.rpc('submit_game_result', {
    game_type: gameType,
    duration_seconds: Math.max(0, Math.round(durationSeconds || 0)),
    include_devotional: Boolean(includeDevotional),
    score: Math.max(0, Math.round(score || 0)),
    answers,
  });

  if (error) {
    throw error;
  }

  return { saved: true, result: data };
}

/**
 * Submit a "Report my answer" row so the admin can review missing aliases.
 */
export async function reportMissingAnswer({ userId = null, gameType, answerGiven, movieId = null, note = '' }) {
  if (!isSupabaseConfigured) {
    throw new Error(getFriendlyErrorMessage());
  }

  const { error } = await supabase.from('reports').insert({
    user_id: userId,
    game_type: gameType,
    answer_given: (answerGiven || '').slice(0, 200),
    movie_id: movieId,
    note: (note || '').slice(0, 500),
  });

  if (error) throw error;
}
