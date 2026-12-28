import { roomLayout, type LayoutInput, type Rect, type RoomLayout } from '../layout/room-layout.ts';

/** The games' places in the room, taken out of what `roomLayout` gives to the chat. Whole numbers in, whole numbers out. */
export const ROW = 60;
const GAP = 8;
/** One line of the chat; less is not worth showing. */
const LINE = 24;
/** The invitation's button, where nobody else is here. */
const INVITE = 58;

export interface RowPlaces { row: Rect | null; chat: Rect | null; alone: Rect | null }

/** The row stands at the top of the chat, or of the invitation. `row: null`: there is no room for it here. */
export function rowPlace({ chat, alone }: Pick<RoomLayout, 'chat' | 'alone'>, textScale: number): RowPlaces {
  const from = chat ?? alone;
  if (!from || from.h < ROW) return { row: null, chat, alone };
  const least = chat ? LINE * Math.max(1, textScale) : INVITE;
  const left = { ...from, y: from.y + ROW + GAP, h: from.h - ROW - GAP };
  const rest = left.h >= least ? left : null;
  return { row: { ...from, h: ROW }, chat: chat && rest, alone: chat ? alone : rest };
}

/**
 * The room with the way to a game in it. `notice`: what the room says comes first, or it may give way to that row, because
 * the smallest phones have one row left beside a Short. It gives way only where the row fits then. `null`: there is no game.
 */
export function roomWithRow(input: LayoutInput, notice: 'first' | 'may give way' | null): RowPlaces & { layout: RoomLayout } {
  const full = roomLayout(input);
  if (notice === null) return { layout: full, row: null, chat: full.chat, alone: full.alone };
  const places = rowPlace(full, input.textScale);
  if (places.row || notice === 'first' || input.notice === 'none') return { layout: full, ...places };
  const quiet = roomLayout({ ...input, notice: 'none' });
  const without = rowPlace(quiet, input.textScale);
  return without.row ? { layout: quiet, ...without } : { layout: full, ...places };
}

export interface ChatPlaces { bar: Rect | null; chat: Rect | null; field: Rect }

/** The room's chat at a table: what the room asks right now, the lines, the message field at the lower edge. */
export function chatPlaces(place: Rect, asks: boolean, textScale: number): ChatPlaces {
  const scale = Math.max(1, textScale);
  const big = textScale >= 1.3;
  const x = place.x + 16;
  const w = place.w - 32;
  const high = big ? 62 : 52;
  const field = { x, y: place.y + place.h - high - 12, w, h: high };
  const button = big ? 56 : 48;
  const bar = { x: x + 8, y: place.y + 12, w: w - 16, h: Math.round(w - 16 >= 330 * scale ? button : button + 28 * scale) };
  const asked = asks && bar.y + bar.h + GAP <= field.y;
  const top = asked ? bar.y + bar.h + GAP : place.y + 8;
  const chat = { x: x + 8, y: top, w: w - 16, h: field.y - 10 - top };
  return { bar: asked ? bar : null, chat: chat.h >= LINE * scale ? chat : null, field };
}
