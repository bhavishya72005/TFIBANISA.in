import { describe, it, expect } from 'vitest';
import {
  normalizeText,
  prepareCandidates,
  matchesAnswer,
  findMatchingEntry,
} from './matcher.js';

describe('matcher.js', () => {
  const pushpaCandidates = prepareCandidates('Pushpa: The Rise', [
    'Pushpa',
    'Pushpa 1',
    'Pushpa Part 1',
    'Pushpa The Rise',
  ]);

  it('matches exact and normalized Pushpa 1 variants', () => {
    expect(matchesAnswer('Pushpa 1', pushpaCandidates)).toBe(true);
    expect(matchesAnswer('pushpa one', pushpaCandidates)).toBe(true);
    expect(matchesAnswer('Pushpa part 1', pushpaCandidates)).toBe(true);
    expect(matchesAnswer('pushpaa 1', pushpaCandidates)).toBe(true);
    expect(matchesAnswer('pusphpa 1', pushpaCandidates)).toBe(true);
    expect(matchesAnswer('Pushpa: The Rise', pushpaCandidates)).toBe(true);
    expect(matchesAnswer('Pushpa', pushpaCandidates)).toBe(true);
  });

  it('rejects Pushpa 2 for Pushpa: The Rise', () => {
    expect(matchesAnswer('Pushpa 2', pushpaCandidates)).toBe(false);
    expect(matchesAnswer('Pushpa part two', pushpaCandidates)).toBe(false);
    expect(matchesAnswer('Pushpa chapter 2', pushpaCandidates)).toBe(false);
  });

  it('handles Telugu spelling equivalents (ee->i, oo->u, w->v, bh/dh/kh/gh, repeated letters)', () => {
    expect(normalizeText('Baahubali')).toBe('bahubali');
    expect(normalizeText('Bhoomika')).toBe('bumika');
    expect(normalizeText('Seetha Ramam')).toBe('sitaramam');
    expect(normalizeText('Waarisudu')).toBe('varisudu');
    expect(normalizeText('Khaidi No 150')).toBe('kaidino150');
    expect(normalizeText('Gharshana')).toBe('garshana');
    expect(normalizeText('Dhee')).toBe('di');

    const baahubali = prepareCandidates('Baahubali: The Beginning', [
      'Bahubali',
      'Baahubali 1',
      'Bahubali Part One',
    ]);
    expect(matchesAnswer('Bahubali', baahubali)).toBe(true);
    expect(matchesAnswer('Baahubali part 1', baahubali)).toBe(true);
    expect(matchesAnswer('Bahubali 2', baahubali)).toBe(false);
  });

  it('does not allow typos on very short names (< 5 chars)', () => {
    const rrr = prepareCandidates('RRR', ['Roudram Ranam Rudhiram']);
    expect(matchesAnswer('RRR', rrr)).toBe(true);
    expect(matchesAnswer('RRT', rrr)).toBe(false);

    const eega = prepareCandidates('Eega', ['Ega']);
    expect(matchesAnswer('Eega', eega)).toBe(true);
    expect(matchesAnswer('Ega', eega)).toBe(true);
    expect(matchesAnswer('Eego', eega)).toBe(false);
  });

  it('allows bounded typos on longer titles', () => {
    const magadheera = prepareCandidates('Magadheera', []);
    // "magadira" is exact after dh->d, ee->i; "magadiraa" collapses aa->a
    expect(matchesAnswer('Magadira', magadheera)).toBe(true);
    // "magaderu" -> 1 typo from magadira (length 8 => 1 typo allowed)
    expect(matchesAnswer('Magaderu', magadheera)).toBe(false);
    expect(matchesAnswer('Magadiraa', magadheera)).toBe(true);
    expect(matchesAnswer('MagadiraX', magadheera)).toBe(true);
  });

  it('finds matching song entry from a movie song list', () => {
    const songs = [
      { id: '1', title: 'Srivalli', aliases: ['Srivali'] },
      { id: '2', title: 'Oo Antava Oo Oo Antava', aliases: ['Oo Antava', 'U Antava'] },
    ];
    expect(findMatchingEntry('srivali', songs)?.id).toBe('1');
    expect(findMatchingEntry('u antava', songs)?.id).toBe('2');
    expect(findMatchingEntry('Naatu Naatu', songs)).toBeNull();
  });
});
