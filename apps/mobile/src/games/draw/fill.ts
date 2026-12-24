import { DRAW_COLORS, DRAW_FILL_TOLERANCE, DRAW_H, DRAW_SIZES, DRAW_W, type Stroke } from '@swm/shared/games/draw';

/**
 * The bucket without a canvas. A fill travels as one point; every client finds the area itself, by the site's rule: all
 * that hangs together with the touched point in nearly its colour. A phone draws shapes, not pixels, so the lines are
 * inked into small cells here, the area is found on them, and its edge becomes an outline to paint.
 */
const SCALE = 2;
const W = DRAW_W / SCALE;
const H = DRAW_H / SCALE;
const WHITE = 1;
/** The thinnest line still closes: its cells touch at least corner to corner, and an area never slips through a corner. */
const THINNEST = 0.6;
/** Ink stops a little inside a thick line's edge, so no white hair stays between the line and the area. */
const UNDER = 0.35;

export type Cells = Uint8Array;
/** Runs of cells (first, how many), and the outline in the paper's own units, holes included (even-odd). */
export interface Area { runs: readonly number[]; path: string }

const rgb = DRAW_COLORS.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const apart = (a: number, b: number) => Math.max(...rgb[a]!.map((v, i) => Math.abs(v - rgb[b]![i]!)));
const like = DRAW_COLORS.map((_, a) => DRAW_COLORS.map((_, b) => apart(a, b) <= DRAW_FILL_TOLERANCE));

export const blank = (): Cells => new Uint8Array(W * H).fill(WHITE);

export function ink(cells: Cells, { c, w, p }: Stroke): void {
  const r = Math.max(THINNEST, (DRAW_SIZES[w] ?? 4) / 2 / SCALE - UNDER);
  for (let i = 0; i < Math.max(2, p.length - 2); i += 2) {
    const [x0, y0] = [p[i]! / SCALE, p[i + 1]! / SCALE];
    const [x1, y1] = [(p[i + 2] ?? p[i]!) / SCALE, (p[i + 3] ?? p[i + 1]!) / SCALE];
    capsule(cells, c, r, x0, y0, x1, y1);
  }
}

/** Every cell whose middle is within `r` of the line. */
function capsule(cells: Cells, c: number, r: number, x0: number, y0: number, x1: number, y1: number): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const long = dx * dx + dy * dy;
  const top = Math.max(0, Math.floor(Math.min(y0, y1) - r));
  const low = Math.min(H - 1, Math.floor(Math.max(y0, y1) + r));
  for (let y = top; y <= low; y++) {
    const cy = y + 0.5;
    // Only the part of the row near the line: a long slanted line would else look at its whole box.
    let [from, to] = [Math.min(x0, x1), Math.max(x0, x1)];
    if (Math.abs(dy) > 0.01) {
      const a = x0 + (dx * (cy - r - y0)) / dy;
      const b = x0 + (dx * (cy + r - y0)) / dy;
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    for (let x = Math.max(0, Math.floor(from - r)); x <= Math.min(W - 1, Math.floor(to + r)); x++) {
      const cx = x + 0.5;
      const t = long ? Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / long)) : 0;
      const [ex, ey] = [x0 + t * dx - cx, y0 + t * dy - cy];
      if (ex * ex + ey * ey <= r * r) cells[y * W + x] = c;
    }
  }
}

export function pour(cells: Cells, { runs }: Area, c: number): void {
  for (let i = 0; i < runs.length; i += 2) cells.fill(c, runs[i]!, runs[i]! + runs[i + 1]!);
}

/** What a fill at this point covers; `null`: it has that colour already. */
export function areaAt(cells: Cells, { c, p }: Stroke): Area | null {
  const sx = Math.min(W - 1, Math.floor(p[0]! / SCALE));
  const sy = Math.min(H - 1, Math.floor(p[1]! / SCALE));
  const start = cells[sy * W + sx]!;
  if (apart(start, c) < 6) return null;
  const same = like[start]!;
  const inside = new Uint8Array(W * H);
  const runs: number[] = [];
  const open = (q: number) => inside[q] === 0 && same[cells[q]!]!;
  const stack = [sy * W + sx];
  while (stack.length) {
    let q = stack.pop()!;
    if (!open(q)) continue;
    const row = Math.floor(q / W) * W;
    while (q > row && open(q - 1)) q--;
    const first = q;
    let [up, down] = [false, false];
    for (; q < row + W && open(q); q++) {
      inside[q] = 1;
      const above = row > 0 && open(q - W);
      if (above && !up) stack.push(q - W);
      up = above;
      const below = row < (H - 1) * W && open(q + W);
      if (below && !down) stack.push(q + W);
      down = below;
    }
    runs.push(first, q - first);
  }
  return { runs, path: outline(inside, runs) };
}

const EAST = 1;
const SOUTH = 2;
const WEST = 4;
const NORTH = 8;
const V = W + 1;
const STEP = [1, V, -1, -V];

/** The edge of the area as closed lines: around it with the area always on the right, around holes the other way. */
function outline(inside: Uint8Array, runs: readonly number[]): string {
  const out = new Uint8Array(V * (H + 1));
  const corners: number[] = [];
  const edge = (corner: number, way: number) => { if (!out[corner]) corners.push(corner); out[corner]! |= way; };
  for (let i = 0; i < runs.length; i += 2) {
    const first = runs[i]!;
    const y = Math.floor(first / W);
    const last = first + runs[i + 1]! - 1;
    edge((y + 1) * V + first - y * W, NORTH);
    edge(y * V + last - y * W + 1, SOUTH);
    for (let q = first; q <= last; q++) {
      const x = q - y * W;
      if (y === 0 || !inside[q - W]) edge(y * V + x, EAST);
      if (y === H - 1 || !inside[q + W]) edge((y + 1) * V + x + 1, WEST);
    }
  }
  let path = '';
  for (const corner of corners) while (out[corner]) path += ring(walk(out, corner));
  return path;
}

/** One closed line, as the middles of its cell edges: that takes the teeth off a slanted one. Takes the edges out of `out`. */
function walk(out: Uint8Array, start: number): number[] {
  const points: number[] = [];
  let at = start;
  let way = [0, 1, 2, 3].find((d) => out[at]! & (1 << d))!;
  let before = -1;
  do {
    out[at]! &= ~(1 << way);
    // In a straight line only its ends count; the rest is dropped at once.
    const x = (at % V) + (way === 0 ? 0.5 : way === 2 ? -0.5 : 0);
    const y = Math.floor(at / V) + (way === 1 ? 0.5 : way === 3 ? -0.5 : 0);
    const n = points.length;
    if (way === before && n >= 4 && (points[n - 4] === x || points[n - 3] === y)) { points[n - 2] = x; points[n - 1] = y; }
    else points.push(x, y);
    before = way;
    at += STEP[way]!;
    // Where two parts of the area touch at a corner, stay with the same one: the turn to the right comes first.
    way = [way + 1, way, way + 3].map((d) => d % 4).find((d) => out[at]! & (1 << d)) ?? -1;
  } while (way >= 0 && at !== start);
  return points;
}

/** Leaves out every point the eye would not miss (Douglas and Peucker). */
function ring(p: readonly number[]): string {
  const n = p.length / 2;
  if (n < 3) return '';
  const keep = new Uint8Array(n);
  let far = 0;
  let most = -1;
  for (let i = 1; i < n; i++) {
    const d = (p[2 * i]! - p[0]!) ** 2 + (p[2 * i + 1]! - p[1]!) ** 2;
    if (d > most) { most = d; far = i; }
  }
  keep[0] = keep[far] = 1;
  const parts: [number, number][] = [[0, far], [far, n]];
  while (parts.length) {
    const [a, b] = parts.pop()!;
    const [ax, ay, bx, by] = [p[2 * a]!, p[2 * a + 1]!, p[2 * (b % n)]!, p[2 * (b % n) + 1]!];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    let [worst, where] = [0.45, -1];
    for (let i = a + 1; i < b; i++) {
      const off = Math.abs((p[2 * i]! - ax) * (by - ay) - (p[2 * i + 1]! - ay) * (bx - ax)) / long;
      if (off > worst) { worst = off; where = i; }
    }
    if (where < 0) continue;
    keep[where] = 1;
    parts.push([a, where], [where, b]);
  }
  let path = '';
  for (let i = 0; i < n; i++) if (keep[i]) path += `${path ? 'L' : 'M'}${p[2 * i]! * SCALE} ${p[2 * i + 1]! * SCALE}`;
  return `${path}z`;
}
