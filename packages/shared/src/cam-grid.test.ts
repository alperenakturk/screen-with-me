import { describe, expect, it } from 'vitest';
import { camFill, camGrid, camGridBoxes, camNaturalHeight, cropShare, splitRows } from './cam-grid.ts';

/** Three window shapes: wide (16:9), square-ish (4:3) and tall (a column). */
const SHAPES = { wide: [640, 360], fourThree: [480, 360], tall: [240, 560] } as const;

describe('camera grid (CAM3)', () => {
  it('never puts more tiles in a lower row than an upper one', () => {
    for (let n = 1; n <= 8; n++) {
      for (const [w, h] of Object.values(SHAPES)) {
        const { rows } = camGrid(n, w, h);
        expect(rows.reduce((a, b) => a + b, 0)).toBe(n);
        for (let i = 1; i < rows.length; i++) expect(rows[i]!).toBeLessThanOrEqual(rows[i - 1]!);
        // Rows are as even as possible: never two tiles apart.
        expect(rows[0]! - rows[rows.length - 1]!).toBeLessThanOrEqual(1);
      }
    }
  });

  it('splits rows the Meet way, extras on top', () => {
    expect(splitRows(5, 2)).toEqual([3, 2]);
    expect(splitRows(7, 3)).toEqual([3, 2, 2]);
    expect(splitRows(6, 2)).toEqual([3, 3]);
    expect(splitRows(6, 3)).toEqual([2, 2, 2]);
    expect(splitRows(4, 2)).toEqual([2, 2]);
  });

  it('picks the shape from the window: 2 side by side when wide, stacked when tall', () => {
    expect(camGrid(2, ...SHAPES.wide).rows).toEqual([2]);
    expect(camGrid(2, ...SHAPES.tall).rows).toEqual([1, 1]);
    expect(camGrid(3, 900, 240).rows).toEqual([3]);
    expect(camGrid(3, ...SHAPES.wide).rows).toEqual([2, 1]);
    expect(camGrid(3, ...SHAPES.tall).rows).toEqual([1, 1, 1]);
  });

  it('gives 4 = 2×2, 5 = 3+2, 6 = 3+3 in a 4:3 window', () => {
    expect(camGrid(4, ...SHAPES.fourThree).rows).toEqual([2, 2]);
    expect(camGrid(5, ...SHAPES.fourThree).rows).toEqual([3, 2]);
    expect(camGrid(6, ...SHAPES.fourThree).rows).toEqual([3, 3]);
    expect(camGrid(8, ...SHAPES.fourThree).rows).toEqual([3, 3, 2]);
    expect(camGrid(6, 300, 560).rows).toEqual([2, 2, 2]);
  });

  it('is the biggest tile of every row count', () => {
    for (let n = 1; n <= 8; n++) {
      for (const [w, h] of Object.values(SHAPES)) {
        const best = camGrid(n, w, h);
        for (let r = 1; r <= n; r++) {
          const rows = splitRows(n, r);
          const tileW = Math.min((w - (rows[0]! - 1) * 6) / rows[0]!, ((h - (rows.length - 1) * 6) / rows.length) * (4 / 3));
          expect(best.tileW).toBeGreaterThanOrEqual(tileW - 0.5);
        }
      }
    }
  });

  it('keeps every tile inside the box, 4:3 and apart (no face cut by the edge)', () => {
    for (let n = 1; n <= 8; n++) {
      for (const [w, h] of Object.values(SHAPES)) {
        const grid = camGrid(n, w, h);
        const boxes = camGridBoxes(grid, w, h);
        expect(boxes).toHaveLength(n);
        for (const b of boxes) {
          expect(b.x).toBeGreaterThanOrEqual(0);
          expect(b.y).toBeGreaterThanOrEqual(0);
          expect(b.x + b.w).toBeLessThanOrEqual(w + 0.01);
          expect(b.y + b.h).toBeLessThanOrEqual(h + 0.01);
          expect(b.w / b.h).toBeCloseTo(4 / 3, 5);
        }
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i]!;
            const b = boxes[j]!;
            const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
            expect(overlap).toBe(false);
          }
        }
      }
    }
  });

  it('handles nothing to place', () => {
    expect(camGrid(0, 300, 200).rows).toEqual([]);
    expect(camGridBoxes(camGrid(0, 300, 200), 300, 200)).toEqual([]);
  });
});

describe('camera fill (CAM4)', () => {
  /** The default window widths at 1366 for 1–6 cameras (cam-float's ROW rule). */
  const WIDTH = [273, 316, 472, 472, 472, 472];
  it('a window at its natural height is at least 90 % camera for 1–6 cameras (CAM10: ≥ 80 % for an odd last row)', () => {
    for (let n = 1; n <= 6; n++) {
      const w = WIDTH[n - 1]!;
      const h = camNaturalHeight(n, w, 500);
      const out = camFill(n, w, h);
      expect(out.boxes).toHaveLength(n);
      const even = out.rows.every((k) => k === out.rows[0]);
      expect(out.fill).toBeGreaterThanOrEqual(even ? 0.9 : 0.8);
    }
  });

  it('never crops a 4:3 camera by more than a quarter, and keeps rows even', () => {
    for (let n = 1; n <= 8; n++) {
      for (const [w, h] of [...Object.values(SHAPES), [900, 200], [200, 700]] as const) {
        const out = camFill(n, w, h);
        for (const b of out.boxes) expect(cropShare(b.w / b.h)).toBeLessThanOrEqual(0.25 + 1e-9);
        for (let i = 1; i < out.rows.length; i++) expect(out.rows[i]!).toBeLessThanOrEqual(out.rows[i - 1]!);
        for (const b of out.boxes) {
          expect(b.x).toBeGreaterThanOrEqual(-1e-6);
          expect(b.y).toBeGreaterThanOrEqual(-1e-6);
          expect(b.x + b.w).toBeLessThanOrEqual(w + 1e-6);
          expect(b.y + b.h).toBeLessThanOrEqual(h + 1e-6);
        }
      }
    }
  });

  it('a short last row keeps the same tile size and is centred (CAM10)', () => {
    const out = camFill(3, 480, 380);
    expect(out.rows).toEqual([2, 1]);
    expect(out.boxes[2]!.w).toBeCloseTo(out.boxes[0]!.w, 6);
    const last = out.boxes[2]!;
    expect(last.x + last.w / 2).toBeCloseTo(240, 6);
  });

  it('a strip is one row, or one column when forced', () => {
    expect(camFill(4, 600, 120, { rowCount: 1 }).rows).toEqual([4]);
    expect(camFill(4, 120, 600, { rowCount: 4 }).rows).toEqual([1, 1, 1, 1]);
  });

  it('one camera in a wide window: the tile goes up to 16:9 and the window can hug it', () => {
    const out = camFill(1, 900, 300);
    expect(out.boxes[0]!.w / out.boxes[0]!.h).toBeCloseTo(16 / 9, 2);
    expect(out.usedW).toBeLessThan(900);
  });

  it('a narrow window still makes a near-square grid, never one tall column (QA-12)', () => {
    for (const [n, rows] of [[4, 2], [5, 2], [6, 2], [3, 2]] as const) {
      const h = camNaturalHeight(n, 238, 2000, { minTileW: 120 });
      expect(camFill(n, 238, h).rows.length).toBe(rows);
    }
  });
});

describe('equal tiles like Meet / Zoom (CAM10)', () => {
  const FRAMES = [
    [1366 - 80, (1366 - 80) * (9 / 16)],
    [1920 - 80, (1920 - 80) * (9 / 16)],
    [1024, 600],
  ] as const;
  const WANT: Record<number, number[]> = { 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [3, 3] };
  it('3–6 cameras in a video frame: one tile size, rows as Meet does, the last row centred, no overlap', () => {
    for (const [w, h] of FRAMES) {
      for (let n = 3; n <= 6; n++) {
        const out = camFill(n, w, h);
        expect(out.rows).toEqual(WANT[n]);
        const [first] = out.boxes;
        for (const b of out.boxes) {
          expect(Math.abs(b.w - first!.w)).toBeLessThan(1e-6);
          expect(Math.abs(b.h - first!.h)).toBeLessThan(1e-6);
          expect(b.x).toBeGreaterThanOrEqual(-1e-6);
          expect(b.x + b.w).toBeLessThanOrEqual(w + 1e-6);
          expect(b.y + b.h).toBeLessThanOrEqual(h + 1e-6);
        }
        // Every row centred on the frame's middle.
        let i = 0;
        for (const k of out.rows) {
          const row = out.boxes.slice(i, i + k);
          i += k;
          const mid = (row[0]!.x + row[k - 1]!.x + row[k - 1]!.w) / 2;
          expect(Math.abs(mid - w / 2)).toBeLessThan(1e-6);
        }
        for (let a = 0; a < out.boxes.length; a++) {
          for (let b = a + 1; b < out.boxes.length; b++) {
            const p = out.boxes[a]!;
            const q = out.boxes[b]!;
            expect(p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h).toBe(false);
          }
        }
        expect(out.fill).toBeGreaterThan(n === 3 || n === 5 ? 0.6 : 0.85);
      }
    }
  });
});
