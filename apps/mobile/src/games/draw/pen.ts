import { DRAW_H, DRAW_W, STROKE_MAX_POINTS, type Stroke } from '@swm/shared/games/draw';

export interface Tool { kind: 'pen' | 'fill'; color: number; size: number }

export interface PenOptions {
  /** A piece is ready for the table. */
  send(stroke: Stroke): void;
  undo(): void;
  /** The points not sent yet, for the line under the finger. */
  live(points: readonly number[]): void;
  /** Number of the first line; every press gets its own, so undo takes a whole line back. */
  first?: number;
}

/** What a finger on the paper means. Points come in the paper's own units and may lie outside it; `now` in ms. */
export interface Pen {
  use(tool: Tool): void;
  down(x: number, y: number, now: number): void;
  /** A second finger. */
  second(now: number): void;
  move(x: number, y: number, now: number): void;
  up(now: number): void;
  /** Often, while a finger is down: what has gathered goes out. */
  tick(now: number): void;
  /** Time is up, or the phone took the touch away. */
  stop(): void;
}

export const PIECE_MS = 50;
/** The first piece waits this long: the finger may be the first of two. */
const FIRST_MS = 110;
const TAP_MS = 450;
/** Closer together than this two points are one. */
const LEAST = 3;

const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= DRAW_W && y <= DRAW_H;
const onto = (value: number, most: number) => Math.max(0, Math.min(most, Math.round(value)));

export function createPen({ send, undo, live, first = Math.floor(Math.random() * 1000) * 1000 }: PenOptions): Pen {
  let tool: Tool = { kind: 'pen', color: 0, size: 1 };
  let group = first;
  /** `off`: this touch is over for the pen, whatever the finger does. */
  let mode: 'up' | 'line' | 'fill' | 'tap' | 'off' = 'up';
  let points: number[] = [];
  let began = 0;
  let sentAt = 0;
  let sent = false;
  let out = false;

  const last = () => points.slice(-2);
  function put(x: number, y: number) {
    const [px, py] = [onto(x, DRAW_W), onto(y, DRAW_H)];
    const [lx, ly] = last();
    if (lx !== undefined && Math.abs(px - lx) + Math.abs(py - ly!) < LEAST) return;
    points.push(px, py);
  }
  function piece(now: number, ends = false) {
    // One point is a dot, but only if it is all there is.
    if (points.length >= 4 || (points.length === 2 && ends && !sent)) {
      send({ c: tool.color, w: tool.size, p: points, g: group });
      sent = true;
      points = ends ? [] : last();
      sentAt = now;
    } else if (ends) points = [];
    live(points);
  }

  return {
    use(next) { tool = next; },
    down(x, y, now) {
      if (mode !== 'up') return;
      group++;
      began = sentAt = now;
      sent = out = false;
      points = [];
      mode = !inside(x, y) ? 'off' : tool.kind === 'fill' ? 'fill' : 'line';
      if (mode === 'off') return;
      put(x, y);
      if (mode === 'line') live(points);
    },
    second(now) {
      if (sent || now - began > TAP_MS || (mode !== 'line' && mode !== 'fill')) return;
      mode = 'tap';
      points = [];
      live(points);
    },
    move(x, y, now) {
      if (mode === 'fill') {
        // Sliding looks for the place; lifting outside pours nothing.
        out = !inside(x, y);
        points = [onto(x, DRAW_W), onto(y, DRAW_H)];
      }
      if (mode !== 'line') return;
      const here = inside(x, y);
      if (!here && out) return;
      if (here && out) points = [];
      put(x, y);
      out = !here;
      // The line ends where the finger left; coming back it goes on from there, as the same line for undo.
      if (out) return piece(now, true);
      if (points.length >= STROKE_MAX_POINTS * 2) piece(now);
      else live(points);
    },
    up(now) {
      if (mode === 'line' && !out) piece(now, true);
      if (mode === 'fill' && !out) send({ c: tool.color, w: 0, p: points.slice(0, 2), f: 1, g: group });
      if (mode === 'tap' && now - began <= TAP_MS) undo();
      mode = 'up';
    },
    tick(now) {
      if (mode === 'line' && !out && points.length >= 4 && now - sentAt >= (sent ? PIECE_MS : FIRST_MS)) piece(now);
    },
    stop() {
      if (mode === 'line') { points = []; live(points); }
      if (mode !== 'up') mode = 'off';
    },
  };
}
