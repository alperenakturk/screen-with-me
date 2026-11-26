/**
 * Camera grid layout (card CAM3, owner 21 Nov 2026: "like Google Meet, done better").
 *
 * How the others tile (read 21 Nov 2026): Google Meet's "Auto" / "Tiled" picks a column count from the window's shape
 * so every tile is as big as possible and centres a shorter last row; Zoom's gallery view fills rows of equal size
 * (also centring the last row); Discord packs equal 16:9 tiles row by row. All three keep every tile the same size and
 * the same shape, which is what keeps faces whole. Ours does the same and adds two rules: rows never hold more tiles
 * lower down than higher up (5 = 3 + 2, 7 = 3 + 2 + 2, never 3 + 3 + 1), and the row count is the one that gives each
 * tile the biggest picture for this window's shape (2 = side by side in a wide window, stacked in a tall one).
 */
export interface CamGrid {
  /** Tiles per row, top first; never more lower down than higher up. */
  rows: number[];
  /** Every tile's size in px (all the same, at `ratio`). */
  tileW: number;
  tileH: number;
  /** The space the tiles really use (≤ the space given). */
  usedW: number;
  usedH: number;
}

/** Tiles per row for `n` tiles in `r` rows: as even as possible, the extra ones in the upper rows. */
export function splitRows(n: number, r: number): number[] {
  const rows: number[] = [];
  const base = Math.floor(n / r);
  for (let i = 0; i < r; i++) rows.push(base + (i < n % r ? 1 : 0));
  return rows.filter((k) => k > 0);
}

/**
 * The best grid for `n` tiles of shape `ratio` (width / height) in a `width` × `height` box with `gap` px between
 * tiles. Ties go to fewer rows (a wider grid reads better beside a video).
 */
export function camGrid(n: number, width: number, height: number, gap = 6, ratio = 4 / 3): CamGrid {
  if (n <= 0 || width <= 0 || height <= 0) return { rows: [], tileW: 0, tileH: 0, usedW: 0, usedH: 0 };
  let best: CamGrid | null = null;
  for (let r = 1; r <= n; r++) {
    const rows = splitRows(n, r);
    const cols = rows[0]!;
    const fitW = (width - (cols - 1) * gap) / cols;
    const fitH = (height - (rows.length - 1) * gap) / rows.length;
    const tileW = Math.max(0, Math.min(fitW, fitH * ratio));
    if (best && tileW <= best.tileW + 0.5) continue;
    const tileH = tileW / ratio;
    best = { rows, tileW, tileH, usedW: cols * tileW + (cols - 1) * gap, usedH: rows.length * tileH + (rows.length - 1) * gap };
  }
  return best!;
}

/** Each tile's box (x, y, w, h) for a grid placed in a `width` × `height` box: rows centred, the grid centred. */
export function camGridBoxes(grid: CamGrid, width: number, height: number, gap = 6): { x: number; y: number; w: number; h: number }[] {
  const out: { x: number; y: number; w: number; h: number }[] = [];
  const top = Math.max(0, (height - grid.usedH) / 2);
  grid.rows.forEach((k, row) => {
    const rowW = k * grid.tileW + (k - 1) * gap;
    const left = Math.max(0, (width - rowW) / 2);
    for (let i = 0; i < k; i++) out.push({ x: left + i * (grid.tileW + gap), y: top + row * (grid.tileH + gap), w: grid.tileW, h: grid.tileH });
  });
  return out;
}

/**
 * Card CAM4 (owner, 22 Nov 2026) made tiles flex between `minRatio` and `maxRatio` (width / height) and crop the
 * camera picture to fill (like Meet, Discord, Zoom). Card CAM10 (owner, 26 Nov 2026, replacing CAM4's "fill ~90–95 %"
 * rule): **every tile has the same size**, like Meet / Zoom; rows fill left to right and a shorter last row is
 * centred (5 = 3 on top + 2 centred below, 4 = 2 × 2, 6 = 3 + 3). Empty corners are accepted (≈ 80 % for 3 / 5 / 7).
 * A camera of shape `ratio` is cropped at most 1 − minRatio / ratio across or 1 − ratio / maxRatio down.
 */
export interface CamFill {
  /** Tiles per row, top first; never more lower down than higher up. */
  rows: number[];
  /** Every tile's box, top-left first. */
  boxes: { x: number; y: number; w: number; h: number }[];
  /** The space the tiles really use (≤ the space given), the bounding box's size. */
  usedW: number;
  usedH: number;
  /** Camera picture area ÷ (width × height) of the space given. */
  fill: number;
}

export interface CamFillOptions {
  gap?: number;
  /** The cameras' own shape (ours: 4:3). */
  ratio?: number;
  minRatio?: number;
  maxRatio?: number;
  /** Force the row count (a strip: 1 row; a column: n rows). */
  rowCount?: number;
  /** camNaturalHeight: the narrowest tile worth a row of its own (fewer rows while tiles stay this wide). */
  minTileW?: number;
}

/** Share of a `ratio` picture that a tile of shape `tile` cuts away. */
export function cropShare(tile: number, ratio = 4 / 3): number {
  return tile >= ratio ? 1 - ratio / tile : 1 - tile / ratio;
}

/**
 * One layout of `rows` inside width × height (CAM10): one tile size for all, as big as the widest row and the row
 * count allow, its shape clamped to [minRatio, maxRatio]; each row centred, the block centred.
 */
function rowsIn(rows: number[], width: number, height: number, o: Required<Omit<CamFillOptions, 'rowCount' | 'minTileW'>>): CamFill & { crop: number } {
  const { gap, ratio, minRatio, maxRatio } = o;
  const r = rows.length;
  const cols = rows[0] ?? 1;
  let w = Math.max(0, (width - (cols - 1) * gap) / cols);
  let h = Math.max(0, (height - (r - 1) * gap) / r);
  // Too wide a cell: narrower tiles (bands at the sides); too tall: shorter ones (bands above and below).
  if (h > 0 && w / h > maxRatio) w = h * maxRatio;
  else if (h > 0 && w / h < minRatio) h = w / minRatio;
  const q = h > 0 ? w / h : maxRatio;
  const boxes: CamFill['boxes'] = [];
  const usedH = r * h + (r - 1) * gap;
  const usedW = cols * w + (cols - 1) * gap;
  let y = Math.max(0, (height - usedH) / 2);
  rows.forEach((k) => {
    const span = k * w + (k - 1) * gap;
    const left = Math.max(0, (width - span) / 2);
    for (let j = 0; j < k; j++) boxes.push({ x: left + j * (w + gap), y, w, h });
    y += h + gap;
  });
  const area = rows.reduce((a, k) => a + k, 0) * w * h;
  return { rows, boxes, usedW, usedH, fill: width * height > 0 ? area / (width * height) : 0, crop: cropShare(q, ratio) };
}

const defaults = (opts: CamFillOptions) => ({ gap: opts.gap ?? 4, ratio: opts.ratio ?? 4 / 3, minRatio: opts.minRatio ?? 1, maxRatio: opts.maxRatio ?? 16 / 9 });
const rowCounts = (n: number, rowCount?: number) => (rowCount ? [Math.min(n, Math.max(1, rowCount))] : Array.from({ length: n }, (_, i) => i + 1));

/**
 * The best fill for `n` cameras in a `width` × `height` space: the row count whose tiles cover the most of it, a
 * little less for every bit of picture cropped (half a point of cover per point of crop); ties go to fewer rows.
 */
export function camFill(n: number, width: number, height: number, opts: CamFillOptions = {}): CamFill {
  if (n <= 0 || width <= 0 || height <= 0) return { rows: [], boxes: [], usedW: 0, usedH: 0, fill: 0 };
  const o = defaults(opts);
  let best: (CamFill & { score: number }) | null = null;
  for (const r of rowCounts(n, opts.rowCount)) {
    const out = rowsIn(splitRows(n, r), width, height, o);
    const score = out.fill * (1 - out.crop * 0.5);
    if (best && score <= best.score + 1e-4) continue;
    best = { ...out, score };
  }
  const { rows, boxes, usedW, usedH, fill } = best!;
  return { rows, boxes, usedW, usedH, fill };
}

/**
 * The window's natural height for `n` cameras at `width` (no height set by the person): rows of `ratio` tiles, as few
 * rows as keep the tiles at least `minTileW` wide (a wide window lines them up, a narrow one stacks them); at most
 * `maxHeight` (camFill then fits them in it).
 */
export function camNaturalHeight(n: number, width: number, maxHeight: number, opts: CamFillOptions = {}): number {
  if (n <= 0 || width <= 0) return 0;
  const { gap, ratio } = defaults(opts);
  // QA-12 (upright tablet): a narrow window can't keep tiles that wide in any row count; then a near-square grid
  // (4 = 2 × 2, 5 = 3 + 2) is the floor, never one tall column.
  const minTileW = Math.min(opts.minTileW ?? 120, (width - (Math.ceil(Math.sqrt(n)) - 1) * gap) / Math.ceil(Math.sqrt(n)));
  let h = 0;
  for (const r of rowCounts(n, opts.rowCount)) {
    const rows = splitRows(n, r);
    // CAM10: every row's tiles are as wide as the top row's.
    const tileW = (width - (rows[0]! - 1) * gap) / rows[0]!;
    h = rows.length * (tileW / ratio) + (rows.length - 1) * gap;
    if (tileW >= minTileW || h >= maxHeight) break;
  }
  return Math.round(Math.min(h, maxHeight));
}
