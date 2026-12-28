/**
 * The first screen's light turned to one of the last rooms. The room it points at stands in it; the others stand above and
 * below in cream, out of the light, so nothing is ever read half on it. All numbers are window points, angles are radians.
 */

/** The logo's triangle and its light at size 1: the middle of the triangle, where the light begins, how far it reaches up and down there. */
export const PIVOT = 47;
export const BEGIN = 84;
export const SOURCE = 33;
/** The triangle: its rear edge, half its height, its tip, and the roundness of its corners. */
export const REAR = 26;
export const TALL = 59;
export const TIP = 88;
export const ROUND = 8;
/** With three rooms or more the light turns so far that a corner would leave the window: the whole stands this much farther in. */
const INSET = 6;
/** So many rooms at most; the rest is a list. */
export const MOST = 4;
/** How far apart the names stand that are not in the light: a thumb's width. */
export const PITCH = 48;
/** Half a name that is not in the light, and the air between it and the light. */
const NAME = 14;
const AIR = 7;
/** Under the name in the light: faces and who is there. */
export const BELOW_NAME = 74;
/** A name in the light has two lines of at least this size. */
const SMALLEST = 26;
/** How far the light opens at the right edge, and how far apart the points are it turns to, both at size 1. */
const OPEN = 138;
const STEP = 56;

export interface FanInput {
  width: number;
  /** Between these the rooms and the light may stand. */
  top: number;
  bottom: number;
  /** Where the words begin, and how wide the widest name out of the light is. */
  left: number;
  words: number;
  scale: number;
  /** How many rooms there are, and how much of the place the list of those takes that do not stand here. */
  count: number;
  list: number;
}

export interface Beam { width: number; scale: number; open: number; x: number; y: number }
export interface Fan extends Beam {
  /** How many of the rooms stand here. */
  count: number;
  /** Where its place ends; a list begins below. */
  bottom: number;
  /** Where the light's middle meets the room it points at. */
  aim: number;
  /** For every room, how the light is turned to it. */
  angles: number[];
  /** How high the words in the light may be. */
  high: number;
  /** The middle of every room while `lit` is in the light. */
  rows(lit: number): number[];
  /** Turned past these the light leaves a room for the one above or below. */
  leave: { up: number; down: number }[];
}

/** How the light is turned that points at `x`, `y`. */
export function angleTo({ scale, x: px, y: py }: Pick<Beam, 'scale' | 'x' | 'y'>, x: number, y: number): number {
  'worklet';
  return Math.atan2(y - py, Math.max(60 * scale, x - px));
}

/** The light's upper (-1) or lower (1) edge at `x`, with the light turned by `angle` around the triangle's middle. */
export function edgeAt({ width, scale, open, x: px, y: py }: Beam, x: number, angle: number, side: -1 | 1): number {
  const slope = (open - SOURCE * scale) / (width - BEGIN * scale);
  const start = SOURCE * scale - slope * (BEGIN - PIVOT) * scale;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const along = (x - px + side * start * sin) / (cos - side * slope * sin);
  return py + along * sin + side * (start + slope * along) * cos;
}

/** The light keeps between the head of the page and what stands under it: it gets smaller first, then it moves up. */
export function lampAbove({ top, bottom, middle, open }: { top: number; bottom: number; middle: number; open: number }): { middle: number; open: number } {
  const less = Math.min(open, Math.floor((bottom - top) / 2));
  return { middle: Math.min(middle, bottom - less), open: less };
}

/** How far under the middle of a light that is not turned a line in cream begins that ends at `x`: none of it stands on the light. */
export const lineBelow = (x: number, width: number, open: number, scale: number) =>
  8 + SOURCE * scale + (open - SOURCE * scale) * Math.min(1, Math.max(0, (x - BEGIN * scale) / (width - BEGIN * scale)));

/** How near the triangle's rear corners come to the window's edge, with the light turned by `angle`. */
export const rearAt = ({ scale, x: px }: Pick<Beam, 'scale' | 'x'>, angle: number) =>
  px + (REAR - PIVOT) * scale * Math.cos(angle) - TALL * scale * Math.abs(Math.sin(angle)) - ROUND * scale;

function build({ width, top, bottom: end, left, words, scale, count: rooms, list }: FanInput, count: number, size: number): Fan | null {
  const bottom = end - (count < rooms ? list : 0);
  const beam: Beam = { width, scale, open: OPEN * scale * size, x: (PIVOT + (count > 2 ? INSET : 0)) * scale, y: (top + bottom) / 2 };
  const aim = left + words * 0.3;
  const step = STEP * scale * size;
  const pitch = PITCH * Math.max(1, scale * 0.85);
  const at = Array.from({ length: count }, (_, i) => beam.y + (i - (count - 1) / 2) * step);
  const angles = at.map((y) => angleTo(beam, aim, y));
  const ends = [left, left + words];
  /** The first name above (-1) or below (1) the light turned to `lit`. */
  const next = (lit: number, side: -1 | 1) => side * Math.max(...ends.map((x) => side * edgeAt(beam, x, angles[lit]!, side))) + side * (AIR + NAME * scale);
  const above = at.map((_, lit) => next(lit, -1));
  const below = at.map((_, lit) => next(lit, 1));
  const rows = (lit: number) => at.map((y, i) => (i === lit ? y : i < lit ? above[lit]! - (lit - 1 - i) * pitch : below[lit]! + (i - lit - 1) * pitch));
  const high = 2 * Math.min(...at.flatMap((y, lit) => ends.flatMap((x) => ([-1, 1] as const).map((side) => side * (edgeAt(beam, x, angles[lit]!, side) - y))))) - 8;
  if (rooms < 2 || high < BELOW_NAME * scale + 2 * SMALLEST) return null;
  for (let lit = 0; lit < count; lit++) {
    const all = rows(lit);
    if (all[0]! - pitch / 2 < top || all.at(-1)! + pitch / 2 > bottom) return null;
    if (edgeAt(beam, width, angles[lit]!, -1) < top || edgeAt(beam, width, angles[lit]!, 1) > bottom) return null;
  }
  // Another room only once the light would touch its name; so it never flickers between two.
  const leave = at.map((_, lit) => {
    const all = rows(lit);
    return {
      up: lit === 0 ? -Infinity : angleTo(beam, aim, all[lit - 1]! + PITCH / 2),
      down: lit === count - 1 ? Infinity : angleTo(beam, aim, all[lit + 1]! - PITCH / 2),
    };
  });
  return { ...beam, count, bottom, aim, angles, high, rows, leave };
}

/** As many of the rooms as the place holds (four at most), then as large as it holds them. `null`: the light stays on the last room. */
export function fanOf(input: FanInput): Fan | null {
  for (let count = Math.min(MOST, input.count); count > 1; count--) {
    for (let size = 1.3; size > 0.6; size -= 0.02) {
      const fan = build(input, count, size);
      if (fan) return fan;
    }
  }
  return null;
}

/** Which room is in the light when a finger turns it to `angle`. */
export function litAt(leave: Fan['leave'], lit: number, angle: number): number {
  'worklet';
  let now = lit;
  while (angle <= leave[now]!.up) now--;
  while (angle >= leave[now]!.down) now++;
  return now;
}

/** While a finger turns it the light holds on to its room and gives way only so much; at its end hardly at all. */
export function giveWay(angles: readonly number[], lit: number, angle: number): number {
  'worklet';
  const rest = angles[lit]!;
  const off = (angle - rest) * 0.25;
  return rest + Math.max(lit === 0 ? -0.03 : -0.12, Math.min(lit === angles.length - 1 ? 0.03 : 0.12, off));
}
