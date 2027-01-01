import type { Rect } from './room-layout.ts';

/** One reaction: tall and wide enough for a thumb that does not look. */
export const CELL = 54;
/** Where a few points are missing for the three ways. */
const CLOSE = 48;
const PAD = 8;
/** Under the reactions, the dots that say how many pages there are. */
export const DOTS = 20;
/** In their place where there is room: the ways to the faces, the hands and the room's own emojis. */
export const TABS = 48;
/** A row under them: the party lights, or what else can be done with a message. */
export const ROW = 60;
/** One row of names. */
const NAMES = 46;
/** Eight beside each other where each still gets this much. */
const LEAST = 48;

export interface Tray {
  place: Rect;
  columns: 4 | 8;
  /** How high one reaction is. */
  cell: number;
  /** There was room for the row under them. */
  row: boolean;
  /** There was room for the three ways; else dots count the pages. */
  tabs: boolean;
  /** What the chat keeps meanwhile; `null`: the tray has all of its place. */
  chat: Rect | null;
}

/**
 * The reactions stand on the message field and the chat moves up for them, so what was just written stays in sight.
 * `null`: two lines of the chat would not stay; then one row takes the field's place instead. `row`: `may` be left out where
 * it has no room (the lights have their switch in "About this room" too), or `must` be there. The three ways come before the lights.
 * `cover`: for the whole room the chat may give up its place, so that a narrow phone has the three ways too.
 */
export function trayPlace(chat: Rect | null, field: Rect | null, line: number, row: 'may' | 'must' | null = null, emojis = true, cover = false): Tray | null {
  const ways = emojis ? [true, false] : [false];
  const tries = [...ways.map((tabs) => ({ tabs, row: row !== null })), ...(row === 'may' ? ways.map((tabs) => ({ tabs, row: false })) : [])].sort((a, b) => Number(b.tabs) - Number(a.tabs));
  for (const [i, one] of tries.entries()) {
    const tray = placed(chat, field, line, one, emojis) ?? (cover && one.tabs !== tries[i + 1]?.tabs ? placed(chat, field, line, one, emojis, CELL) ?? (one.tabs ? placed(chat, field, line, one, emojis, CLOSE) : null) : null);
    if (tray) return tray;
  }
  return null;
}

function placed(chat: Rect | null, field: Rect | null, line: number, { row, tabs }: { row: boolean; tabs: boolean }, emojis: boolean, all?: number): Tray | null {
  if (!chat || !field) return null;
  const w = Math.min(field.w, 460);
  const columns = w >= 8 * LEAST + 2 * PAD ? 8 : 4;
  const cell = all ?? CELL;
  const h = (emojis ? PAD + (8 / columns) * cell + (tabs ? TABS : DOTS) : 0) + (row ? ROW : 0);
  const y = field.y - PAD - h;
  const left = Math.min(chat.h, y - 6 - chat.y);
  if (all ? y < chat.y - PAD : left < 2 * line) return null;
  return { row, tabs, cell, place: { x: field.x, y, w, h }, columns, chat: all ? null : { ...chat, h: Math.floor(left) } };
}

/** The names that can be called while somebody writes "@": one row on the message field, in the chat's place where it has no line left for itself. */
export function namesPlace(chat: Rect | null, field: Rect | null, line: number): { place: Rect; chat: Rect | null } | null {
  if (!chat || !field) return null;
  const y = field.y - PAD - NAMES;
  const left = Math.min(chat.h, y - 4 - chat.y);
  return y < chat.y - PAD ? null : { place: { x: field.x, y, w: field.w, h: NAMES }, chat: left < line ? null : { ...chat, h: Math.floor(left) } };
}
