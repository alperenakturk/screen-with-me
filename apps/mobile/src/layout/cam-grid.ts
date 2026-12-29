export const TILE_GAP = 6;
/** Smaller than this nobody is known by their picture; wider or taller than a film it is a stripe. */
const TILE = { w: 72, h: 64, wide: 16 / 9, tall: 9 / 16 } as const;

export interface Grid { n: number; cols: number; rows: number; w: number; h: number }

/** How `n` pictures stand in a place so that each is as large as it can be. `null`: there is no room for them. */
export function gridOf(n: number, width: number, height: number): Grid | null {
  let best: Grid | null = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const [free, high] = [Math.floor((width - TILE_GAP * (cols - 1)) / cols), Math.floor((height - TILE_GAP * (rows - 1)) / rows)];
    const w = Math.min(free, Math.floor(high * TILE.wide));
    const h = Math.min(high, Math.floor(w / TILE.tall));
    if (w < TILE.w || h < TILE.h) continue;
    if (!best || Math.min(w, h) > Math.min(best.w, best.h)) best = { n, cols, rows, w, h };
  }
  return best;
}

/** As many of them as have room, but not one alone of several: then the faces say more. */
export function gridUpTo(n: number, width: number, height: number): Grid | null {
  for (let some = n; some >= Math.min(n, 2); some--) {
    const grid = gridOf(some, width, height);
    if (grid) return grid;
  }
  return null;
}

/** The same in a place on the screen. Beside a phone's Short it begins at the edge of the window: there they keep a little air to it, and to the video. */
export const gridIn = (n: number, place: { x: number; w: number; h: number }): Grid | null => gridUpTo(n, place.w - (place.x < TILE_GAP ? 2 * TILE_GAP : 0), place.h);

/** Where one picture stands inside the place of all of them. */
export interface Spot { x: number; y: number; w: number; h: number }

/** The rows in the middle of the place, a last one that is not full too. */
export function spotsOf({ cols, w, h }: Grid, count: number, place: { w: number; h: number }): Spot[] {
  const rows = Math.ceil(count / cols);
  const top = Math.floor((place.h - rows * (h + TILE_GAP) + TILE_GAP) / 2);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const wide = Math.min(cols, count - row * cols) * (w + TILE_GAP) - TILE_GAP;
    return { x: Math.floor((place.w - wide) / 2) + (i % cols) * (w + TILE_GAP), y: top + row * (h + TILE_GAP), w, h };
  });
}

/** A small one beside a large one: enough to know somebody, no more. */
const SMALL = { w: 116, h: 110 } as const;
const SMALL_ONES = 3;
const fitted = (w: number, h: number) => { const wide = Math.min(w, Math.floor(h * TILE.wide)); return { w: wide, h: Math.min(h, Math.floor(wide / TILE.tall)) }; };

/**
 * One large picture (the first spot) and the others small, in a column beside it or in a row under it, whichever leaves it
 * more. As many small ones as fit, at least one. `null`: it would not get larger than it is among the others.
 */
export function bigIn(n: number, place: { x: number; w: number; h: number }): Spot[] | null {
  const air = place.x < TILE_GAP ? TILE_GAP : 0;
  const [width, height] = [place.w - 2 * air, place.h];
  const even = gridIn(n, place);
  const least = even ? Math.min(even.w, even.h) : Math.min(TILE.w, TILE.h) - 1;
  for (let some = Math.min(n - 1, SMALL_ONES); some >= 1; some--) {
    let best: Spot[] | null = null;
    let size = least;
    const take = (w: number, h: number, big: { w: number; h: number }, beside: boolean) => {
      if (w < TILE.w || h < TILE.h || w / h > TILE.wide || w / h < TILE.tall || Math.min(big.w, big.h) <= size) return;
      size = Math.min(big.w, big.h);
      const line = some * ((beside ? h : w) + TILE_GAP) - TILE_GAP;
      const all = beside ? { w: big.w + TILE_GAP + w, h: Math.max(big.h, line) } : { w: Math.max(big.w, line), h: big.h + TILE_GAP + h };
      const [x, y] = [air + Math.floor((width - all.w) / 2), Math.floor((height - all.h) / 2)];
      best = [
        beside ? { x, y: y + Math.floor((all.h - big.h) / 2), ...big } : { x: x + Math.floor((all.w - big.w) / 2), y, ...big },
        ...Array.from({ length: some }, (_, i) => (beside
          ? { x: x + big.w + TILE_GAP, y: y + Math.floor((all.h - line) / 2) + i * (h + TILE_GAP), w, h }
          : { x: x + Math.floor((all.w - line) / 2) + i * (w + TILE_GAP), y: y + big.h + TILE_GAP, w, h })),
      ];
    };
    const each = (long: number) => Math.floor((long - TILE_GAP * (some - 1)) / some);
    {
      const w = Math.min(SMALL.w, Math.max(TILE.w, Math.floor(width * 0.3)));
      const h = Math.min(SMALL.h, each(height), Math.floor(w / TILE.tall));
      take(w, h, fitted(width - w - TILE_GAP, height), true);
    }
    {
      const h = Math.min(SMALL.h, Math.max(TILE.h, Math.floor(height * 0.28)));
      const w = Math.min(SMALL.w, each(width), Math.floor(h * TILE.wide));
      take(w, h, fitted(width, height - h - TILE_GAP), false);
    }
    if (best) return best;
  }
  return null;
}
