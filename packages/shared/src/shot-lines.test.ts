import { describe, expect, it } from 'vitest';
import { cleanPiece, isAppNoise, songLines, twoSizes, type ShotPiece } from './shot-lines.ts';
import { SHOT_EXPECTED as expected, SHOT_PIECES as fixtures } from './shot-lines.fixtures.ts';

// The reader's real output for the synthetic screenshots in scripts/harness/ocr-list (made-up songs; phone dark /
// light, a video-music app, a computer table; English and Turkish app language).
describe('songLines on the sample screenshots', () => {
  for (const [name, pieces] of Object.entries(fixtures)) {
    it(`${name}: one line per song, ≥ 90 % exactly right, nothing from the header or other columns`, () => {
      const want = expected[name]!;
      const lines = songLines(pieces);
      expect(lines).toHaveLength(want.length);
      const right = want.filter((line) => lines.includes(line)).length;
      expect(right / want.length).toBeGreaterThanOrEqual(0.9);
    });
  }
});

describe('cleanPiece', () => {
  it.each([
    ['1 Night Drive', 'Night Drive'],
    ['01. Night Drive', 'Night Drive'],
    ['Night Drive 3:21', 'Night Drive'],
    ['E Mavi Kuşlar', 'Mavi Kuşlar'],
    ['Song • Alex Rivers • 3:21', 'Alex Rivers'],
    ['Song * Alex Rivers e 3:21', 'Alex Rivers'],
    ['Şarkı • Deniz Şahin • 2:00', 'Deniz Şahin'],
    ['Letters | Never Sent', 'Letters I Never Sent'],
    ['Alex Rivers • Night Drive (Live)', 'Alex Rivers • Night Drive (Live)'],
    ['Count the Stars.', 'Count the Stars'],
    ['Mr.', 'Mr.'],
    ['⋯', ''],
    ['» Play', 'Play'],
  ])('%s → %s', (raw, clean) => expect(cleanPiece(raw)).toBe(clean));
});

describe('twoSizes', () => {
  it('splits short and long steps', () => expect(twoSizes([20, 32, 21, 31, 12, 38, 14, 40])).toBeGreaterThan(21));
  it('a one-line list has one size', () => expect(twoSizes([30, 31, 29, 30, 32])).toBe(0));
  it('one step is not a list', () => expect(twoSizes([30])).toBe(0));
});

describe('songLines', () => {
  const at = (text: string, y: number, x = 100, h = 20): ShotPiece => ({ text, conf: 90, x0: x, y0: y, x1: x + 200, y1: y + h });
  it('a one-line list stays one song per line', () => {
    expect(songLines([at('Alex Rivers - Night Drive', 0), at('Mira Stone - Count the Stars', 40), at('Lena Park - Paper Planes', 80)])).toEqual([
      'Alex Rivers - Night Drive',
      'Mira Stone - Count the Stars',
      'Lena Park - Paper Planes',
    ]);
  });
  it('drops unsure pieces, numbers and times, and repeats', () => {
    const pieces = [at('Night Drive', 0), at('Alex Rivers', 25, 100, 16), at('3:21', 0, 600), { ...at('x7#k', 60), conf: 20 }, at('Night Drive', 70), at('Alex Rivers', 95, 100, 16), at('Paper Planes', 140), at('Lena Park', 165, 100, 16)];
    expect(songLines(pieces)).toEqual(['Alex Rivers – Night Drive', 'Lena Park – Paper Planes']);
  });
  it('nothing readable gives nothing', () => expect(songLines([])).toEqual([]));
});

describe('app noise and "no song list" (owner, 6 Dec 2026)', () => {
  const at = (text: string, y: number, x = 100, h = 20): ShotPiece => ({ text, conf: 90, x0: x, y0: y, x1: x + 200, y1: y + h });
  it.each(['Spotify', 'Liked Songs', 'Beğenilen Şarkılar', 'Shuffle', 'Karıştır', '1,234,567', '1,234,567 plays', '12 songs, 38 min', '2 hr 5 min', '3,4M aylık dinleyici', 'See all', 'Çalma listesi'])('%s is the app, not a song', (text) =>
    expect(isAppNoise(text)).toBe(true),
  );
  it.each(['Night Drive', 'Alex Rivers', 'Home Again', 'Blue Harbor – Slow Motion Summer', '7 Years'])('%s can be a song', (text) => expect(isAppNoise(text)).toBe(false));
  it('the app\'s words in the song column are dropped, songs kept', () => {
    const pieces = [at('Liked Songs', 0, 100, 30), at('1,234 plays', 40), at('Night Drive', 100), at('Alex Rivers', 125, 100, 16), at('Paper Planes', 170), at('Lena Park', 195, 100, 16), at('Shuffle', 240)];
    expect(songLines(pieces)).toEqual(['Alex Rivers – Night Drive', 'Lena Park – Paper Planes']);
  });
  it('one song-like line is not a list: nothing', () => expect(songLines([at('Good morning everyone', 0), at('3:45', 40)])).toEqual([]));
  it('a long hostile text cleans in linear time', () => {
    const started = performance.now();
    for (const raw of [' '.repeat(50000) + 'x', 'a' + '.'.repeat(50000) + 'b', '1 '.repeat(25000), '|'.repeat(50000), '•'.repeat(50000) + ':']) cleanPiece(raw);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
