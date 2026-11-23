import { describe, expect, it } from 'vitest';
import { boxAspect } from './player.ts';

// Card SRC3-fix1 part 3: the ratio the room's video box takes on a computer.
describe('boxAspect', () => {
  it('gives the picture its own ratio when it is not 16:9', () => {
    expect(boxAspect(640, 480)).toBeCloseTo(4 / 3, 3);
    expect(boxAspect(1080, 1920)).toBeCloseTo(9 / 16, 3);
    expect(boxAspect(1000, 1000)).toBe(1);
  });

  it('keeps the default box (null) for 16:9 and pictures within 3% of it', () => {
    expect(boxAspect(1920, 1080)).toBeNull();
    expect(boxAspect(1920, 1088)).toBeNull();
    expect(boxAspect(1280, 704)).toBeNull();
  });

  it('keeps the default box for an unknown size', () => {
    expect(boxAspect(0, 480)).toBeNull();
    expect(boxAspect(640, 0)).toBeNull();
    expect(boxAspect(Number.NaN, 480)).toBeNull();
    expect(boxAspect(Number.POSITIVE_INFINITY, 480)).toBeNull();
  });

  it('never makes a sliver or a strip (clamped to 9:16 … 21:9)', () => {
    expect(boxAspect(100, 1000)).toBeCloseTo(9 / 16, 3);
    expect(boxAspect(5000, 1000)).toBeCloseTo(21 / 9, 3);
  });
});
