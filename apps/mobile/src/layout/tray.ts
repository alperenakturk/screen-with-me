import type { Rect } from './room-layout.ts';

/** One reaction: tall and wide enough for a thumb that does not look. */
export const CELL = 54;
const PAD = 8;
/** Under the reactions, the dots that say how many pages there are. */
export const DOTS = 20;
/** The row of the party lights under them. */
export const PARTY = 56;
/** Eight beside each other where each still gets this much. */
const LEAST = 48;

export interface Tray {
  place: Rect;
  columns: 4 | 8;
  /** There was room for the party lights' row. */
  party: boolean;
  /** What the chat keeps meanwhile. */
  chat: Rect;
}

/**
 * The reactions stand on the message field and the chat moves up for them, so what was just written stays in sight.
 * `null`: two lines of the chat would not stay; then one row takes the field's place instead.
 */
export function trayPlace(chat: Rect | null, field: Rect | null, line: number, party = false): Tray | null {
  if (!chat || !field) return null;
  const w = Math.min(field.w, 460);
  const columns = w >= 8 * LEAST + 2 * PAD ? 8 : 4;
  const h = PAD + (8 / columns) * CELL + DOTS + (party ? PARTY : 0);
  const y = field.y - PAD - h;
  const left = Math.min(chat.h, y - 6 - chat.y);
  // Without room for all of it the reactions come first; the lights have their switch in "About this room" too.
  if (left < 2 * line) return party ? trayPlace(chat, field, line) : null;
  return { party, place: { x: field.x, y, w, h }, columns, chat: { ...chat, h: Math.floor(left) } };
}
