import { describe, expect, it } from 'vitest';
import { moved, placeOf, shiftOf } from './order.ts';

describe('the order of the queue by hand', () => {
  const heights = [64, 64, 100, 64];

  it('a row lands where more than half of the next one is behind it', () => {
    expect(placeOf(heights, 0, 0, 8)).toBe(0);
    expect(placeOf(heights, 0, 35, 8)).toBe(0);
    expect(placeOf(heights, 0, 37, 8)).toBe(1);
    // The third one is taller: half of it is further away.
    expect(placeOf(heights, 0, 72 + 50, 8)).toBe(1);
    expect(placeOf(heights, 0, 72 + 55, 8)).toBe(2);
    expect(placeOf(heights, 3, -53, 8)).toBe(3);
    expect(placeOf(heights, 3, -55, 8)).toBe(2);
  });

  it('never leaves the list, however far the finger goes', () => {
    expect(placeOf(heights, 1, 5000, 8)).toBe(3);
    expect(placeOf(heights, 1, -5000, 8)).toBe(0);
    expect(placeOf([64], 0, 300, 8)).toBe(0);
  });

  it('the rows between give way by the height of the one that moves, the others stay', () => {
    expect([0, 1, 2, 3].map((i) => shiftOf(heights, 1, 3, i, 8))).toEqual([0, 100 + 64 + 16, -72, -72]);
    expect([0, 1, 2, 3].map((i) => shiftOf(heights, 2, 0, i, 8))).toEqual([108, 108, -(64 + 64 + 16), 0]);
    expect([0, 1, 2, 3].map((i) => shiftOf(heights, 2, 2, i, 8))).toEqual([0, 0, 0, 0]);
  });

  it('puts the list in its new order', () => {
    expect(moved(['a', 'b', 'c', 'd'], 1, 3)).toEqual(['a', 'c', 'd', 'b']);
    expect(moved(['a', 'b', 'c', 'd'], 2, 0)).toEqual(['c', 'a', 'b', 'd']);
    expect(moved(['a', 'b'], 0, 0)).toEqual(['a', 'b']);
  });
});
