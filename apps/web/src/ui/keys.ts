// Card KB1 (owner, 22 Nov 2026): "every shortcut works without clicking first". One key router for the room, heard
// before every other key listener (the window's capture phase, added when this module loads), with one priority:
//   1. typing in a text box (input, textarea, select, contenteditable): the key is the box's, nothing else runs;
//   2. an open dialog, menu or list: their own keys (arrows, Enter, Esc …);
//   3. the open game (in the video's place or a free frame) and its How-to-play cards: every key it uses, without a
//      click on it;
//   4. a focused tab list, radio group, slider or grid keeps its arrows, Space and Enter (a keyboard user's way round);
//   5. the room's video keys (Space / K play-pause, ← / → seek, ↑ / ↓ Shorts, T cinema mode).
// Keys nobody here claims (Enter, 1–8, P, M, push-to-talk, ?, Esc) go on to their own listeners as before. A claimed
// key stops there (`stopImmediatePropagation`), so a letter typed into Five Frames never also opens cinema mode.
import { debugHooks } from '../debug-lab.ts';

/** A game that takes keys while it is open (registered by the game, removed when it closes). */
export interface GameKeys {
  /** Short name for the lab's `keys.map` ("fiveFrames"). */
  id: string;
  /** Which keys it takes, for `keys.map` ("letters, Enter, Backspace"). */
  keys: string;
  /** The game's box (the game counts as open while it is on the page). */
  root: HTMLElement;
  /** True when it uses this key now (it is shown, a round is on, no cards over it …). */
  wants(event: KeyboardEvent): boolean;
  run(event: KeyboardEvent): void;
}

/** One of the room's own keys. `run` returns false when it does nothing now (the key then goes on). */
export interface RoomKey {
  id: string;
  run(event: KeyboardEvent): boolean;
}

const games: GameKeys[] = [];
const room: RoomKey[] = [];
/** Who took the last key, for the lab and the harness. */
let lastRoute = '';

/** Real text entry: the key belongs to the box. (A word game's board is `[data-takes-keys]` but not a text box.) */
export function isTextBox(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (!(target instanceof HTMLInputElement)) return false;
  return !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset', 'image'].includes(target.type);
}

/** Something modal is open, or the key goes to a dialog or a menu (they keep every key). */
function dialogOwns(target: EventTarget | null): boolean {
  if (document.querySelector('.dialog-backdrop:not([hidden]), .recap-backdrop, dialog[open]')) return true;
  return target instanceof Element && target.closest('[role="dialog"], [role="menu"], [role="listbox"], .lab-drawer') !== null;
}

/** A focused widget that moves with the arrows (tabs, a radio group, a slider, a grid) keeps them, Space and Enter. */
const WIDGET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' ', 'Enter']);
function widgetOwns(event: KeyboardEvent): boolean {
  const target = event.target;
  return WIDGET_KEYS.has(event.key) && target instanceof Element && target.closest('[role="tablist"], [role="radiogroup"], [role="slider"], [role="grid"]') !== null;
}

/**
 * A keyboard user's focused button keeps Space / Enter (it presses the button); one that got the focus from a mouse
 * click gives them up. "Keyboard user" = a Tab was pressed since the last mouse press or move (as `fullscreen.ts`
 * `tabbing`); `:focus-visible` alone also matched a mouse-clicked "Play now" after typing in the link box.
 */
let tabbing = false;
/** A Tab was pressed since the last mouse press or move (shared with `fullscreen.ts`'s rail and R26). */
export const isTabbing = (): boolean => tabbing;
function keyboardButton(target: EventTarget | null): boolean {
  if (!tabbing || !(target instanceof HTMLElement)) return false;
  return target.matches('button, a[href], summary, [role="button"], input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"]');
}

/** The game registered last (the one opened last) asks first. */
function pickGame(event: KeyboardEvent): GameKeys | null {
  for (let i = games.length - 1; i >= 0; i--) if (games[i]!.root.isConnected && games[i]!.wants(event)) return games[i]!;
  return null;
}

function claim(event: KeyboardEvent, who: string): void {
  event.preventDefault();
  event.stopImmediatePropagation();
  lastRoute = `${event.key} → ${who}`;
}

/** The router itself (exported for the unit test). */
export function routeKey(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || event.key === 'Process') return;
  const target = event.target;
  if (isTextBox(target)) {
    lastRoute = `${event.key} → typing`;
    return;
  }
  if (dialogOwns(target)) {
    lastRoute = `${event.key} → dialog`;
    return;
  }
  const game = pickGame(event);
  if (game) {
    claim(event, `game ${game.id}`);
    game.run(event);
    return;
  }
  if (widgetOwns(event)) {
    lastRoute = `${event.key} → widget`;
    return;
  }
  // A button the keyboard user Tabbed to keeps Space and Enter.
  if ((event.key === ' ' || event.key === 'Enter') && keyboardButton(target)) {
    lastRoute = `${event.key} → button`;
    return;
  }
  for (const key of room) {
    if (key.run(event)) {
      claim(event, `room ${key.id}`);
      return;
    }
  }
  lastRoute = `${event.key} → -`;
}

if (typeof window !== 'undefined') {
  addEventListener('keydown', routeKey, true);
  addEventListener('keydown', (event) => event.key === 'Tab' && (tabbing = true), true);
  addEventListener('pointerdown', () => (tabbing = false), true);
  addEventListener('mousemove', () => (tabbing = false), { capture: true, passive: true });
}

/** Card SET1: the search box that takes the focus when the room opens (sources.ts `ready`). */
let readyBox: HTMLInputElement | null = null;
export function setReadyBox(box: HTMLInputElement): void {
  readyBox = box;
}

/**
 * Card SET1b: the search box gives the focus up while nothing is typed in it, so the room's keys (Space, arrows, T)
 * work without a click: a video started (room.ts `applyState`) or a game opened (`addGameKeys`).
 */
export function releaseReadyBox(): void {
  if (readyBox && document.activeElement === readyBox && !readyBox.value) readyBox.blur();
}

/**
 * A game takes its keys while it is open; returns the cleanup (call it when the game closes). Card SET1: a game that
 * opens while that search box holds the focus with nothing typed in it takes the focus away from it, so its letters
 * reach the game (someone else may start a word game before I click anything).
 */
export function addGameKeys(game: GameKeys): () => void {
  releaseReadyBox();
  games.push(game);
  return () => {
    const at = games.indexOf(game);
    if (at >= 0) games.splice(at, 1);
  };
}

/** One of the room's keys (in the order they are asked). Returns the cleanup. */
export function addRoomKey(key: RoomKey): () => void {
  room.push(key);
  return () => {
    const at = room.indexOf(key);
    if (at >= 0) room.splice(at, 1);
  };
}

/** No modifier held (Shift allowed only where `shift` is true). */
export function plainKey(event: KeyboardEvent, shift = false): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && (shift || !event.shiftKey);
}

let roomInfo: () => Record<string, unknown> = () => ({});
/** The room adds what its keys change (paused, the Shorts view …) to `keys.map`, so a harness can see the effect. */
export function setKeyInfo(fn: () => Record<string, unknown>): void {
  roomInfo = fn;
}

/** The active table, top priority first (Test Lab `keys.map`, the harness). */
export function keyMap(): { order: string[]; games: { id: string; keys: string; open: boolean }[]; room: string[]; last: string; now: Record<string, unknown> } {
  return {
    order: ['typing', 'dialog', 'game', 'widget', 'room'],
    games: games
      .slice()
      .reverse()
      .map((g) => ({ id: g.id, keys: g.keys, open: g.root.isConnected && g.root.closest('[hidden]') === null })),
    room: room.map((k) => k.id),
    last: lastRoute,
    now: roomInfo(),
  };
}

if (typeof window !== 'undefined') {
  debugHooks.register('keys', () => ({
    commands: [
      {
        id: 'keys.map',
        tab: 'status',
        run: () => {
          const text = JSON.stringify(keyMap());
          return { en: text, tr: text };
        },
      },
    ],
  }));
}
