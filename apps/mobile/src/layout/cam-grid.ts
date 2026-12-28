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
