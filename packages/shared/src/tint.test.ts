import { describe, expect, it } from 'vitest';
import { pickTint, TINTS } from './tint.ts';

describe('a colour for everybody', () => {
  it('gives everybody one that nobody here has, as long as there is one', () => {
    const here: number[] = [];
    for (let i = 0; i < TINTS; i++) here.push(pickTint(here, i));
    expect(new Set(here).size).toBe(TINTS);
    for (const tint of here) expect(Number.isInteger(tint) && tint >= 0 && tint < TINTS).toBe(true);
  });

  it('gives a free one again when somebody has left', () => {
    expect(pickTint([0, 1, 3, 4, 5, 6, 7], 8)).toBe(2);
  });

  it('goes on in turn, so a newcomer does not look like whoever just left', () => {
    expect(pickTint([0], 2)).toBe(2);
    expect(pickTint([], 5)).toBe(5);
    expect(pickTint([], TINTS + 1)).toBe(1);
  });

  it('in a full room it takes the one the fewest have', () => {
    const full = [0, 1, 2, 3, 4, 5, 6, 7];
    expect(pickTint([...full, 0, 1, 2], 11)).toBe(3);
    expect(pickTint([...full, ...full], 16)).toBe(0);
  });
});
