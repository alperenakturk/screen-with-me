/** How an invitation is torn along its dotted line: the way of the finger, what is left of the line, and the teeth the paper keeps. */

export const NOTCH = 15;
export const ROUND = 22;
/** The teeth of the torn paper reach so far up and down. */
export const TOOTH = 3;
/** So far (of the whole way) the ticket is through and tears by itself. */
export const TORN = 0.5;
export type Side = 'left' | 'right';

/** How much is torn (0 to 1) after the finger has gone `way`, and from which side. */
export function tearOf(way: number, width: number): { torn: number; from: Side } {
  'worklet';
  return { torn: Math.min(1, Math.abs(way) / (width * 0.8)), from: way < 0 ? 'right' : 'left' };
}

/** The part of the dotted line that still holds. */
export function lineLeft(torn: number, from: Side, width: number): { x: number; width: number } {
  'worklet';
  return { x: from === 'left' ? torn * width : 0, width: (1 - torn) * width };
}

const TEETH = [3, -2.4, 2, -3, 2.6, -1.8, 3, -2.6, 1.8, -3];
const STEP = 8;
/** From one notch to the other, uneven as paper tears; `smooth`: a whole ticket nobody tears. */
function edge(width: number, smooth: boolean): (readonly [number, number])[] {
  const long = width - 2 * NOTCH;
  const many = smooth ? 0 : Math.floor(long / STEP) - 1;
  return [[NOTCH, 0], ...Array.from({ length: many }, (_, i) => [NOTCH + ((i + 1) * long) / (many + 1), TEETH[i % TEETH.length]!] as const), [width - NOTCH, 0]];
}

/** One half of a ticket with the bite of the notch out of both. */
export function paperPath(part: 'upper' | 'lower', w: number, h: number, smooth = false): string {
  const [n, r] = [NOTCH, ROUND];
  const line = (points: (readonly [number, number])[], y: number) => points.map(([x, up]) => `L${+x.toFixed(2)} ${+(y + up).toFixed(2)}`).join('');
  return part === 'lower'
    ? `M0 ${n}A${n} ${n} 0 0 0 ${n} 0${line(edge(w, smooth), 0)}A${n} ${n} 0 0 0 ${w} ${n}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}z`
    : `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - n}A${n} ${n} 0 0 0 ${w - n} ${h}${line(edge(w, smooth).reverse(), h)}A${n} ${n} 0 0 0 0 ${h - n}V${r}Q0 0 ${r} 0z`;
}
