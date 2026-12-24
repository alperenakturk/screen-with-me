import type { Rect } from '../../layout/room-layout.ts';
import { between, rect } from '../table-layout.ts';

/** What the screen is for right now: my drawing, my guessing, or the turn is over and everybody looks. */
export type Role = 'draw' | 'guess' | 'look';

export interface DrawPlaces {
  /** The word, and under it the time. */
  head: Rect;
  /** Always 4 : 3, whole, as big as the rest allows. */
  paper: Rect;
  /** Everybody's face, name and points, where there is room: side by side, or one under the other. */
  people: (Rect & { list: boolean }) | null;
  /** The last guesses. */
  talk: Rect | null;
  /** Pen sizes, bucket, undo, redo, clear: exactly over the colours. */
  tools: Rect | null;
  /** All colours at once, `cols` side by side. */
  colors: (Rect & { cols: number }) | null;
  /** The field, or the words that I got it. */
  field: Rect | null;
  /** Who got what, when the turn is over: all that is not word or paper. */
  card: Rect | null;
}

const GAP = 8;
const FIELD = 52;
/** A face with name and points under it. */
const PEOPLE = 80;
const PERSON = { least: 32, most: 46 };
/** One line of talk. */
export const TALK_LINE = 26;
/** What stands over the list when a turn is over: what comes next, and whether all or nobody got it. */
export const VERDICT = 74;
/** The word alone, without the time. */
const ANSWER = 40;
const ROW = 34;
/** Twenty colours and the eraser. */
export const COLORS = 21;
const COLOR_MAX = 58;

const none = { people: null, talk: null, tools: null, colors: null, field: null, card: null } as const;

export function drawPlaces(stage: Rect, role: Role, people: number, button = 48): DrawPlaces {
  const beside = stage.w >= 560 && stage.w >= stage.h * 1.25;
  return beside ? sideBySide(stage, role, people, button) : oneColumn(stage, role, people, button);
}

/** With the keyboard open on a small phone every point goes to the paper. */
function measures(stage: Rect, button: number) {
  const tight = stage.h < 340;
  return { gap: tight ? 4 : GAP, high: tight ? 52 : button + 12 };
}

function grid(width: number, button: number): { cols: number; w: number; h: number } {
  const cols = [21, 11, 7].find((n) => width / n >= button) ?? 7;
  const cell = Math.min(COLOR_MAX, Math.floor(width / cols));
  return { cols, w: cols * cell, h: Math.ceil(COLORS / cols) * between(cell, 40, button + 4) };
}

/** From the lower edge up: what the thumb needs. Returns where the free part ends. */
function low(area: Rect, role: Role, button: number, gap: number): { floor: number } & Pick<DrawPlaces, 'tools' | 'colors' | 'field'> {
  let floor = area.y + area.h;
  if (role === 'guess') {
    const high = Math.max(FIELD, button);
    floor -= high;
    return { floor: floor - gap, tools: null, colors: null, field: rect(area.x, floor, area.w, high) };
  }
  const { cols, w, h } = grid(area.w, button);
  const x = area.x + (area.w - w) / 2;
  floor -= h;
  const colors = { ...rect(x, floor, w, h), cols };
  floor -= button + 4;
  return { floor: floor - gap, tools: rect(x, floor, w, button), colors, field: null };
}

function oneColumn(stage: Rect, role: Role, people: number, button: number): DrawPlaces {
  const { gap, high } = measures(stage, button);
  const head = rect(stage.x, stage.y, stage.w, role === 'look' ? ANSWER : high);
  const y = head.y + head.h + gap;
  const paperOf = (h: number) => { const w = Math.round((h * 4) / 3); return rect(stage.x + (stage.w - w) / 2, y, w, h); };
  const widest = Math.floor(stage.w * 0.75);
  const free = stage.y + stage.h - y;
  if (role === 'look') {
    // The names want a place too: the paper gives way until each has its row.
    const paper = paperOf(Math.floor(Math.min(widest, free * 0.6, Math.max(free * 0.3, free - GAP - VERDICT - people * ROW))));
    const from = y + paper.h + GAP;
    return { ...none, head, paper, card: rect(stage.x, from, stage.w, stage.y + stage.h - from) };
  }
  const { floor, ...rest } = low(stage, role, button, gap);
  // One line of talk always stays; the paper gives way for it.
  const paper = paperOf(Math.max(60, Math.min(widest, floor - y - TALK_LINE - 4)));
  const from = paper.y + paper.h + 4;
  const row = floor - from >= PEOPLE + GAP + TALK_LINE;
  const talk = row ? from + PEOPLE + GAP : from;
  return {
    ...none, head, paper, ...rest, people: row ? { ...rect(stage.x, from + 4, stage.w, PEOPLE), list: false } : null,
    talk: floor - talk >= TALK_LINE ? rect(stage.x, talk, stage.w, floor - talk) : null,
  };
}

/** A low, wide place: the paper as high as it goes, everything else in the column right of it. */
function sideBySide(stage: Rect, role: Role, people: number, button: number): DrawPlaces {
  const { gap, high } = measures(stage, button);
  const most = role === 'draw' ? 400 : 560;
  const least = between(stage.w * 0.3, 7 * button, most);
  const paperH = Math.min(stage.h, Math.floor((stage.w - least - 2 * GAP) * 0.75));
  const paperW = Math.round((paperH * 4) / 3);
  const column = Math.min(most, stage.w - paperW - 2 * GAP);
  // Paper and column are one block in the middle of the stage.
  const below = role === 'draw' ? grid(column, button).h + button + 4 : FIELD;
  const all = role === 'look' ? Math.max(paperH, Math.min(stage.h, 480)) : Math.min(stage.h, Math.max(paperH, high + 2 * gap + people * (PERSON.least + 4) + GAP + 3 * TALK_LINE + below));
  const x = stage.x + (stage.w - paperW - 2 * GAP - column) / 2;
  const top = stage.y + (stage.h - all) / 2;
  const paper = rect(x, top + (all - paperH) / 2, paperW, paperH);
  const side = rect(paper.x + paperW + 2 * GAP, top, column, all);
  const head = rect(side.x, side.y, side.w, role === 'look' ? ANSWER : high);
  const y = head.y + head.h + gap;
  if (role === 'look') return { ...none, head, paper, card: rect(side.x, y, side.w, side.y + side.h - y) };
  const { floor, ...rest } = low(side, role, button, gap);
  const free = floor - y;
  const row = Math.min(PERSON.most, Math.floor((free - GAP - 3 * TALK_LINE) / Math.max(1, people)));
  const list = row >= PERSON.least;
  const strip = !list && free >= PEOPLE + GAP + 2 * TALK_LINE;
  const from = list ? y + row * people + GAP : strip ? y + PEOPLE + GAP : y;
  return {
    ...none, head, paper, ...rest, people: list ? { ...rect(side.x, y, side.w, row * people), list } : strip ? { ...rect(side.x, y, side.w, PEOPLE), list } : null,
    talk: floor - from >= TALK_LINE ? rect(side.x, from, side.w, floor - from) : null,
  };
}
