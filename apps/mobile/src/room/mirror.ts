export interface Mirror {
  w: number;
  h: number;
  /** How wide the frame is that carries the bulbs. */
  edge: number;
  /** Their middles; `step`: which one lights first (0 = the lowest on both sides). */
  bulbs: { x: number; y: number; step: number }[];
  steps: number;
  /** Too little room for all of it at once: it scrolls, and nothing stays at the lower edge. */
  tight: boolean;
  /** The two buttons stand under each other. */
  single: boolean;
}

const EDGE = 24;
/** From one bulb to the next. */
const APART = 34;
/** What stands over and under it in the sheet: the head, the words, two gaps, the buttons, the button at the lower edge. */
const HEAD = 66;
const FOOT = 82;

/** How large the mirror is in a sheet of `w` x `h`, and where its bulbs are (card APP52). */
export function mirrorOf({ w, h, safe, letters }: { w: number; h: number; safe: number; letters: number }): Mirror {
  const wide = w - 44;
  const single = (wide - 10) / 2 < 124 * letters;
  const under = 12 + 48 * letters + 12 + (single ? 106 : 48);
  const free = Math.floor(h - HEAD - under - FOOT - safe);
  const tight = free < 130;
  const high = tight ? Math.max(120, Math.min(180, Math.floor(h - HEAD - 12 - 24 * letters - 12 - 48 - 8))) : Math.min(free, 300);
  const across = Math.min(wide, Math.round(high * 1.2));
  const tall = Math.min(high, Math.round(across * 1.1));
  const half = EDGE / 2;
  const line = (from: number, to: number) => {
    const n = Math.max(1, Math.floor((to - from) / APART));
    return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  };
  // The lower edge with the lowest of both sides, then those up to the upper corner, then the upper edge from both corners to its middle.
  const sides = line(half + 4, tall - half - 4).reverse();
  const top = line(half + 4, across - half - 4).slice(1, -1);
  const low = Math.max(...sides);
  const bulbs = sides.flatMap((y, step) => [{ x: half, y, step }, { x: across - half, y, step }]);
  bulbs.push(...top.map((x) => ({ x, y: low, step: 0 })), ...top.map((x, i) => ({ x, y: half, step: sides.length + Math.min(i, top.length - 1 - i) })));
  return { w: across, h: tall, edge: EDGE, bulbs, steps: sides.length + Math.ceil(top.length / 2), tight, single };
}
