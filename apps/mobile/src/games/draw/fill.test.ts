import { describe, expect, it } from 'vitest';
import type { Stroke } from '@swm/shared/games/draw';
import { areaAt, blank, ink, pour } from './fill.ts';

const line = (p: number[], w = 1, c = 0): Stroke => ({ c, w, p });
const fill = (x: number, y: number, c = 2): Stroke => ({ c, w: 0, p: [x, y], f: 1 });
const box = [200, 200, 600, 200, 600, 500, 200, 500, 200, 200];
const cells = ({ runs }: { runs: readonly number[] }) => runs.filter((_, i) => i % 2).reduce((a, b) => a + b, 0);
/** All corners of an outline. */
const corners = (path: string) => [...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
const rings = (path: string) => path.split('z').length - 1;

describe('the bucket', () => {
  it('fills a closed box up to its line and nothing outside', () => {
    const paper = blank();
    ink(paper, line(box));
    const area = areaAt(paper, fill(400, 350))!;
    const [xs, ys] = [corners(area.path).map((c) => c[0]), corners(area.path).map((c) => c[1])];
    // The line is 10 wide: its inner edges are at 205 and 595.
    expect(Math.abs(Math.min(...xs) - 204)).toBeLessThanOrEqual(2);
    expect(Math.abs(Math.max(...xs) - 596)).toBeLessThanOrEqual(2);
    expect(Math.min(...ys)).toBeGreaterThan(200);
    expect(Math.max(...ys)).toBeLessThan(500);
    expect(rings(area.path)).toBe(1);
    // A box is four corners, give or take the cut ones.
    expect(corners(area.path).length).toBeLessThanOrEqual(10);
  });

  it('leaves a hole for what stands inside, and runs around the box from outside', () => {
    const paper = blank();
    ink(paper, line(box));
    ink(paper, line([350, 300, 450, 300, 450, 400, 350, 400, 350, 300]));
    expect(rings(areaAt(paper, fill(250, 250))!.path)).toBe(2);
    const outside = areaAt(paper, fill(10, 10))!;
    expect(rings(outside.path)).toBe(2);
    expect(corners(outside.path).some(([x, y]) => x < 2 && y < 2)).toBe(true);
  });

  it('does not slip through the thinnest line, however it slants', () => {
    for (const p of [[500, 100, 800, 640, 210, 600, 500, 100], [100, 101, 900, 303, 420, 702, 100, 101], [300, 50, 310, 700, 330, 700, 300, 50]]) {
      const paper = blank();
      ink(paper, line(p, 3));
      const [x, y] = [(p[0]! + p[2]! + p[4]!) / 3, (p[1]! + p[3]! + p[5]!) / 3];
      expect(cells(areaAt(paper, fill(x, y))!)).toBeLessThan(60_000);
    }
  });

  it('takes nearly the same colour with it, stops at another, and does nothing in its own', () => {
    const paper = blank();
    // The pale skin and the pale yellow are close, black is not.
    ink(paper, line([0, 300, 1000, 300], 4, 14));
    ink(paper, line([0, 600, 1000, 600], 4, 0));
    pour(paper, areaAt(paper, fill(500, 100, 12))!, 12);
    const area = areaAt(paper, fill(500, 100, 6))!;
    pour(paper, area, 6);
    expect(paper[150 * 500 + 250]).toBe(6);
    expect(paper[300 * 500 + 250]).toBe(0);
    expect(areaAt(paper, fill(500, 100, 6))).toBeNull();
  });

  it('is quick enough for a tap, even on a full paper', () => {
    const paper = blank();
    for (let i = 0; i < 40; i++) ink(paper, line(Array.from({ length: 120 }, (_, n) => (n % 2 ? 375 + Math.round(330 * Math.sin(n / 7 + i)) : Math.round((n * 1000) / 120))), i % 5));
    const began = performance.now();
    for (let i = 0; i < 5; i++) areaAt(paper, fill(5 + 200 * i, 5));
    expect((performance.now() - began) / 5).toBeLessThan(50);
  });
});
