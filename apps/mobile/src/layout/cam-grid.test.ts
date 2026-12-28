import { expect, it } from 'vitest';
import { gridIn, gridOf, gridUpTo } from './cam-grid.ts';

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
