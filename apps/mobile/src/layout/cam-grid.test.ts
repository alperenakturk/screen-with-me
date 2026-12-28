import { expect, it } from 'vitest';
import { bigIn, gridIn, gridOf, gridUpTo, spotsOf } from './cam-grid.ts';

it('the pictures stand so that each is as large as it can be', () => {
  expect(gridOf(2, 379, 188)).toMatchObject({ cols: 2, rows: 1 });
  expect(gridOf(3, 379, 188)).toMatchObject({ cols: 3, rows: 1 });
  expect(gridOf(4, 379, 288)).toMatchObject({ cols: 2, rows: 2 });
  expect(gridOf(4, 379, 120)).toMatchObject({ cols: 4, rows: 1 });
  // Beside the film of a lying phone they stand under each other.
  expect(gridOf(3, 100, 300)).toMatchObject({ cols: 1, rows: 3 });
});

it('no picture is a stripe, and where none has room there is none', () => {
  for (const n of [1, 2, 3, 4]) for (let w = 60; w <= 800; w += 37) for (let h = 40; h <= 700; h += 33) {
    const grid = gridOf(n, w, h);
    if (!grid) continue;
    expect(grid.cols * grid.rows, `${n} in ${w} x ${h}`).toBeGreaterThanOrEqual(n);
    expect(grid.w * grid.cols + 6 * (grid.cols - 1)).toBeLessThanOrEqual(w);
    expect(grid.h * grid.rows + 6 * (grid.rows - 1)).toBeLessThanOrEqual(h);
    expect(grid.w).toBeGreaterThanOrEqual(72);
    expect(grid.h).toBeGreaterThanOrEqual(64);
    expect(grid.w / grid.h).toBeLessThanOrEqual(1.78);
    expect(grid.w / grid.h).toBeGreaterThanOrEqual(0.56);
  }
  expect(gridOf(4, 60, 40)).toBeNull();
});

it('where not all have room, as many as fit are seen, at least two', () => {
  // Beside the film of a lying phone a fourth camera does not take the other three away.
  expect(gridOf(4, 116, 215)).toBeNull();
  expect(gridUpTo(4, 116, 215)).toMatchObject({ n: 3, cols: 1, rows: 3 });
  expect(gridUpTo(4, 379, 288)).toMatchObject({ n: 4, cols: 2, rows: 2 });
  expect(gridUpTo(1, 116, 215)).toMatchObject({ n: 1 });
  // One of four is nobody's evening together: then the faces stay.
  expect(gridUpTo(4, 116, 130)).toBeNull();
});

it('a place that begins at the edge of the window leaves a little air on both sides', () => {
  expect(gridIn(3, { x: 0, w: 96, h: 300 })).toMatchObject({ n: 3, cols: 1, w: 84 });
  expect(gridIn(3, { x: 20, w: 96, h: 300 })).toMatchObject({ w: 96 });
});

it('every picture has its spot: rows in the middle, the last row too', () => {
  const spots = spotsOf(gridOf(3, 379, 188)!, 3, { w: 379, h: 188 });
  expect(spots).toHaveLength(3);
  expect(new Set(spots.map((s) => s.y)).size).toBe(1);
  expect(spots[1]!.x - spots[0]!.x).toBe(spots[0]!.w + 6);
  const rows = spotsOf(gridOf(4, 379, 288)!, 3, { w: 379, h: 288 });
  expect(rows[2]!.y).toBe(rows[0]!.y + rows[0]!.h + 6);
  expect(rows[2]!.x).toBeGreaterThan(rows[0]!.x);
});

it('one large picture, the others small beside or under it', () => {
  // Under the film of an upright phone they stand in a column beside it.
  const [big, ...rest] = bigIn(4, { x: 16, w: 379, h: 300 })!;
  expect(big!.w).toBeGreaterThan(250);
  expect(big!.h).toBe(300);
  expect(rest).toHaveLength(3);
  for (const one of rest) expect(one.x).toBeGreaterThanOrEqual(big!.x + big!.w + 6);
  // In a narrow column they stand in a row under it.
  const [over, ...under] = bigIn(3, { x: 20, w: 240, h: 400 })!;
  expect(over!.w).toBe(240);
  for (const one of under) expect(one.y).toBeGreaterThanOrEqual(over!.y + over!.h + 6);
});

it('large is larger than in the row, nobody stands on anybody, and nothing leaves the place', () => {
  for (const n of [1, 2, 3, 4]) for (let w = 80; w <= 820; w += 37) for (let h = 60; h <= 700; h += 33) {
    const place = { x: 20, w, h };
    const spots = bigIn(n, place);
    if (!spots) continue;
    const said = `${n} in ${w} x ${h}`;
    const [big, ...rest] = spots;
    const even = gridIn(n, place)!;
    expect(Math.min(big!.w, big!.h), said).toBeGreaterThan(Math.min(even.w, even.h));
    expect(rest.length, said).toBeGreaterThanOrEqual(Math.min(n - 1, 1));
    for (const s of spots) {
      expect(s.x >= 0 && s.y >= 0 && s.x + s.w <= w && s.y + s.h <= h, said).toBe(true);
      expect(s.w >= 72 && s.h >= 64, said).toBe(true);
      expect(s.w / s.h, said).toBeLessThanOrEqual(1.78);
      expect(s.w / s.h, said).toBeGreaterThanOrEqual(0.56);
    }
    for (const a of spots) for (const b of spots) if (a !== b) expect(a.x + a.w + 6 <= b.x || b.x + b.w + 6 <= a.x || a.y + a.h + 6 <= b.y || b.y + b.h + 6 <= a.y, said).toBe(true);
  }
  // Where it could not be larger than it is, there is no large one.
  expect(bigIn(1, { x: 20, w: 379, h: 188 })).toBeNull();
  expect(bigIn(4, { x: 20, w: 116, h: 130 })).toBeNull();
});
