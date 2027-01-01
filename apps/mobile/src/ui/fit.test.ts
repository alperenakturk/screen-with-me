import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { en } from '../texts/en.ts';
import { tr } from '../texts/tr.ts';
import { buttonRow, dockLetter, titleSize, titleWide, titleWidth } from './fit.ts';
import { letters, LETTERS } from './looks.ts';
import { wear } from './theme.ts';

/** How far the letters of a font file reach, in parts of its size (`cmap` format 4 and `hmtx`). */
function reach(file: string): (word: string) => number {
  const b = readFileSync(fileURLToPath(new URL(`../../assets/fonts/${file}.ttf`, import.meta.url)));
  const table = (tag: string) => { for (let i = 0; i < b.readUInt16BE(4); i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === tag) return b.readUInt32BE(20 + i * 16); throw new Error(tag); };
  const [cmap, hmtx, em, last] = [table('cmap'), table('hmtx'), b.readUInt16BE(table('head') + 18), b.readUInt16BE(table('hhea') + 34) - 1];
  let o = 0;
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) { const at = cmap + b.readUInt32BE(cmap + 8 + i * 8); if (b.readUInt16BE(at) === 4) o = at; }
  const n = b.readUInt16BE(o + 6);
  const glyph = (c: number) => {
    for (let s = 0; s < n; s += 2) {
      if (c > b.readUInt16BE(o + 14 + s)) continue;
      const [from, delta, far] = [b.readUInt16BE(o + 16 + n + s), b.readUInt16BE(o + 16 + n * 2 + s), b.readUInt16BE(o + 16 + n * 3 + s)];
      if (c < from) return 0;
      return ((far ? b.readUInt16BE(o + 16 + n * 3 + s + far + (c - from) * 2) : c) + delta) & 0xffff;
    }
    return 0;
  };
  return (word) => [...word].reduce((sum, c) => sum + b.readUInt16BE(hmtx + Math.min(glyph(c.codePointAt(0)!), last) * 4) / em, 0);
}

afterEach(() => wear('own', 'own'));

describe('the words under the dock\'s drawings', () => {
  const DOCK = ['room.add', 'add.games', 'room.queue', 'room.invite', 'voice.talk', 'voice.on', 'voice.off', 'voice.hold', 'cam.word', 'room.leave'] as const;
  /** What a button of four has for its word in a window so wide. */
  const room = (window: number, buttons = 4) => (window - 32 - 8 * (buttons - 1)) / buttons - 8;
  it.each(LETTERS.filter((id) => id !== 'device'))('%s: every word has room, in both languages, on small and large phones', (id) => {
    wear('own', id);
    const wide = reach(letters[id].strong);
    for (const texts of [en, tr]) for (const window of [320, 360, 390, 430]) for (const scale of [1, 1.3, 2]) {
      const words = DOCK.map((key) => texts[key]);
      const letter = dockLetter(words, room(window), scale);
      expect(words.filter((word) => wide(word) * letter * Math.min(1.5, scale) > room(window))).toEqual([]);
    }
  });
  it('the same two words on the website and here do not make the row small', () => {
    for (const texts of [en, tr]) {
      const words = [texts['room.add'], texts['room.queue'], texts['room.invite'], texts['voice.talk']];
      expect(dockLetter(words, room(390), 1)).toBe(15);
      expect(dockLetter(words, room(360), 1)).toBeGreaterThanOrEqual(13);
    }
  });
});

describe('the three buttons beside each other at the foot of the first page', () => {
  const sets = [en, tr].flatMap((table) => [[table['home.new'], table['home.join'], table['home.shorts']], [table['home.join'], table['home.shorts'], table['first.what']]]);
  const GAPS = 2 * 12;

  it.each([320, 360, 390, 430].flatMap((window) => [1, 1.3, 1.6, 2].map((scale) => ({ window, scale }))))('no word is ever cut, on a phone $window wide with letters x $scale', ({ window, scale }) => {
    for (const words of LETTERS.filter((id) => id !== 'device')) {
      wear('own', words);
      const wide = reach(letters[words].bold);
      for (const labels of sets) {
        const { letter, widths } = buttonRow(labels, window - 44, scale);
        expect(widths.reduce((a, b) => a + b, GAPS), labels.join()).toBeLessThanOrEqual(window - 44 + 0.01);
        expect(letter * 17).toBeGreaterThanOrEqual(14);
        labels.forEach((label, i) => { for (const word of label.split(' ')) expect(wide(word) * 17 * letter + 20, `${word} in ${words}`).toBeLessThanOrEqual(widths[i]!); });
      }
    }
  });

  it('their letters follow the phone as far as there is room, and stand in one line where that fits', () => {
    const labels = [tr['home.new'], tr['home.join'], tr['home.shorts']];
    expect(buttonRow(labels, 360 - 44, 1).letter).toBe(1);
    // In one line on the phone most people have, in both languages.
    wear('own', 'own');
    for (const set of sets) expect(buttonRow(set, 360 - 44, 1).widths.every((width, i) => width >= titleWidth(set[i]!) * 17), set.join()).toBe(true);
    expect(buttonRow(labels, 360 - 44, 1).widths[1]!).toBeGreaterThan(titleWidth(labels[1]!) * 17);
    expect(buttonRow(labels, 800, 2).letter).toBe(1.6);
    expect(buttonRow(labels, 320 - 44, 2).letter).toBeGreaterThan(1);
  });
});

describe('titles in every font', () => {
  const words = [...new Set(`${Object.values(en).join(' ')} ${Object.values(tr).join(' ')}`.match(/[\p{L}’]{5,}/gu))];
  // The phone's own font is not a file of ours.
  it.each(LETTERS.filter((id) => id !== 'device'))('%s: no word of the app is wider than what is reckoned with', (id) => {
    wear('own', id);
    const wide = reach(letters[id].title);
    expect(words.length).toBeGreaterThan(1500);
    expect(words.filter((word) => wide(word) > titleWidth(word) * titleWide() * 1.015)).toEqual([]);
  });
  it('makes a title smaller where the letters are wider', () => {
    const own = titleSize('Lighthouse club', 172, how);
    wear('own', 'easy');
    expect(titleSize('Lighthouse club', 172, how)).toBeLessThan(own);
    expect(titleSize('Lighthouse club', 172, { ...how, wide: 1 })).toBe(own);
  });
});

const how = { most: 41, least: 18, lines: 3 };

describe('the size of a title', () => {
  it('is the biggest one that breaks between words only', () => {
    expect(titleSize('Friday crew', 172, how)).toBe(41);
    const long = titleSize('Lighthouse club', 172, how);
    expect(long).toBeLessThan(35);
    expect(long).toBeGreaterThan(24);
  });
  it('knows the real width of a word: "Saturday" on the ticket stays whole', () => {
    expect(titleSize('Saturday Station', 190, { most: 46, least: 22, lines: 3 })).toBeLessThanOrEqual(41);
    expect(titleSize('Saturday Station', 190, { most: 46, least: 22, lines: 3 })).toBeGreaterThan(38);
    expect(titleSize('Çağrı Şöleni', 190, how)).toBe(titleSize('Cagri Soleni', 190, how));
  });
  it('is no higher than its place', () => {
    expect(titleSize('Friday crew', 172, { ...how, high: 61 })).toBe(29);
    expect(titleSize('Friday crew', 172, { ...how, high: 200 })).toBe(41);
  });
  it('gets smaller for many words and never too small', () => {
    expect(titleSize('The Wednesday documentary club of our street', 172, how)).toBeLessThan(titleSize('The Wednesday club', 172, how));
    expect(titleSize('a'.repeat(40), 172, how)).toBe(18);
    expect(titleSize('', 172, how)).toBe(41);
  });
});
