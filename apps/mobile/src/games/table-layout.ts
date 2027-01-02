import { VIDEO_MIN, type Rect } from '../layout/room-layout.ts';

/**
 * Where everything stands while a table is open. Like the room's layout: the window's size decides, no screen does its
 * own arithmetic, and nothing of ours ever touches the video. The video is whole or it is not there
 * (docs/internal/design/mobile-app-games.md §3).
 */
export interface TableWindow {
  width: number;
  height: number;
  insets: { top: number; right: number; bottom: number; left: number };
  /** Height the open keyboard covers; 0 = closed. */
  keyboard: number;
  /** The phone's text size; 1 = normal. */
  textScale: number;
}

export interface TableNeeds {
  /** The smallest place the game can be played on. With less, the video is not offered. */
  least: { w: number; h: number };
  /** The height the game would like to have; what is over goes to the video and the chat. */
  want: number;
  /** The person wants the video to stay. */
  keep: boolean;
  /** A video is on, but the person gave the game the whole screen: on a lying tablet the chat makes room too. */
  whole?: boolean;
  /** Then the chat is open at the right edge (`chatSheet`): this much of the width is its. */
  aside?: number;
}

export interface TableFrame {
  kind: 'phone' | 'lying' | 'tall' | 'wide';
  /** Height (and least width) of a button. */
  button: number;
  /** Back to the room, the game's name, the menu. */
  top: Rect;
  /** The game. */
  stage: Rect;
  video: Rect | null;
  /** There is room for the video: the menu offers it. */
  canKeep: boolean;
  /** The last message of the chat in one row. */
  strip: Rect | null;
  /** The whole chat beside the game. */
  panel: Rect | null;
}

const TABLET_WIDTH = 600;
const LYING_HEIGHT = 480;
/** The narrowest column that can hold a video 200 high. */
const VIDEO_COLUMN = Math.ceil((VIDEO_MIN * 16) / 9);
const PANEL_MIN = 220;
const GAP = 8;
/** The ticket at the end of a game (`result.tsx`). */
export const RESULT_HEIGHT = 160;

/** Height (and least width) of a button for the phone's text size. */
export const buttonOf = (textScale: number): number => (textScale >= 1.3 ? 56 : 48);
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
export const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export function tableFrame(window: TableWindow, needs: TableNeeds): TableFrame {
  const { insets, keyboard } = window;
  const width = window.width - insets.left - insets.right;
  const big = window.textScale >= 1.3;
  const button = buttonOf(window.textScale);
  const typing = keyboard > 0;
  const lying = window.height < LYING_HEIGHT;
  const tablet = !lying && width >= TABLET_WIDTH;
  const kind = lying ? 'lying' : !tablet ? 'phone' : width > window.height ? 'wide' : 'tall';
  const margin = tablet ? 20 : 12;
  // On a lying phone every point counts while somebody types: the row with the way back is gone until the keyboard is.
  const top = rect(insets.left + (tablet ? margin - 12 : 0), insets.top, width - (tablet ? 2 * margin - 24 : 0), lying && typing ? 0 : button);
  const y = lying && typing ? insets.top + 4 : top.y + top.h + (tablet ? GAP : 4);
  const floor = window.height - (typing ? keyboard + GAP : insets.bottom + (tablet ? margin : 4));
  const x = insets.left + margin;
  const w = width - 2 * margin;
  const base = { kind, button, top, strip: null, panel: null, video: null, canKeep: false } as const;

  if (lying || typing) return { ...base, stage: rect(x, y, w, floor - y) };
  const strip = big ? 60 : 52;

  if (kind === 'wide') {
    const column = between(w * 0.33, VIDEO_COLUMN, 420);
    const left = w - column - margin;
    const canKeep = left >= needs.least.w && floor - y >= needs.least.h;
    if (!canKeep) return { ...base, stage: rect(x, y, w, floor - y) };
    const side = x + left + margin;
    const high = Math.max(VIDEO_MIN, Math.floor((column * 9) / 16));
    const fits = floor - y >= high;
    if (needs.whole && needs.aside && fits && w - needs.aside >= needs.least.w) return { ...base, canKeep: true, stage: rect(x, y, w - needs.aside, floor - y) };
    if (needs.whole && fits && floor - y - GAP - strip >= needs.least.h) return { ...base, canKeep: true, stage: rect(x, y, w, floor - y - GAP - strip), strip: rect(x, floor - strip, w, strip) };
    const from = needs.keep ? y + high + margin : y;
    return {
      ...base, canKeep: fits, stage: rect(x, y, left, floor - y), video: needs.keep && fits ? rect(side, y, column, high) : null,
      panel: floor - from >= PANEL_MIN ? rect(side, from, column, floor - from) : null,
    };
  }

  // The video is as wide as the window and gives way first, down to YouTube's smallest; then the strip goes.
  const widest = Math.floor((width * 9) / 16);
  const canKeep = w >= needs.least.w && width >= VIDEO_COLUMN && floor - y - GAP - VIDEO_MIN >= needs.least.h;
  let from = y;
  let video: Rect | null = null;
  if (needs.keep && canKeep) {
    const high = between(floor - strip - GAP - needs.want - GAP - y, VIDEO_MIN, Math.max(VIDEO_MIN, widest));
    const wide = Math.min(width, Math.ceil((high * 16) / 9));
    video = rect(insets.left + (width - wide) / 2, y, wide, high);
    from = y + high + GAP;
  }
  const rest = floor - from;
  if (tablet && rest - needs.want - margin >= PANEL_MIN) {
    const stage = rect(x, from, w, needs.want);
    return { ...base, canKeep, video, stage, panel: rect(x, from + needs.want + margin, w, floor - from - needs.want - margin) };
  }
  const withStrip = rest - strip - GAP >= needs.least.h;
  return {
    ...base, canKeep, video, stage: rect(x, from, w, rest - (withStrip ? strip + GAP : 0)),
    strip: withStrip ? rect(x, floor - strip, w, strip) : null,
  };
}

/** The chat opened over a table: all of a phone's or an upright tablet's place, the right edge of a lying tablet, so that the board stays to be seen. */
export function chatSheet(all: Rect): Rect {
  const wide = all.w >= 960 && all.w > all.h;
  return wide ? rect(all.x + all.w - 440, all.y, 440, all.h) : all;
}

export interface BoardShape {
  cols: number;
  rows: number;
  /** The tray's edge around the squares. */
  rim: number;
  /** The biggest square worth having. */
  most: number;
  /** The smallest one that can still be played; 40 if not said. */
  least?: number;
}

export interface BoardPlaces {
  board: Rect;
  /** Side of a square, a whole number. */
  cell: number;
  /** The plates of the two players: the other one, me. */
  other: Rect;
  mine: Rect;
  /** The row of buttons (roll, play again); on a phone it stands under my plate. */
  actions: Rect;
}

const SQUARE = 40;
const PLATE = 48;
const PLATE_MAX = 76;
/** Two beside each other. */
const PLATE_ROW = 60;
/** Smaller squares than this say nothing of how a game ended. */
const SEEN = 20;
/** The narrowest column a face, a name and "Your turn" fit in. */
const PEOPLE_MIN = 180;

/** The least and the wished stage of a board, for `tableFrame`. */
export function boardNeeds(shape: BoardShape, width: number, button = PLATE): Omit<TableNeeds, 'keep'> {
  const square = shape.least ?? SQUARE;
  const cell = between(Math.floor((width - 24 - 2 * shape.rim) / shape.cols), square, shape.most);
  return {
    // At the least the two people stand side by side over the board.
    least: { w: shape.cols * square + 2 * shape.rim, h: shape.rows * square + 2 * shape.rim + PLATE + button + 2 * GAP },
    want: shape.rows * cell + 2 * shape.rim + 2 * PLATE + button + 3 * GAP + 24,
  };
}

/** `upright`: the people never beside the board, whatever the stage's form. */
export function boardPlaces(stage: Rect, shape: BoardShape, button = PLATE, upright = false): BoardPlaces {
  const { cols, rows, rim, most } = shape;
  const size = (w: number, h: number) => between(Math.floor(Math.min((w - 2 * rim) / cols, (h - 2 * rim) / rows)), 1, most);
  const under = size(stage.w, stage.h - 2 * PLATE - button - 3 * GAP);
  const beside = size(stage.w - 16 - between(stage.w * 0.36, PEOPLE_MIN, 280), stage.h);
  // The other one above, me below: as we sit. Where that makes the squares too small to play, side by side over the board.
  const over = size(stage.w, stage.h - PLATE - button - 2 * GAP);
  const row = under < (shape.least ?? SQUARE) && over > under && (upright || over > beside);
  if (beside > under && !upright && !row) {
    // A low, wide place: the board left, the people right of it.
    const cell = beside;
    const w = cols * cell + 2 * rim;
    const h = rows * cell + 2 * rim;
    const column = Math.min(320, stage.w - w - 16);
    const left = stage.x + (stage.w - w - 16 - column) / 2;
    const board = rect(left, stage.y + (stage.h - h) / 2, w, h);
    const side = board.x + board.w + 16;
    // The people stand from the board's upper edge to its lower one, or over the whole height beside a very low board.
    const high = Math.max(h, Math.min(stage.h, 2 * PLATE + button + 2 * GAP));
    const plate = Math.floor(between((high - button - 2 * GAP) / 2, PLATE, PLATE_MAX));
    const first = Math.round(stage.y + (stage.h - high) / 2);
    const other = rect(side, first, column, plate);
    const mine = rect(side, first + high - plate, column, plate);
    return { board, cell, other, mine, actions: rect(side, (other.y + plate + mine.y - button) / 2, column, button) };
  }
  if (row) {
    const cell = over;
    const w = cols * cell + 2 * rim;
    const h = rows * cell + 2 * rim;
    const plate = Math.floor(between(stage.h - h - button - 2 * GAP, PLATE, PLATE_ROW));
    const wide = Math.min(stage.w, Math.max(w, 340));
    const x = stage.x + (stage.w - wide) / 2;
    const half = Math.floor((wide - GAP) / 2);
    const y = stage.y + Math.max(0, Math.floor((stage.h - h - plate - button - 2 * GAP) / 2));
    const board = rect(stage.x + (stage.w - w) / 2, y + plate + GAP, w, h);
    return { board, cell, other: rect(x, y, half, plate), mine: rect(x + wide - half, y, half, plate), actions: rect(x, board.y + h + GAP, wide, button) };
  }
  const cell = under;
  const w = cols * cell + 2 * rim;
  const h = rows * cell + 2 * rim;
  const plate = Math.floor(between((stage.h - h - button - 3 * GAP) / 2, PLATE, PLATE_MAX));
  const all = h + 2 * plate + button + 3 * GAP;
  const y = stage.y + Math.max(0, Math.floor((stage.h - all) / 2));
  const wide = Math.min(stage.w, Math.max(w, 340));
  const x = stage.x + (stage.w - wide) / 2;
  const board = rect(stage.x + (stage.w - w) / 2, y + plate + GAP, w, h);
  const mine = rect(x, board.y + h + GAP, wide, plate);
  return { board, cell, other: rect(x, y, wide, plate), mine, actions: rect(x, mine.y + plate + GAP, wide, button) };
}

/** The end of a game: the ticket has a place of its own, so the finished board stays to be seen, a little smaller where it must. */
export function overPlaces(stage: Rect, shape: BoardShape, height: number, button = PLATE): { places: BoardPlaces; ticket: Rect } {
  const running = boardPlaces(stage, shape, button);
  if (running.mine.x >= running.board.x + running.board.w) {
    if (stage.h >= 2 * PLATE + height + 2 * GAP) {
      const places = boardPlaces(stage, shape, height);
      return { places, ticket: places.actions };
    }
    // Too low for the people and the ticket: the ticket says who won.
    const none = { ...running.other, h: 0 };
    return { places: { ...running, other: none, mine: none, actions: none }, ticket: rect(none.x, stage.y + (stage.h - height) / 2, none.w, height) };
  }
  const above = { ...stage, h: stage.h - height - GAP };
  let places = boardPlaces(above, shape, 0, true);
  if (places.cell < SEEN) {
    // The board counts for more than the names: the ticket says who won.
    const cell = between(Math.floor(Math.min((above.w - 2 * shape.rim) / shape.cols, (above.h - 2 * shape.rim) / shape.rows)), 1, shape.most);
    const [w, h] = [shape.cols * cell + 2 * shape.rim, shape.rows * cell + 2 * shape.rim];
    const none = { ...places.other, h: 0 };
    places = { board: rect(stage.x + (stage.w - w) / 2, stage.y, w, h), cell, other: none, mine: none, actions: none };
  }
  const low = Math.max(places.mine.y + places.mine.h, places.board.y + places.board.h) + GAP;
  // What is left over goes above and below, so the ticket never hangs far from the board.
  const spare = Math.max(0, Math.floor((stage.y + stage.h - low - height) / 2));
  return { places, ticket: rect(stage.x, low + Math.min(spare, 24), stage.w, height) };
}

const BETWEEN = 14;
/** `n` boards, each under a head `head` high, from the top, in as many columns as make them largest. `cell`: side of a square; `h`: all together. */
export function gridOf(n: number, place: Rect, { cols, rows: high, rim, most }: BoardShape, head: number): { cell: number; h: number; places: Rect[] } {
  /** Between two columns: more than between two squares, or two boards run into one. */
  const beside = between(place.w * 0.05, BETWEEN, 40);
  const sizes = Array.from({ length: Math.max(1, n) }, (_, i) => {
    const columns = i + 1;
    const rows = Math.ceil(n / columns);
    const w = (place.w - (columns - 1) * beside) / columns;
    const h = (place.h - (rows - 1) * BETWEEN) / rows - head;
    return { columns, rows, w, cell: between(Math.floor(Math.min((w - 2 * rim) / cols, (h - 2 * rim) / high)), 1, most) };
  });
  const { columns, rows, w, cell } = sizes.reduce((best, one) => (one.cell > best.cell ? one : best));
  const tall = head + cell * high + 2 * rim;
  // A name needs more width than small squares; no more than there is.
  const wide = Math.min(w, Math.max(cell * cols + 2 * rim, 150));
  return {
    cell, h: rows * tall + (rows - 1) * BETWEEN,
    places: Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / columns);
      const here = Math.min(columns, n - row * columns);
      const left = place.x + (place.w - here * wide - (here - 1) * beside) / 2;
      return { x: Math.round(left + (i % columns) * (wide + beside)), y: Math.floor(place.y + row * (tall + BETWEEN)), w: Math.floor(wide), h: tall };
    }),
  };
}
