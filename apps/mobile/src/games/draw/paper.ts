import type { Stroke } from '@swm/shared/games/draw';
import { DRAW_COLORS, DRAW_SIZES } from '@swm/shared/games/draw';
import { areaAt, blank, ink, pour, type Area, type Cells } from './fill.ts';

/** One thing to paint: a line, or the area a fill covered. */
export interface Shape {
  key: string;
  color: string;
  width: number;
  path: string;
  area?: true;
}

/** `done` keeps its identity while only the line being drawn grows, so a phone paints the finished part once. */
export interface Picture { done: readonly Shape[]; open: Shape | null }

/** The drawing: strokes in, shapes out. Everybody who has the same strokes in the same order sees the same picture. */
export interface Paper {
  picture(): Picture;
  strokes(): readonly Stroke[];
  add(stroke: Stroke): void;
  /** The whole drawing anew (coming in, undo, redo). What is unchanged at its beginning is not worked out again. */
  set(strokes: readonly Stroke[]): void;
}

interface Kept { stroke: Stroke; area?: Area | null }
/** A very long line is painted in parts, so its growing end stays cheap. */
const LONG = 1600;

const same = (a: Stroke, b: Stroke) => a.c === b.c && a.w === b.w && a.g === b.g && a.f === b.f && a.p.length === b.p.length && a.p.every((v, i) => v === b.p[i]);

export function createPaper(): Paper {
  let kept: Kept[] = [];
  /** The first `inked` strokes are in the cells; lines are inked only when a fill needs them. */
  let cells: Cells | null = null;
  let inked = 0;
  let picture: Picture = { done: [], open: null };
  let count = 0;
  let end: { x: number; y: number; g: number | undefined } | null = null;

  const close = () => { if (picture.open) picture = { done: [...picture.done, picture.open], open: null }; end = null; };

  function inkAll() {
    cells ??= blank();
    for (; inked < kept.length; inked++) {
      const { stroke, area } = kept[inked]!;
      if (!stroke.f) ink(cells, stroke);
      else if (area) pour(cells, area, stroke.c);
    }
  }

  function show({ stroke: s, area }: Kept) {
    const color = DRAW_COLORS[s.c]!;
    if (s.f) {
      close();
      if (area) picture = { done: [...picture.done, { key: `s${count++}`, color, width: 0, path: area.path, area: true }], open: null };
      return;
    }
    const { p } = s;
    const width = DRAW_SIZES[s.w]!;
    const { open } = picture;
    const goes = open !== null && end !== null && s.g !== undefined && end.g === s.g && open.color === color && open.width === width;
    if (!goes || open.path.length > LONG) close();
    let path = goes && picture.open ? open.path : '';
    // A piece begins where the one before ended; after the finger left the paper it begins somewhere else.
    const on = path !== '' && end!.x === p[0] && end!.y === p[1];
    if (!on) path += `M${p[0]} ${p[1]}`;
    if (p.length === 2 && !on) path += 'h.01';
    for (let i = 2; i < p.length; i += 2) path += `L${p[i]} ${p[i + 1]}`;
    picture = { done: picture.done, open: { key: goes && picture.open ? open.key : `s${count++}`, color, width, path } };
    end = { x: p[p.length - 2]!, y: p[p.length - 1]!, g: s.g };
  }

  function add(stroke: Stroke) {
    if (stroke.f) inkAll();
    const one: Kept = stroke.f ? { stroke, area: areaAt(cells!, stroke) } : { stroke };
    kept.push(one);
    show(one);
  }

  return {
    picture: () => picture,
    strokes: () => kept.map((k) => k.stroke),
    add,
    set(strokes) {
      let n = 0;
      while (n < kept.length && n < strokes.length && same(kept[n]!.stroke, strokes[n]!)) n++;
      if (n === kept.length) { for (const s of strokes.slice(n)) add(s); return; }
      kept = kept.slice(0, n);
      if (inked > n) { cells = null; inked = 0; }
      picture = { done: [], open: null };
      end = null;
      for (const one of kept) show(one);
      for (const s of strokes.slice(n)) add(s);
    },
  };
}
