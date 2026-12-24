import { describe, expect, it } from 'vitest';
import { aim, REACH } from './aim.ts';

const places = [{ id: 7, x: 100, y: 100 }, { id: 8, x: 140, y: 100 }, { id: 20, x: 300, y: 300 }];

describe('what a touch means', () => {
  it('is the nearest usable place', () => {
    expect(aim(places, 104, 97)).toBe(7);
    expect(aim(places, 121, 100)).toBe(8);
    expect(aim(places, 119, 100)).toBe(7);
  });

  it('answers on 48 points around a place and nowhere else', () => {
    for (const [dx, dy] of [[-REACH, 0], [REACH, REACH], [0, -REACH], [-REACH, REACH]] as const) expect(aim(places, 300 + dx, 300 + dy)).toBe(20);
    expect(aim(places, 300 + REACH + 1, 300)).toBeNull();
    expect(aim(places, 200, 200)).toBeNull();
    expect(aim([], 100, 100)).toBeNull();
  });

  it('reaches as far as the square where that is bigger', () => {
    expect(aim(places, 350, 345, 60)).toBe(20);
  });
});
