/**
 * Local fuzzy answer matching for TFIBANISA.in.
 * Designed to handle Telugu-to-English transliteration quirks, spacing,
 * part/chapter words, number words, and minor typos with zero AI/API calls.
 */

const NUMBER_WORDS = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
};

/**
 * Normalize a movie title, person name, song title, or player guess.
 * Steps:
 * 1. Lowercase, trim, and replace punctuation with spaces.
 * 2. Remove the words "part" and "chapter"; convert number words to digits.
 * 3. Apply Telugu phonetic equivalents (ee->i, oo->u, w->v, bh/dh/kh/gh->b/d/k/g)
 *    and collapse repeated letters (aa->a).
 * 4. Remove all spaces.
 */
export function normalizeText(value) {
  if (!value || typeof value !== 'string') return '';

  // 1. Lowercase, trim, replace punctuation/non-alphanumeric with spaces
  const cleaned = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, ' ');

  // 2. Remove "part" & "chapter", convert number words to digits
  const tokens = cleaned
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => token !== 'part' && token !== 'chapter')
    .map((token) => (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, token) ? NUMBER_WORDS[token] : token));

  // 3. Telugu spelling equivalents, then collapse consecutive identical letters
  const phonetic = tokens
    .join(' ')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/w/g, 'v')
    .replace(/bh/g, 'b')
    .replace(/dh/g, 'd')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/([a-z])\1+/g, '$1');

  // 4. Remove all spaces
  return phonetic.replace(/\s+/g, '');
}

/**
 * Extract digits in order so numbered sequels (e.g. "Pushpa 1" vs "Pushpa 2")
 * can never cross-match.
 */
export function extractDigits(normalizedValue) {
  if (!normalizedValue) return '';
  return normalizedValue.replace(/\D/g, '');
}

/**
 * Compute Levenshtein edit distance between two strings.
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  let prev = new Array(lenB + 1);
  let curr = new Array(lenB + 1);

  for (let j = 0; j <= lenB; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1, // deletion
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost // substitution
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[lenB];
}

/**
 * Pre-normalize a primary title/name and its aliases once on load.
 */
export function prepareCandidates(primary, aliases = []) {
  const rawList = [primary, ...(Array.isArray(aliases) ? aliases : [])].filter(
    (s) => typeof s === 'string' && s.trim().length > 0
  );

  const seen = new Set();
  const prepared = [];

  for (const raw of rawList) {
    const norm = normalizeText(raw);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    prepared.push({
      raw,
      norm,
      digits: extractDigits(norm),
    });
  }

  return prepared;
}

/**
 * Check if a player input matches a pre-normalized list or (primary, aliases).
 * Comparison order:
 * 1. Exact match against normalized title or any alias.
 * 2. Digits found in both strings must be identical.
 * 3. Levenshtein distance <= min(3, floor(length / 5)). Very short names allow 0 typos.
 */
export function matchesAnswer(input, targetOrPrepared, aliases = []) {
  const normInput = normalizeText(input);
  if (!normInput) return false;

  const inputDigits = extractDigits(normInput);
  const candidates = Array.isArray(targetOrPrepared)
    ? targetOrPrepared
    : prepareCandidates(targetOrPrepared, aliases);

  for (const candidate of candidates) {
    if (normInput === candidate.norm) {
      return true;
    }
  }

  for (const candidate of candidates) {
    // Sequel / number guard: digits must match identically
    if (inputDigits !== candidate.digits) {
      continue;
    }

    const baseLength = Math.min(normInput.length, candidate.norm.length);
    const allowedDistance = Math.min(3, Math.floor(baseLength / 5));

    if (allowedDistance === 0) {
      continue;
    }

    if (Math.abs(normInput.length - candidate.norm.length) > allowedDistance) {
      continue;
    }

    if (levenshtein(normInput, candidate.norm) <= allowedDistance) {
      return true;
    }
  }

  return false;
}

/**
 * Return the first matching item from a list of items that carry `preparedCandidates`
 * (or `title`/`name` + `aliases`).
 */
export function findMatchingEntry(input, entries) {
  if (!input || !Array.isArray(entries)) return null;
  for (const entry of entries) {
    const candidates =
      entry.preparedCandidates ||
      prepareCandidates(entry.title || entry.name || '', entry.aliases || []);
    if (matchesAnswer(input, candidates)) {
      return entry;
    }
  }
  return null;
}
