import { describe, expect, it } from 'vitest';
import { mirrorOf } from './mirror.ts';

/** The sheet on ten windows: usual, small, smallest phone, three lying ones, two tablets, a wide and a very low one. */
const PLACES = [[411, 575, 24], [360, 353, 0], [320, 288, 0], [336, 379, 24], [316, 328, 24], [256, 352, 0], [458, 678, 24], [377, 674, 24], [700, 400, 0], [300, 240, 0]] as const;

describe('the dressing room mirror', () => {
  it.each(PLACES.flatMap(([w, h, safe]) => [1, 1.3, 1.6].map((letters) => [w, h, safe, letters] as [number, number, number, number])))('%i x %i, free below %i, letters %f: it fits and all its bulbs stand on its frame', (w, h, safe, letters) => {
    const m = mirrorOf({ w, h, safe, letters });
    expect(m.w).toBeLessThanOrEqual(w - 44);
    expect(Math.min(m.w, m.h)).toBeGreaterThanOrEqual(110);
    // Nothing has to be scrolled for where there is room for all of it.
    if (!m.tight) expect(66 + m.h + 12 + 48 * letters + 12 + (m.single ? 106 : 48) + 82 + safe).toBeLessThanOrEqual(h);
    for (const { x, y } of m.bulbs) {
      const inside = x > m.edge && x < m.w - m.edge && y > m.edge && y < m.h - m.edge;
      expect(inside || x < 8 || y < 8 || x > m.w - 8 || y > m.h - 8).toBe(false);
    }
    for (const [i, a] of m.bulbs.entries()) for (const b of m.bulbs.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(20);
  });
  it('lights from below to the top, both sides alike, the middle of the top last', () => {
    const { bulbs, steps, w } = mirrorOf({ w: 411, h: 575, safe: 24, letters: 1 });
    expect(steps).toBe(Math.max(...bulbs.map((b) => b.step)) + 1);
    for (const bulb of bulbs) expect(bulbs.some((b) => b.step === bulb.step && Math.abs(b.x - (w - bulb.x)) < 1 && b.y === bulb.y)).toBe(true);
    const side = bulbs.filter((b) => b.x < 20).sort((a, b) => b.y - a.y);
    expect(side.map((b) => b.step)).toEqual(side.map((_, i) => i));
    // The lower edge has bulbs as well, and all of them light with the first sound.
    const low = bulbs.filter((b) => b.y === side[0]!.y);
    expect(low.length).toBeGreaterThan(4);
    expect(new Set(low.map((b) => b.step))).toEqual(new Set([0]));
    expect(Math.abs(bulbs.find((b) => b.step === steps - 1)!.x - w / 2)).toBeLessThan(25);
  });
});
