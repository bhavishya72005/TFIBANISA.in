import { describe, it, expect } from 'vitest';
import {
  ALLOWED_ROOM_CHARS,
  ROOM_CODE_LENGTH,
  generateRoomCode,
  normalizeRoomCode,
  isValidRoomCode,
  seededShuffle,
  canStartRoom,
  getWaitingMessage,
  deduplicateDisplayNames,
  sortRoomResults,
} from './rooms.js';

describe('rooms.js', () => {
  describe('room code generator', () => {
    it('generates 6-character codes with only allowed characters (no 0, O, 1, I)', () => {
      for (let i = 0; i < 100; i += 1) {
        const code = generateRoomCode();
        expect(code).toHaveLength(ROOM_CODE_LENGTH);
        expect(isValidRoomCode(code)).toBe(true);
        expect(code).not.toMatch(/[0O1I]/);
        for (const ch of code) {
          expect(ALLOWED_ROOM_CHARS.includes(ch)).toBe(true);
        }
      }
    });

    it('normalizes user-entered codes with or without TFI- prefix', () => {
      expect(normalizeRoomCode('tfi-7k2q9m')).toBe('7K2Q9M');
      expect(normalizeRoomCode(' 7k2q9m ')).toBe('7K2Q9M');
      expect(isValidRoomCode(normalizeRoomCode('TFI-7K2Q9M'))).toBe(true);
      expect(isValidRoomCode('TFI0OI')).toBe(false);
    });
  });

  describe('seededShuffle', () => {
    const movies = ['Pushpa', 'Baahubali', 'RRR', 'Magadheera', 'Pokiri', 'Eega', 'Arjun Reddy'];

    it('produces the exact same order for the same seed', () => {
      const first = seededShuffle(movies, 424242);
      const second = seededShuffle(movies, 424242);
      expect(first).toEqual(second);
      expect(first).toHaveLength(movies.length);
      expect([...first].sort()).toEqual([...movies].sort());
    });

    it('produces different orders for different seeds and does not mutate input', () => {
      const original = [...movies];
      const orderA = seededShuffle(movies, 1001);
      const orderB = seededShuffle(movies, 9999);
      expect(movies).toEqual(original);
      expect(orderA).not.toEqual(orderB);
    });
  });

  describe('canStartRoom (Start-enabled logic)', () => {
    it('enables Start ONLY when players === capacity (7 or 15)', () => {
      expect(canStartRoom(0, 7)).toBe(false);
      expect(canStartRoom(6, 7)).toBe(false);
      expect(canStartRoom(7, 7)).toBe(true);
      expect(canStartRoom(8, 7)).toBe(false);

      expect(canStartRoom(14, 15)).toBe(false);
      expect(canStartRoom(15, 15)).toBe(true);
      expect(canStartRoom(16, 15)).toBe(false);

      // Disallow invalid capacities
      expect(canStartRoom(5, 5)).toBe(false);
      expect(canStartRoom(10, 10)).toBe(false);
    });

    it('formats waiting messages accurately', () => {
      expect(getWaitingMessage(5, 7)).toBe('Waiting for 2 more players');
      expect(getWaitingMessage(6, 7)).toBe('Waiting for 1 more player');
      expect(getWaitingMessage(7, 7)).toBe('Room is full! Ready to start!');
    });
  });

  describe('duplicate display names & results sorting', () => {
    it('appends numbers to duplicate display names', () => {
      const out = deduplicateDisplayNames([
        { playerId: 'a', rawName: 'Bunny' },
        { playerId: 'b', rawName: 'Bunny' },
        { playerId: 'c', rawName: 'Tarak' },
        { playerId: 'd', rawName: 'bunny' },
      ]);
      expect(out.map((p) => p.name)).toEqual(['Bunny', 'Bunny 2', 'Tarak', 'bunny 3']);
    });

    it('sorts by score desc and breaks ties by earlier finish time', () => {
      const sorted = sortRoomResults([
        { playerId: '1', name: 'Slow Tie', score: 300, finishedAtMs: 5000 },
        { playerId: '2', name: 'Winner', score: 450, finishedAtMs: 8000 },
        { playerId: '3', name: 'Fast Tie', score: 300, finishedAtMs: 3000 },
      ]);
      expect(sorted.map((r) => r.name)).toEqual(['Winner', 'Fast Tie', 'Slow Tie']);
    });
  });
});
