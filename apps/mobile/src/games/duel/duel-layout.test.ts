import { describe, expect, it } from 'vitest';
import { ALPHABET, LANGS } from '@swm/shared/games/five-frames';
import type { Rect } from '../../layout/room-layout.ts';
import { tableFrame, type TableWindow } from '../table-layout.ts';
import { boardsGrid, duelNeeds, duelPlaces, keyPlaces, KEYS_OVER } from './duel-layout.ts';

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
const stageOf = (width: number, height: number, keep = false, part: Partial<TableWindow> = {}) => {
  const f = tableFrame({ width, height, insets: { top: 20, bottom: 0, left: 0, right: 0 }, keyboard: 0, textScale: 1, ...part }, { ...duelNeeds, keep });
  return { stage: f.stage, strip: f.strip };
};

describe('the places of a duel', () => {
  it('lie apart and inside on every window, for two people and for six', () => {
    // One list for all windows: an `expect` for each of a hundred thousand pairs takes seconds.
    const wrong: string[] = [];
    for (let width = 320; width <= 1400; width += 27) for (let height = 340; height <= 1400; height += 29) for (const textScale of [1, 1.5]) for (const keep of [false, true]) for (const others of [0, 1, 2, 5]) {
      // A phone never has the video beside this game.
      if (keep && (width < 600 || height < 480)) continue;
      if (height < 600 && width < 560) continue;
      if (height > 440 && height < 600) continue;
      const { stage } = stageOf(width, height, keep, { textScale });
      if (stage.h < 280) continue;
      const p = duelPlaces(stage, others);
      const check = (what: string, fine: boolean) => { if (!fine) wrong.push(`${what} ${JSON.stringify({ width, height, others, stage, p })}`); };
      const all = [...(others ? [p.others] : []), p.head, p.board, p.note, p.keys];
      all.forEach((a, i) => {
        check(`${i} inside`, a.w > 0 && a.h > 0 && inside(a, a === p.keys ? { ...stage, x: stage.x - KEYS_OVER, w: stage.w + 2 * KEYS_OVER } : stage));
        all.forEach((b, k) => { if (k > i) check(`${i} apart from ${k}`, !touch(a, b)); });
      });
      check('five by seven squares', p.board.w === p.cell * 5 && p.board.h === p.cell * 7);
      check('squares large enough', p.cell >= (height < 640 ? 25 : 30));
      check('keys high enough', p.keys.h / 3 >= 44);
      check('watching: inside', inside(p.watch.head, stage) && inside(p.watch.boards, stage));
      check('watching: apart', !touch(p.watch.head, p.watch.boards));
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });

  it('a small phone has squares of 38 and more, an ordinary one keeps the chat\'s row too', () => {
    const cell = (w: number, h: number, others: number) => { const s = stageOf(w, h); return [duelPlaces(s.stage, others).cell >= 38, s.strip !== null]; };
    expect(cell(375, 667, 1)).toEqual([true, false]);
    expect(cell(390, 844, 5)).toEqual([true, true]);
  });
});

describe('the keys', () => {
  it.each(LANGS)('%s: every letter once, enter and delete, side by side without a gap', (lang) => {
    for (const w of [296, 351, 366, 560]) {
      const place = { x: 12, y: 400, w, h: 150 };
      const keys = keyPlaces(place, lang);
      expect(keys.map((k) => k.key).filter((k) => k.length === 1).sort()).toEqual([...ALPHABET[lang]].sort());
      expect(keys.filter((k) => k.key.length > 1).map((k) => k.key)).toEqual(['enter', 'back']);
      keys.forEach((a, i) => { expect(inside(a.place, place)).toBe(true); for (const b of keys.slice(i + 1)) expect(touch(a.place, b.place)).toBe(false); });
      for (const { key, place: k } of keys) { expect(k.h).toBe(50); expect(k.w).toBeGreaterThanOrEqual(key.length > 1 ? 40 : 26); }
    }
  });
});

describe('all boards beside each other', () => {
  it('every number of boards fits, as large as it can', () => {
    for (const [w, h] of [[351, 400], [351, 250], [780, 300], [760, 700]] as const) for (let n = 1; n <= 6; n++) {
      const all = { x: 10, y: 20, w, h };
      const { cell, places } = boardsGrid(n, all);
      expect(places).toHaveLength(n);
      places.forEach((a, i) => { expect(inside(a, all), `${w} ${h} ${n}`).toBe(true); for (const b of places.slice(i + 1)) expect(touch(a, b)).toBe(false); });
      expect(cell).toBeGreaterThanOrEqual(h === 250 && n > 3 ? 9 : 14);
    }
    expect(boardsGrid(2, { x: 0, y: 0, w: 351, h: 420 }).cell).toBeGreaterThanOrEqual(32);
  });
});
