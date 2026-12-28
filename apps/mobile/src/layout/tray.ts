import type { Rect } from './room-layout.ts';

/** One reaction: tall and wide enough for a thumb that does not look. */
export const CELL = 54;
const PAD = 8;
/** Under the reactions, the dots that say how many pages there are. */
export const DOTS = 20;
/** A row under them: the party lights, or what else can be done with a message. */
export const ROW = 60;
/** One row of names. */
const NAMES = 46;
/** Eight beside each other where each still gets this much. */
const LEAST = 48;

export interface Tray {
  place: Rect;
  columns: 4 | 8;
  /** There was room for the row under them. */
  row: boolean;
  /** What the chat keeps meanwhile. */
  chat: Rect;
}

/**
 * The reactions stand on the message field and the chat moves up for them, so what was just written stays in sight.
 * `null`: two lines of the chat would not stay; then one row takes the field's place instead. `row`: `may` be left out where
 * it has no room (the lights have their switch in "About this room" too), or `must` be there.
 */
export function trayPlace(chat: Rect | null, field: Rect | null, line: number, row: 'may' | 'must' | null = null, emojis = true): Tray | null {
  if (!chat || !field) return null;
  const w = Math.min(field.w, 460);
  const columns = w >= 8 * LEAST + 2 * PAD ? 8 : 4;
  const h = (emojis ? PAD + (8 / columns) * CELL + DOTS : 0) + (row ? ROW : 0);
  const y = field.y - PAD - h;
  const left = Math.min(chat.h, y - 6 - chat.y);
  if (left < 2 * line) return row === 'may' ? trayPlace(chat, field, line) : null;
  return { row: row !== null, place: { x: field.x, y, w, h }, columns, chat: { ...chat, h: Math.floor(left) } };
}

/** The names that can be called while somebody writes "@": one row on the message field, in the chat's place where it has no line left for itself. */
export function namesPlace(chat: Rect | null, field: Rect | null, line: number): { place: Rect; chat: Rect | null } | null {
  if (!chat || !field) return null;
  const y = field.y - PAD - NAMES;
  const left = Math.min(chat.h, y - 4 - chat.y);
  return y < chat.y - PAD ? null : { place: { x: field.x, y, w: field.w, h: NAMES }, chat: left < line ? null : { ...chat, h: Math.floor(left) } };
}
