import { describe, expect, it } from 'vitest';
import { FRAME_H, FRAME_W, photoLayout } from './recap-photo.ts';
import { plaqueSize, plaqueWide, premiere, premiereText, type PhotoWords } from './recap-photo-art.ts';

const words: PhotoWords = {
  room: 'Friday crew', remembers: 'Moviemigo remembers…', date: '28 December 2026', together: '2 h 5 min together', watched: 'We watched “Night Train”',
  short: '', admit: 'ADMIT ALL', oneNight: 'ONE NIGHT ONLY', best: '', also: '', at: new Date(2026, 11, 28, 21).getTime(),
};
const names = ['Alex', 'Sam', 'Kim', 'Maya', 'Jo', 'Robin', 'Kai', 'Noor', 'Taylor', 'Max', 'Rio', 'Ash'];

describe('Premiere, as plain data', () => {
  for (const n of [1, 2, 4, 5, 12]) {
    const spots = photoLayout('premiere', n);
    const plaques = spots.map((s, i) => plaqueWide(s.size, names[i]!.length * 0.6 * plaqueSize(s.size)));
    it(`${n}: every colour and shape it points to is in the same drawing`, () => {
      const { base, top } = premiere(spots, plaques);
      const all = base + top;
      const made = new Set([...all.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
      const used = [...all.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]!);
      expect(used.length).toBeGreaterThan(5);
      expect(used.filter((id) => !made.has(id))).toEqual([]);
      expect(all).not.toMatch(/NaN|undefined|Infinity/);
      // The app draws the two halves as two pictures.
      for (const half of [base, top]) {
        const own = new Set([...half.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
        expect([...half.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]!).filter((id) => !own.has(id))).toEqual([]);
      }
    });
    it(`${n}: every name stands once, on its own plaque, and all words lie in the frame`, () => {
      const lines = premiereText(spots, names, plaques, words);
      for (const [i, spot] of spots.entries()) {
        const mine = lines.filter((l) => l.s === names[i]);
        expect(mine).toHaveLength(1);
        expect(mine[0]).toMatchObject({ x: spot.cx, anchor: 'middle' });
        expect(mine[0]!.max!).toBeLessThan(plaques[i]!);
      }
      for (const l of lines) {
        expect(l.x).toBeGreaterThan(0);
        expect(l.x).toBeLessThan(FRAME_W);
        expect(l.y).toBeGreaterThan(0);
        expect(l.y).toBeLessThan(FRAME_H);
      }
      expect(lines.map((l) => l.s)).toEqual(expect.arrayContaining(['MOVIEMIGO REMEMBERS…', 'Friday crew', '’26 12 28', 'ADMIT ALL']));
    });
  }
});
