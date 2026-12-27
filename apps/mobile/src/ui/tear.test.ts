import { describe, expect, it } from 'vitest';
import { lineLeft, paperPath, tearOf, TOOTH, TORN } from './tear.ts';

const W = 340;
const numbers = (path: string) => [...path.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

describe('a ticket is torn from the side', () => {
  it('goes with the finger, from either side', () => {
    expect(tearOf(0, W)).toEqual({ torn: 0, from: 'left' });
    expect(tearOf(68, W)).toEqual({ torn: 0.25, from: 'left' });
    expect(tearOf(-136, W)).toEqual({ torn: 0.5, from: 'right' });
    expect(tearOf(900, W).torn).toBe(1);
  });

  it('is through after a way a thumb goes without letting go of the phone', () => {
    expect(TORN * 0.8 * W).toBeLessThan(160);
    expect(TORN).toBeGreaterThan(0.4);
  });

  it('takes the dotted line with it, from the side it began on', () => {
    expect(lineLeft(0, 'left', W)).toEqual({ x: 0, width: W });
    expect(lineLeft(0.25, 'left', W)).toEqual({ x: 85, width: 255 });
    expect(lineLeft(0.25, 'right', W)).toEqual({ x: 0, width: 255 });
    expect(lineLeft(1, 'left', W).width).toBe(0);
  });

  it('leaves teeth that fit into each other', () => {
    const [upper, lower] = [paperPath('upper', W, 300), paperPath('lower', W, 140)];
    // The same points once from right to left, once from left to right; the lower half's are measured from its own top.
    const teeth = (path: string) => [...path.matchAll(/L(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
    const up = teeth(upper).map(([x, y]) => [x, +(y - 300).toFixed(2)]).sort((a, b) => a[0]! - b[0]!);
    const low = teeth(lower).map(([x, y]) => [x, +y.toFixed(2)]).sort((a, b) => a[0]! - b[0]!);
    expect(up.length).toBeGreaterThan(20);
    expect(low).toEqual(up);
    expect(Math.max(...up.map(([, y]) => Math.abs(y!)))).toBeLessThanOrEqual(TOOTH);
  });

  it('never draws outside its half by more than a tooth', () => {
    const ys = [...paperPath('upper', W, 300).matchAll(/L(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]));
    expect(Math.max(...ys)).toBeLessThanOrEqual(300 + TOOTH);
    expect(numbers(paperPath('lower', W, 140)).every((n) => n >= -TOOTH && n <= W)).toBe(true);
  });
});
