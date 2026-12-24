import type { Rect } from '../../layout/room-layout.ts';
import { between, rect } from '../table-layout.ts';

/** What the screen is for right now: my drawing, my guessing, or the turn is over and everybody looks. */
export type Role = 'draw' | 'guess' | 'look';

export interface DrawPlaces {
  /** The word and the time. */
  head: Rect;
  /** Always 4 : 3, whole, as big as the rest allows. */
  paper: Rect;
  /** Everybody's face and points, where there is room. */
  people: Rect | null;
  /** The last guesses. */
  talk: Rect | null;
  /** Pen sizes, bucket, undo, redo, clear. */
  tools: Rect | null;
  /** All colours at once, `cols` side by side. */
  colors: (Rect & { cols: number }) | null;
  /** The field, or the sign that I know it. */
  field: Rect | null;
  /** Who got what, when the turn is over: all that is not word or paper. */
  card: Rect | null;
}

const GAP = 8;
const FIELD = 52;
const PEOPLE = 56;
/** One line of talk. */
export const TALK_LINE = 26;
/** Twenty colours and the eraser. */
export const COLORS = 21;
const COLOR_MAX = 58;

function grid(width: number, button: number): { cols: number; w: number; h: number } {
  const cols = [21, 11, 7].find((n) => width / n >= button) ?? 7;
  const cell = Math.min(COLOR_MAX, Math.floor(width / cols));
  return { cols, w: cols * cell, h: Math.ceil(COLORS / cols) * between(cell, 40, button + 4) };
}

const none = { people: null, talk: null, tools: null, colors: null, field: null, card: null } as const;

export function drawPlaces(stage: Rect, role: Role, button = 48): DrawPlaces {
  const beside = stage.w >= 560 && stage.w >= stage.h * 1.25;
  return beside ? sideBySide(stage, role, button) : oneColumn(stage, role, button);
}

/** From the lower edge up: what the thumb needs. Returns where the free part ends. */
function low(area: Rect, role: Role, button: number): { floor: number } & Pick<DrawPlaces, 'tools' | 'colors' | 'field'> {
  let floor = area.y + area.h;
  if (role === 'guess') {
    floor -= Math.max(FIELD, button);
    return { floor: floor - GAP, tools: null, colors: null, field: rect(area.x, floor, area.w, Math.max(FIELD, button)) };
  }
  const { cols, w, h } = grid(area.w, button);
  floor -= h;
  const colors = { ...rect(area.x + (area.w - w) / 2, floor, w, h), cols };
  floor -= button + 4;
  return { floor: floor - GAP, tools: rect(area.x, floor, area.w, button), colors, field: null };
}

/** People and talk share what is left. */
function middle(x: number, y: number, w: number, floor: number): Pick<DrawPlaces, 'people' | 'talk'> {
  const free = floor - y;
  const people = free >= PEOPLE + GAP + TALK_LINE ? rect(x, y, w, PEOPLE) : null;
  const from = people ? y + PEOPLE + GAP : y;
  return { people, talk: floor - from >= TALK_LINE ? rect(x, from, w, floor - from) : null };
}

function oneColumn(stage: Rect, role: Role, button: number): DrawPlaces {
  const head = rect(stage.x, stage.y, stage.w, button);
  const y = head.y + head.h + GAP;
  if (role === 'look') {
    // The names want a place too: at least two fifths.
    const high = Math.min(Math.floor(stage.w * 0.75), Math.floor((stage.h - head.h - 2 * GAP) * 0.6));
    const wide = Math.round((high * 4) / 3);
    const from = y + high + GAP;
    return { ...none, head, paper: rect(stage.x + (stage.w - wide) / 2, y, wide, high), card: rect(stage.x, from, stage.w, stage.y + stage.h - from) };
  }
  const { floor, ...rest } = low(stage, role, button);
  const free = floor - y;
  // One line of talk always stays; the paper gives way for it.
  const high = Math.max(60, Math.min(Math.floor(stage.w * 0.75), free - TALK_LINE - 4));
  const wide = Math.round((high * 4) / 3);
  const paper = rect(stage.x + (stage.w - wide) / 2, y, wide, high);
  return { ...none, head, paper, ...rest, ...middle(stage.x, y + high + 4, stage.w, floor) };
}

function sideBySide(stage: Rect, role: Role, button: number): DrawPlaces {
  const column = between(stage.w * 0.32, 7 * button, 400);
  const high = Math.min(stage.h, Math.floor((stage.w - column - 2 * GAP) * 0.75));
  const wide = Math.round((high * 4) / 3);
  const all = wide + 2 * GAP + column;
  const left = stage.x + Math.max(0, (stage.w - all) / 2);
  const paper = rect(left, stage.y, wide, high);
  const side = rect(paper.x + wide + 2 * GAP, stage.y, column, stage.h);
  const head = rect(side.x, side.y, side.w, button);
  const y = head.y + head.h + GAP;
  if (role === 'look') return { ...none, head, paper, card: rect(side.x, y, side.w, stage.y + stage.h - y) };
  const { floor, ...rest } = low(side, role, button);
  // Under the paper there may be room for the people; then the talk has the column to itself.
  if (stage.h - high >= PEOPLE + GAP) {
    return { ...none, head, paper, ...rest, people: rect(paper.x, paper.y + high + GAP, wide, PEOPLE), talk: floor - y >= TALK_LINE ? rect(side.x, y, side.w, floor - y) : null };
  }
  return { ...none, head, paper, ...rest, ...middle(side.x, y, side.w, floor) };
}
