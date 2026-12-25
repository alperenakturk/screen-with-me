import type { Rect } from './room-layout.ts';

/** One reaction: tall and wide enough for a thumb that does not look. */
export const CELL = 54;
const PAD = 8;
/** Under the reactions, the dots that say how many pages there are. */
export const DOTS = 20;
/** Eight beside each other where each still gets this much. */
const LEAST = 48;

export interface Tray {
  place: Rect;
  columns: 4 | 8;
  /** What the chat keeps meanwhile. */
  chat: Rect;
}

/**
 * The reactions stand on the message field and the chat moves up for them, so what was just written stays in sight.
 * `null`: two lines of the chat would not stay; then one row takes the field's place instead.
 */
export function trayPlace(chat: Rect | null, field: Rect | null, line: number): Tray | null {
  if (!chat || !field) return null;
  const w = Math.min(field.w, 460);
  const columns = w >= 8 * LEAST + 2 * PAD ? 8 : 4;
  const h = PAD + (8 / columns) * CELL + DOTS;
  const y = field.y - PAD - h;
  const left = Math.min(chat.h, y - 6 - chat.y);
  if (left < 2 * line) return null;
  return { place: { x: field.x, y, w, h }, columns, chat: { ...chat, h: Math.floor(left) } };
}
