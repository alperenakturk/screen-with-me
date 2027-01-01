// The in-room games hub (PlayWithMe, concept D of docs/internal/games-hub.md). 🎮 opens the hub: what's new, the
// room's tables (who is at each, Open / Join) and "new table". A room holds up to MAX_TABLES tables at once; each
// table is one game running in its own server object (the room only lists them). I have at most one table open at a
// time, in a game window with two placements (remembered per game, `gamePlace:<kind>`; defaults from the catalog):
// "float" a free window anywhere on the page (drag by its head, resize from its corner; in fullscreen it moves into
// the fullscreen view and stays free there; an island on the film page) and "stage" in the video's place. The free
// window keeps the game's own shape (catalog `size`) and only grows or shrinks in proportion. In every placement the
// game is fitted to its box (`refit`): smaller than the room its layout needs (`fit`), or still overflowing, the
// whole game is scaled down, so nothing ever scrolls. Narrow screens: "below" the video (the rest of the screen) or
// "large" (the whole screen). ✕ only minimizes it, in every game (owner, 4 Nov 2026: a game window's ✕ never closes or
// deletes a game): still connected, still "at" the table, a solo game keeps its state. "Leave table" (tables only) and
// "End table" (its opener or the host) are their own buttons and ask first while a game is in progress; solo games have
// no close at all (their own "Start over" is the only reset). Closing the tab while my table's game is in progress asks
// "are you sure?" (`beforeunload`, `live.ts`).

import { slideIn } from './motion.ts';
import { CLASSICS_SIZES, GAME_CATALOG, LATEST_NEWS, SOLO_CATALOG, isSoloKind, unseenNews, type SoloKind, type SoloRoom } from '@swm/shared/games/catalog';
import { personOf, type Avatar, type ClientMessage, type Member, type RoomGame, type RoomGameKind } from '@swm/shared/protocol';
import { hasMouse, isPhoneLayout, isSideways, isTouch, onPhoneLayout, onTabletUpright } from '../device.ts';
import { el } from '../dom.ts';
import { lang, t } from '../i18n.ts';
import { playSound } from '../sound.ts';
import { load, save } from '../storage.ts';
import { avatarNode } from '../ui/avatar.ts';
import { icon, type IconName } from '../ui/icons.ts';
import { confirmDialog } from '../ui/confirm.ts';
import { gameLive } from './live.ts';
import { debugHooks } from '../debug-lab.ts';
import { loadChunk, whenIdle } from '../ui/lazy.ts';
import { frameOwner } from '../ui/frame-owner.ts';
import { createSilent } from '@swm/shared/silent';
import { dockedBy, dockState, dockVideo, undockVideo } from '../ui/video-dock.ts';
import type { WindowLab } from './lab-tools.ts';
import './stage.css';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

const ICONS: Record<RoomGameKind, IconName> = { xox: 'game-xox', four: 'game-four', draw: 'game-draw', quiz: 'game-quiz', poker: 'game-poker', classics: 'game-four', sea: 'game-sea', duel: 'game-duel' };
export const gameIcon = (kind: RoomGameKind): SVGSVGElement => icon(ICONS[kind]);
/** Solo games have an emoji until the games gallery (card GG) gives every game its cover. */
const SOLO_GLYPH: Record<SoloKind, string> = { snack: '🍿', garden: '🌱', word: '🎟️' };
const soloIcon = (kind: SoloKind): HTMLElement => el('span', { class: 'hub-glyph', 'aria-hidden': 'true' }, SOLO_GLYPH[kind]);

/** A game the window can show: a room game (a table) or a solo game played on the side. */
type Kind = RoomGameKind | SoloKind;
const catalogOf = (kind: Kind) => (isSoloKind(kind) ? SOLO_CATALOG[kind] : GAME_CATALOG[kind]);

/** What's new I have seen (the newest note's version). */
const SEEN_KEY = 'opt:gamesSeen';

type Place = 'float' | 'stage';
const PLACES: readonly Place[] = ['float', 'stage'];
/**
 * The owner's decisions (0.9.97.112) that need every game to read well in the video's place on a laptop (card .113:
 * games-sweep's 13 px rule in a 914 × 454 frame): the tables always play there, without the switch, and a side game with
 * no room beside the video opens there too. Off until then: the tables keep the catalog's free window and the switch,
 * and a side game with no room beside the video opens as its free window at the right edge.
 */
const STAGE_READY = true;
/**
 * GW-BIG (owner, 6 Dec 2026, GW-EVAL `design/games/framed-tables.md`): on a computer or tablet a table plays only in the
 * video's place or in ⤢ big mode (the room's cinema mode); GW3's 🪟 frame for tables is gone (in a free window three
 * tables fell under 13 px on a laptop and covered the chat). With DOCK2 my video keeps playing beside it. In the Shorts
 * view a table takes me to the room view (`exitShorts`) and back when it goes. No game ever asks for the browser's full
 * screen. Narrow screens (phones, PH2's Games tab) keep their own placements; side games keep their free windows.
 */
/** The placement I picked for a game with the switch (null: none yet). */
const savedPlace = (kind: Kind): Place | null => {
  const saved = load(`gamePlace:${kind}`);
  // "side" (0.9.91.8–0.9.91.9) became the free window.
  if (saved === 'side') return 'float';
  return PLACES.includes(saved as Place) ? (saved as Place) : null;
};
/**
 * The free window's spot on the screen, as a share of the free room (0–1), per game, once I moved or resized it.
 * 0.9.97.112 (owner): spots saved before (`gameFloat:spot`, `gameFloat:spot:<kind>`) are left behind once, so every
 * game first opens in its new home: the column right of the video (`homeBox`).
 */
const spotKey = (kind: Kind) => `gameFloat:at:${kind}`;
/** Where a free window opens when there is no room beside the video (the video's fullscreen, a tablet): the right edge. */
const SPOT_HOME = { x: 1, y: 0.5 };
/** Gap left between the free window and a YouTube player it settles beside. */
const BESIDE_GAP = 4;
/** A dragged window stays on its side of the YouTube player until another side is this much nearer (no jumping). */
const SIDE_STICK = 160;
/** The free window's zoom per game (what I last dragged it to; empty = the game's own size). */
const zoomKey = (kind: Kind) => `gameFloat:zoom:${kind}`;
/** Gap kept between the free window and the screen's edges. */
const EDGE = 8;
/** `overTabs`: a home over the Queue / People tabs (GL5T: an upright tablet); `roomy`: 1 a no-op step since ROOM2 (QA7 dropped 2, which hid the panel's tabs). */
type Box = { left: number; top: number; width: number; height: number; overTabs?: boolean; roomy?: 0 | 1; tight?: boolean };
/** The least zoom at which a strip of the screen still counts as room for the free window (tablets, YouTube). */
const MIN_ZOOM = 0.45;
/**
 * QA-5 (QA4 sweep): a side game's home on a computer keeps this much of the chat in view above it when the game still
 * gets its smallest readable size below (at 1920 × 1080 the chat was down to one line).
 */
const CHAT_KEEP = 200;
/**
 * QA-G1 (25 Nov sweep: the window covered the message box at 1366 × 768 and the tabs on tablets): a side game's home
 * keeps clear of the side panel's tabs and message box, shrinking to at most this share of its smallest readable size
 * where the space between them is shorter (13 px text stays ≥ 11 px).
 */
const SQUEEZE = 0.85;
/** GL5: a side game's window under this share of its design width lays the game out at its own size (`snug`). */
const SNUG = 0.98;
/** PROP: the most the video's place scales a game up, and the free window's head + border its `size` includes. */
const MAX_STAGE = 2.2;
const CHROME_W = 2;
const CHROME_H = 52;
/**
 * GFIT1 (owner, 21 Nov 2026: "in every game the right column is too wide and the game too narrow"): a game that says it
 * can fill the video's place (`data-fill` on its root, set in the game's own file) is laid out at the box itself instead
 * of its design shape: its board / play area takes what is left beside one narrow side column (`--game-side`, stage.css).
 * The box is read at this size: smaller boxes lay out at their own size (scale 1, shrunk only if something overflows),
 * bigger ones scale the layout up in proportion, at most `MAX_FILL`, so text grows with the screen but never balloons.
 */
const FILL_BASE: readonly [number, number] = [1000, 560];
const MAX_FILL = 1.6;
/** The game is never shown smaller than this share of its layout (tiny boxes fall back to it). */
const MIN_FIT = 0.4;
/** PH2: the game's height on a phone's whole screen (a 390 × 664 page less the head), for games laid out for it. */
const TAB_H = 600;
/**
 * PH2: the games with a layout of their own for the phone's Games tab: they fill the panel as it is (Game Studio).
 * QA-4 (QA4 sweep): Tic-tac-toe and Four in a Row are Classics' own board page (`.mt`) opened as tables of their own; left
 * out here they were scaled to 0.75 of the phone's whole-screen height, so their 44 px Easy / Medium / Just watch were 33.
 */
const TAB_LAYOUT = new Set<string>(['classics', 'xox', 'four', 'quiz', 'poker', 'duel', 'draw', 'sea', 'word', 'snack', 'garden']);
/** Boxes inside a game that clip what doesn't fit: they count when fitting the game. */
const FIT_INSIDE = '.draw-overlay, .quiz-main, .pk-fit, .sb, .sb-rows, .wg, .ff';
const readPair = (key: string): { x: number; y: number } | null => {
  try {
    const saved = JSON.parse(load(key) || 'null') as { x?: unknown; y?: unknown } | null;
    if (saved && typeof saved.x === 'number' && typeof saved.y === 'number' && Number.isFinite(saved.x + saved.y)) return { x: saved.x, y: saved.y };
  } catch {
    // Fall back to the default.
  }
  return null;
};

export interface StageOptions {
  /** The video's box (.player-wrap): the stage and invite cards go here (islands in the shell by themselves). */
  wrap: HTMLElement;
  /** 🎮 under the video, and the hub popover it opens. */
  button: HTMLButtonElement;
  menu: HTMLElement;
  /** More 🎮 buttons that open the same hub (the Shorts bar's, 0.9.91.13): the hub moves next to the one pressed. */
  extraButtons?: HTMLButtonElement[];
  /** Sends on the room connection; false when it is not open (the message is lost). */
  send: (message: ClientMessage) => boolean | void;
  me: () => { id: string | null; name: string; avatar: Avatar };
  /** Am I the host (the host can close any table). */
  amHost: () => boolean;
  /** The room's people (who is at which table). */
  members: () => readonly Member[];
  /** BLOCK2: somebody I blocked for me. */
  blocked: (member: Member) => boolean;
  /** A grey line in the chat (room actions). */
  activity: (text: () => string) => void;
  /** A short bubble by 🎮. */
  hint: (text: string) => void;
  /** What a solo game needs from the room: is the video playing, how many others are here / in voice with me. */
  room: () => SoloRoom;
  /**
   * 0.9.97.114 (owner): pauses the room's video the way a press of ⏸ would (the sync engine sends it to everyone; the
   * server stays the source of truth). False when nothing played or I may not control it (host-only rooms).
   */
  pauseVideo?: () => boolean;
}

/** The Test Lab is switched on in this tab (the same switch `debug-lab.ts` keeps). */
const labIsOn = (): boolean => {
  try {
    return sessionStorage.getItem('swm:debug') == '1';
  } catch {
    return false;
  }
};

export function createGameStage(opts: StageOptions) {
  const silent = createSilent();
  const { wrap, button, menu, send } = opts;
  /** The room as the side games see it (the Test Lab can make them act as if the film played). */
  let labRoom: ((room: SoloRoom) => SoloRoom) | null = null;
  const soloRoom = () => (labRoom ? labRoom(opts.room()) : opts.room());
  let tables: RoomGame[] = [];
  /** The table I have open (mounted even while minimized) and its close function. */
  let current: RoomGame | null = null;
  let unmount: (() => void) | null = null;
  /**
   * GL8: every open (a table or a side game) takes the next number; after its chunk has loaded only the newest one
   * mounts. Two opens could overlap while a chunk loaded (the welcome reopening my game after a reload while I opened
   * it too; a table replaced by a newer one), and Vite's preload can resolve the newer import first: the older one
   * then mounted over it (its board in place of the live one, its Test Lab hooks over the live ones) and stopped at
   * once, which left a dead board, lost the table's lab commands and, for a side game, a second copy that saw the
   * first one's tab lock and showed "open in another tab".
   */
  let openSeq = 0;
  /** I asked for a new table: open it for me as soon as the room lists it. */
  let wanted: RoomGameKind | null = null;
  /** When I asked (a request older than WANTED_MS is forgotten), and whether it still has to go out. */
  let wantedAt = 0;
  let wantedUnsent = false;
  const WANTED_MS = 20_000;
  /** The solo game I have open instead of a table (mounted even while minimized: it keeps earning). */
  let solo: SoloKind | null = null;
  /** The game the window shows now. */
  const shownKind = (): Kind | null => current?.kind ?? solo;

  const titleText = el('b', { class: 'game-stage-title-text' });
  const titleIcon = el('span', { class: 'game-stage-title-icon', 'aria-hidden': 'true' });
  // GP1: the "Video paused for the game" note shows in the title line for a moment (the label redraws leave it); QA-9:
  // beside the name, in the place of "· started by …" (stage.css `.noting`).
  const titleNote = el('b', { class: 'game-stage-title-text game-paused-note', role: 'status', hidden: '' });
  const title = el('span', { class: 'game-stage-title' }, titleIcon, titleText, titleNote);
  // Head buttons: icon + text (icon only on phones).
  const headButton = (glyph: string, cls = '') => {
    const text = el('span', { class: 'game-head-text' });
    // QA-G7: a short word a touch tablet shows when the full words don't fit (`head-short`).
    const short = el('span', { class: 'game-head-short', 'aria-hidden': 'true' });
    const node = el('button', { type: 'button', class: `btn small-btn ${cls}` }, el('span', { 'aria-hidden': 'true' }, glyph), text, short);
    return { node, label: (value: string) => ((text.textContent = ` ${value}`), (node.title = value)), short: (value: string) => (short.textContent = ` ${value}`) };
  };
  const hubButton = headButton('🎮', 'game-hub-open');
  const minimizeButton = headButton('✕', 'game-minimize');
  const leaveButton = headButton('↩', 'game-leave');
  const endButton = headButton('⏹', 'game-end');
  // QA2 (Planner's pick 1): an upright phone's head is one row, [video thumbnail = back] [name] [?] [🎙] [🎮] [⋯]; the
  // ⋯ holds "Leave table" and "Close table" (with their words) in the phone's bottom sheet. Sideways they sit in the head.
  const moreButton = headButton('⋯', 'game-more');
  // SLOT1 (owner, 23 Nov 2026): "big" for a table in the video's place is that place made bigger (the room's cinema
  // mode: the side panel goes, the rail's message box stays the chat), never the browser's full screen.
  const sideToggle = () => document.getElementById('side-toggle') as HTMLButtonElement | null;
  const bigButton = headButton('⤢', 'game-big');
  bigButton.node.addEventListener('click', () => {
    sideToggle()?.click();
    requestAnimationFrame(() => place());
  });
  const morePop = el('div', { class: 'live-menu game-more-pop', role: 'menu' });
  morePop.hidden = true;
  // Placement switch: free window / in the video's place (narrow screens: below / large).
  const placeButtons = PLACES.map((p) => {
    const b = el('button', { type: 'button', class: `game-place-btn place-${p}` });
    b.addEventListener('click', () => {
      const kind = shownKind();
      if (!kind) return;
      // On a narrow screen "float" means below the video, "stage" the whole screen.
      save(`gamePlace:${kind}`, p);
      place();
    });
    return b;
  });
  const placeSwitch = el('span', { class: 'game-place', role: 'group' }, ...placeButtons);
  // A game may put its own small buttons here (Classics: "Change game"); it empties the slot when it closes.
  const headSlot = el('span', { class: 'game-head-slot' });
  const head = el('header', { class: 'game-stage-head' }, title, el('span', { class: 'game-stage-gap' }), headSlot, placeSwitch, bigButton.node, hubButton.node, leaveButton.node, endButton.node, moreButton.node, minimizeButton.node);
  // The game mounts into `body`, a box the size of the frame divided by its scale (see `refit`).
  const body = el('div', { class: 'game-fit' });
  /**
   * The window's size and the room its layout needs. Classics (CL2) follows the screen on its table: the picker or
   * the board (`data-board` on its page, `swm-game-size` when it changes).
   */
  const sizeOf = (kind: Kind) => {
    if (kind !== 'classics') return catalogOf(kind);
    const board = body.querySelector<HTMLElement>('.xox-page')?.dataset.board as keyof typeof CLASSICS_SIZES | undefined;
    return (board && CLASSICS_SIZES[board]) || catalogOf(kind);
  };
  const frame = el('div', { class: 'game-stage-body' }, body);
  const grip = el('span', { class: 'game-resize', 'aria-hidden': 'true' });
  // The room's emojis fly over the free window too (ui/reactions.ts picks this layer while it is open).
  const flying = el('div', { class: 'reactions-layer game-reactions', 'aria-hidden': 'true' });
  const stage = el('section', { id: 'game-stage', class: 'game-stage', 'aria-label': 'PlayWithMe' }, head, frame, flying, grip);
  stage.hidden = true;
  wrap.append(stage);
  const theater = (wrap.closest('.theater') as HTMLElement | null) ?? wrap;
  const narrowQuery = matchMedia('(max-width: 860px)');
  // An upright tablet (card T) is narrow but plays like a computer: the game in the video's place. A phone is always
  // narrow, also held sideways wider than 860 px (LAYOUT1: a Pixel 7 sideways is 863 px wide and got the computer's
  // free window over its tiny video, while a 750 px iPhone got the whole screen).
  const narrow = {
    get matches(): boolean {
      return (narrowQuery.matches || isPhoneLayout()) && !document.documentElement.classList.contains('tablet-up');
    },
  };
  const inFullscreen = () => theater.matches(':fullscreen') || theater.classList.contains('fake-fs');
  /**
   * The Shorts view (0.9.91.13, owner): the upright video has no room for a game in its place, so a game there is a
   * free window (on a phone: large). Opening the Shorts view with a game open moves it to the free window in the
   * space right of the video and remembers that, so it stays free back in the room view until I pin it again.
   */
  const shortsView = () => document.documentElement.classList.contains('shorts-view');
  /**
   * PH2 (owner, 13 Nov 2026): in the phone room (`ph-room`, not the Shorts view) a game plays inside the bottom bar's
   * 🎮 Games tab: the video stays on top, the tabs at the bottom, and the room stays upright while it is open.
   */
  const phoneTab = () => document.documentElement.classList.contains('ph-room') && !shortsView();
  const gamesPanel = () => document.querySelector<HTMLElement>('.ph-panel[data-ph-panel="games"]');
  /** Cinema mode (card 14): the side panel hidden, the video as large as the page allows. */
  const cinemaOn = () => document.documentElement.classList.contains('cinema-on');
  /** The placement in use now. */
  let mode: Place | 'below' | 'full' = 'stage';
  /**
   * GW-BIG: I left the Shorts view for my table (`exitShorts`): it comes back when the table goes off my screen. Kept in
   * the tab's session too (`LEFT_SHORTS_KEY`), so a reload back to the table still returns me to the Shorts after it.
   */
  let leftShorts = false;
  const LEFT_SHORTS_KEY = `swm:leftShorts:${location.pathname}`;
  const setLeftShorts = (on: boolean) => {
    leftShorts = on;
    try {
      if (on) sessionStorage.setItem(LEFT_SHORTS_KEY, '1');
      else sessionStorage.removeItem(LEFT_SHORTS_KEY);
    } catch {
      /* storage blocked: only this page remembers */
    }
  };
  /**
   * Card YTG (the YouTube audit): YouTube's rules allow nothing of ours in front of its player. On a computer, while the
   * room's item is YouTube, a game never sits on the player: "in the video's place" acts as the free window, and the free
   * window keeps to the space beside the player (under it when there is none). The phone's small preview is the owner's
   * call and stays as it is.
   */
  // DOCK2: my YouTube video docked beside my table is not in the video's place: nothing of the table is over it.
  const overYoutube = () => theater.classList.contains('yt-rail') && !isPhoneLayout() && dockedBy() !== 'game';
  /** The YouTube player's box on the screen: the whole theater, since the player widens when the rail beside it rests. */
  const playerBox = (): DOMRect | null => {
    const r = theater.getBoundingClientRect();
    return r.width > 1 && r.height > 1 ? r : null;
  };

  /** Was the theater fullscreen at the last placement (YTG: entering it vs. a game coming up in it). */
  let fsBefore = inFullscreen();
  /** Puts the game window where its placement says (moves the element only when its parent changes). */
  function place(): void {
    // YTG: a YouTube video in fullscreen fills the screen, so a game has nowhere to go but over it. Going fullscreen
    // with a game open tucks the game away (a dot on 🎮); a game brought up in fullscreen leaves fullscreen.
    const fsNow = inFullscreen();
    const entered = fsNow && !fsBefore;
    fsBefore = fsNow;
    if (overYoutube() && fsNow && !stage.hidden) {
      if (entered) return minimize('put away: fullscreen over YouTube');
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    }
    const kind = shownKind();
    // GW-BIG: a table on a computer or tablet never plays beside a Short: the Shorts view goes for me first.
    const tableShown = !!current && !narrow.matches && !stage.hidden;
    if (tableShown && shortsView()) exitShorts();
    const chosen = kind ? (shortsView() && !tableShown ? 'float' : placeOf(kind)) : 'stage';
    const youtube = overYoutube();
    const want = youtube ? 'float' : chosen;
    // A phone always plays full screen (0.9.92.5, pick 10A): the video shrinks to a thumbnail in the head.
    mode = narrow.matches ? (!youtube && (want === 'stage' || shortsView() || isPhoneLayout()) ? 'full' : 'below') : want;
    // QA2: a tablet's side panel is a place clear of the player too (the game fitted to it), so no "under it" there.
    // GW-BIG: a table on a computer or tablet is always in the video's place (in big mode and in the room's fullscreen
    // too: both are that place made big), over YouTube as well (DOCK2 docks the player beside it, SLOT1 unloads it).
    const tableHere = !!current && !narrow.matches;
    if (tableHere) mode = 'stage';
    // GW2: a frame I placed myself stays a frame (it may sit over the player).
    if (mode === 'float' && youtube && !inFullscreen() && !(kind && readPair(spotKey(kind))) && !besidePlayer() && !(kind && isSoloKind(kind) && isTablet() && homeBox(kind))) mode = 'below';
    // QA1 (B2's state matrix): in cinema mode a YouTube player fills the page, so "under it" is below the screen (the
    // game's head unreachable). Like fullscreen (YTG): a game brought up there leaves cinema mode (the side panel comes
    // back and the game sits beside the player), and turning cinema on with a game open puts the game away.
    // QA2 (Planner's pick 1, 11 Nov 2026: never over the video): a side game's free window has no place beside the video
    // in cinema mode either, so it leaves cinema mode the same way; T puts it away again.
    if (((mode === 'below' && youtube) || (mode === 'float' && !current && !!solo)) && !narrow.matches && !stage.hidden && cinemaOn()) {
      const toggle = document.getElementById('side-toggle') as HTMLButtonElement | null;
      if (toggle && !toggle.hidden) {
        toggle.click();
        if (!cinemaOn()) return place();
      }
    }
    // The free window lives on the page, or in the fullscreen view while there is one (or it would be hidden).
    const inTab = phoneTab() && !!gamesPanel();
    const parent = inTab ? gamesPanel()! : narrow.matches ? document.body : mode === 'float' ? (inFullscreen() ? theater : document.body) : wrap;
    if (stage.parentElement !== parent) parent.append(stage);
    for (const m of ['float', 'stage', 'below', 'full'] as const) stage.classList.toggle(m, mode === m);
    if ((current?.id ?? null) !== placedTable) {
      placedTable = current?.id ?? null;
      tableChangedAt = Date.now();
    }
    // PH5b: `in-tab` before syncPlaced (a game in the phone's Games tab takes the frame).
    stage.classList.toggle('in-tab', inTab);
    syncPlaced();
    const toggle = sideToggle();
    // Cinema mode needs a mouse (room.ts `cinemaOk`): a tablet keeps its columns, so no ⤢ there.
    bigButton.node.hidden = mode !== 'stage' || !tableHere || inFullscreen() || !toggle || toggle.hidden || !hasMouse();
    // Icon only (first look: a seventh worded button cut the game's name at 1366); the words are its title.
    bigButton.node.title = t(cinemaOn() ? 'game.smaller' : 'game.bigger');
    bigButton.node.setAttribute('aria-label', bigButton.node.title);
    bigButton.node.setAttribute('aria-pressed', String(cinemaOn()));
    stage.classList.toggle('in-tab', inTab);
    // For the games' own CSS (card .113): the placement in use, also as an attribute.
    stage.dataset.place = mode;
    // On the film page the free window is a window of its own over the film (inside the video box it is one anyway).
    document.documentElement.classList.toggle('game-below', mode === 'below' && !stage.hidden);
    // phone.css: the room's video becomes a small preview in the game's head (it keeps playing, a tap goes back).
    document.documentElement.classList.toggle('ph-game', isPhoneLayout() && mode === 'full' && !stage.hidden && !shortsView() && !inTab);
    // PH2: the game in the Games tab (ui/phone-room.ts shows that tab); held sideways, ui/turn-note.ts covers it (PH4).
    document.documentElement.classList.toggle('ph-game-tab', inTab && !stage.hidden);
    phoneHead();
    if (mode === 'below') placeBelow();
    if (mode === 'float') placeFloat();
    else for (const p of ['left', 'top', 'width', 'height', 'transform']) stage.style.removeProperty(p);
    stage.toggleAttribute('data-island', mode === 'float');
    // Bug W2: over a YouTube video only the free window is possible (YTG), so the switch has nothing to switch: it goes,
    // and the head says in plain words why the window keeps beside the video.
    // 0.9.97.112 (owner): the tables always play in the video's place, so only the side games have the switch.
    // Owner (0.9.97.112–114): the tables always play in the video's place, the side games always in the free window, so
    // on a computer there is nothing to switch; narrow screens keep "below / large".
    placeSwitch.hidden = youtube || !kind || !narrow.matches || (STAGE_READY && !isSoloKind(kind));
    head.title = youtube && mode === 'float' ? t('game.besideYoutube') : '';
    placeButtons.forEach((b, i) => {
      const p = PLACES[i]!;
      const on = narrow.matches ? (p === 'stage' ? mode === 'full' : mode === 'below') : p === want;
      b.classList.toggle('on', on);
      // YTG: "in the video's place" is not offered over a YouTube video.
      b.disabled = youtube && p === 'stage';
      b.setAttribute('aria-pressed', String(on));
      const name = narrow.matches ? (p === 'stage' ? 'large' : 'below') : p;
      b.replaceChildren(icon(`place-${name === 'large' ? 'stage' : name}` as IconName));
      b.title = b.disabled ? t('hub.place.notYoutube') : t(`hub.place.${name}`);
      b.setAttribute('aria-label', b.title);
    });
    // GW-BIG: my table went off my screen (closed, left, put away): back to the Shorts view I left for it.
    if (leftShorts && (!current || stage.hidden)) {
      setLeftShorts(false);
      const enter = document.getElementById('shorts-enter');
      if (enter && !enter.hidden) enter.click();
    }
    // The film page's hole and islands follow at once.
    dispatchEvent(new Event('swm-layout'));
  }
  /** GW-BIG: the room view for me (room.ts's "Room view" button), so my table takes the video's place. */
  function exitShorts(): void {
    if (!leftShorts) setLeftShorts(true);
    document.getElementById('shorts-exit')?.click();
  }

  // ---- GW3 + SLOT1: a table in the video's place ----
  /**
   * SLOT1 (owner, 23 Nov 2026; it replaced 0.9.97.114's "pause the room's video for everyone"): my table in the video's
   * place takes my frame (ui/frame-owner.ts): the room's video stops and unloads on my screen only, the others keep
   * watching (DOCK2: unless it plays docked beside the table). Leaving the place (✕, Leave, close) frees the frame.
   * GW-BIG: something else taking my frame (a stream, the camera stage, Join in) puts my table away (no 🪟 frame any
   * more). Never in the Shorts view (a table takes me out of it first) nor a phone's Games tab (the video stays on top).
   */
  let frameRelease: ((next?: 'none' | 'video') => void) | null = null;
  /** PH5b: my phone game gave the frame away (a stream took it); it stays out until the game closes. */
  let tabYielded = false;
  /** Kept for the Test Lab's `games.frame` (always false since SLOT1: the room's video is never paused for a table). */
  const pausedForPlace = false;
  /** When the window last showed a different table (the state matrix waits on it). */
  let tableChangedAt = 0;
  let placedTable: string | null = null;
  /** My table in the video's place holds my frame; anywhere else it lets it go. */
  function syncPlaced(): void {
    // PH5b (owner, 24 Nov 2026: "no side-by-side on a phone, a game takes the whole screen"): any game (table or side
    // game) showing in a phone's Games tab takes my frame too, like a table in the video's place on a computer. Taken
    // from it by something else (a stream), it doesn't grab the frame back until it is closed or put away.
    const inTabGame = stage.classList.contains('in-tab') && !stage.hidden && !!shownKind();
    if (!inTabGame) tabYielded = false;
    const inPlace = (inTabGame && !tabYielded) || (mode === 'stage' && !stage.hidden && !!current && !shortsView() && !stage.classList.contains('in-tab'));
    if (inPlace && !frameRelease) {
      // DOCK2 (owner, 6 Dec 2026): my video keeps playing beside the table (the side panel's lower part; in big mode a
      // corner window), docked before the claim so room.ts keeps it loaded. Not in a phone's Games tab (the video stays
      // on top there), and when it can't dock the claim unloads it as before (SLOT1).
      if (!stage.classList.contains('in-tab') && frameOwner.watching()) dockVideo('game', { corner: true, avoid: frame, bar: { name: t('nowPlaying'), close: t('frame.closeHint'), onClose: () => frameOwner.closeVideo() } });
      frameRelease = frameOwner.claim(
        'game',
        () => {
          frameRelease = null;
          undockVideo('game');
          if (stage.classList.contains('in-tab')) tabYielded = true;
          // GW-BIG: no 🪟 frame to move to any more. Read once the frame has its new owner: something else took it (a
          // stream, the camera stage, Join in), so my table is put away (a dot on 🎮 brings it back) and stays out of
          // the Shorts view (going back there would join in and push the newcomer out). "Close the video" with
          // nothing docked beside the table only empties the frame (`none`): the table takes it again. In the Shorts
          // view `place` takes me out of it.
          else
            queueMicrotask(() => {
              if (stage.hidden || !current || shortsView()) return;
              if (frameOwner.current() === 'none') return place();
              setLeftShorts(false);
              minimize('put away: the frame went to something else');
            });
        },
        () => undockVideo('game'),
      );
    } else if (!inPlace && frameRelease) {
      const release = frameRelease;
      frameRelease = null;
      // DOCK2: a video playing beside the table goes back to its place, still playing (no "Join in?").
      release(undockVideo('game') ? 'video' : 'none');
    }
  }
  // GL6 (owner's hand tests round 4, 30 Nov 2026): Esc never moves a table out of the video's place (a bare Esc used to,
  // GW3; since GW-BIG nothing does). Esc only closes what is open over the table (each dialog, menu and the hall listen
  // for it themselves).

  /** Below the video (narrow screens): the window starts where the video ends. */
  function placeBelow(): void {
    // YTG: under the whole theater over a YouTube video (its frame may reach past the video's box).
    const bottom = (overYoutube() ? theater : wrap).getBoundingClientRect().bottom;
    stage.style.setProperty('--game-top', `${Math.max(0, Math.round(bottom))}px`);
  }

  // ---- The free window: dragged by its head anywhere on the screen, resized from its corner ----
  /** Where it may go: the screen, or the fullscreen view (on a tablet: the part of the screen clear of the chat). */
  function area(): Box {
    if (inFullscreen()) {
      const r = theater.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    const room = pageRoom();
    // GW2 (owner, 15 Nov 2026): once I moved or sized the frame myself it may go anywhere, over a YouTube player too;
    // only where we place it (its home) keeps to the strip beside the player.
    return overYoutube() && !spot ? besidePlayer() ?? room : room;
  }
  /**
   * Where the free window may be moved: the fullscreen view, or the page (on a tablet: clear of the chat). Over a YouTube
   * video too (bug W5): the window moves anywhere and only keeps off the player itself (`clearOfPlayer`); `area` (the
   * strip beside the player) only limits its size.
   */
  function posRoom(): Box {
    if (inFullscreen()) {
      const r = theater.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    return pageRoom();
  }
  /** The side of the YouTube player the window keeps to while it is dragged (null: the nearest one). */
  let side: 'left' | 'right' | 'up' | 'down' | null = null;
  /**
   * YTG + bug W5: a free window that would cover the YouTube player settles just beside it, on the nearest side where it
   * fits on the screen; while it is dragged it slides along the player's edge and only changes sides when another one is
   * clearly nearer, so it never jumps under the mouse.
   */
  function clearOfPlayer(b: { left: number; top: number }, width: number, height: number, room: Box): { left: number; top: number } {
    const p = playerBox();
    if (!p || !overYoutube() || inFullscreen()) return b;
    if (b.left >= p.right || p.left >= b.left + width || b.top >= p.bottom || p.top >= b.top + height) return b;
    const lo = { x: room.left + EDGE, y: room.top + EDGE };
    const hi = { x: room.left + room.width - EDGE - width, y: room.top + room.height - EDGE - height };
    const options = [
      { s: 'left' as const, left: p.left - width - BESIDE_GAP, top: b.top },
      { s: 'right' as const, left: p.right + BESIDE_GAP, top: b.top },
      { s: 'up' as const, left: b.left, top: p.top - height - BESIDE_GAP },
      { s: 'down' as const, left: b.left, top: p.bottom + BESIDE_GAP },
    ]
      .map((o) => ({ ...o, left: Math.min(Math.max(o.left, lo.x), hi.x), top: Math.min(Math.max(o.top, lo.y), hi.y) }))
      .filter((o) => o.left >= p.right || p.left >= o.left + width || o.top >= p.bottom || p.top >= o.top + height)
      .map((o) => ({ ...o, d: Math.abs(o.left - b.left) + Math.abs(o.top - b.top) }))
      .sort((x, y) => x.d - y.d);
    const kept = options.find((o) => o.s === side);
    const best = kept && kept.d <= options[0]!.d + SIDE_STICK ? kept : options[0];
    if (!best) {
      // Nowhere beside it on this screen: the largest strip beside the player (the window was sized for it).
      const strip = besidePlayer() ?? room;
      return { left: strip.left + EDGE, top: strip.top + EDGE };
    }
    side = best.s;
    return { left: best.left, top: best.top };
  }
  /** The page's room for the free window (on a tablet: clear of the chat). */
  function pageRoom(): Box {
    const screen = { left: 0, top: 0, width: innerWidth, height: innerHeight };
    return isTablet() ? clearOfChat(screen) ?? screen : screen;
  }
  /** YTG: the largest part of the page's room beside the YouTube player (left, right, above or below it). */
  function besidePlayer(): Box | null {
    const p = playerBox();
    return p ? largestClear(pageRoom(), p) : pageRoom();
  }
  /** A tablet (card GT): a touch screen without a mouse that is not in the phone layout. */
  const isTablet = () => isTouch() && !hasMouse() && !isPhoneLayout();
  /**
   * Card GT (A's G98): on a tablet the free window must not cover the chat (upright it is its own column under the
   * video, sideways the side panel). The window gets the largest strip of the screen beside the chat (above, below,
   * left or right of it, under the top bar) in which the game is biggest; null when there is no chat on screen or nothing fits there.
   */
  function clearOfChat(screen: Box): Box | null {
    const chat = (document.documentElement.classList.contains('tablet-up') ? document.querySelector('.chat-panel') : document.querySelector('.room .side')) as HTMLElement | null;
    const c = chat?.getBoundingClientRect();
    if (!c || c.width < 1 || c.height < 1 || c.right <= 0 || c.left >= screen.width) return null;
    return largestClear(screen, c);
  }
  /**
   * The strip of `room` beside `c` (above, below, left or right of it, under the top bar) in which the game is biggest;
   * null when the game doesn't fit in any of them.
   */
  function largestClear(room: Box, c: DOMRect): Box | null {
    const [w, h] = sizeOf(shownKind() ?? 'xox').size;
    // The top bar's buttons (Invite, ⋯, me, ⚙️) stay free too.
    const bar = Math.max(room.top, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
    const right = room.left + room.width;
    const bottom = room.top + room.height;
    const strips: Box[] = [
      { left: room.left, top: bar, width: room.width, height: Math.min(c.top, bottom) - bar },
      { left: room.left, top: Math.max(c.bottom, bar), width: room.width, height: bottom - Math.max(c.bottom, bar) },
      { left: room.left, top: bar, width: Math.min(c.left, right) - room.left, height: bottom - bar },
      { left: Math.max(c.right, room.left), top: bar, width: right - Math.max(c.right, room.left), height: bottom - bar },
    ];
    const zoomIn = (b: Box) => Math.min((b.width - 2 * EDGE) / w, (b.height - 2 * EDGE) / h);
    const best = strips.reduce((a, b) => (zoomIn(b) > zoomIn(a) ? b : a));
    return zoomIn(best) >= MIN_ZOOM ? best : null;
  }
  /** Card GW: the free window's zoom range from the catalog's smallest and largest size (the game keeps its shape). */
  /**
   * GW5: the free window's design size (px, head and border included): the side games' smallest readable size (their
   * layout is made for it, text ≥ 13 px there), a table's own size (GW2). The window is always this shape, scaled.
   */
  function frameDesign(kind: Kind): readonly [number, number] {
    const info = sizeOf(kind);
    return isSoloKind(kind) ? info.minSize : info.size;
  }
  /**
   * GL10: the width of a side game's window in a low space. In its own shape (`shaped`) it came out thin, with an empty
   * band beside it (an upright tablet beside the chat, a 900 × 560 window). Under its readable width the game is `snug`
   * anyway (`refit`: it lays out at the box, whatever its shape), so it takes the width there is, up to where that ends.
   */
  function lowWidth(kind: Kind, shaped: number, there: number): number {
    return Math.max(shaped, Math.min(there, Math.ceil(frameDesign(kind)[0] * SNUG) - 1));
  }
  function zoomRange(kind: Kind): { low: number; high: number } {
    const { size, minSize, maxSize } = sizeOf(kind);
    return { low: Math.max(minSize[0] / size[0], minSize[1] / size[1]), high: Math.min(maxSize[0] / size[0], maxSize[1] / size[1]) };
  }
  /**
   * The free window's zoom: what I dragged it to (1 = the game's own size), kept between the game's smallest and largest
   * size and never bigger than the screen allows (a screen smaller than the smallest size gets the whole screen).
   */
  function floatZoom(want?: number): number {
    const kind = shownKind() ?? 'xox';
    const [w, h] = sizeOf(kind).size;
    const range = zoomRange(kind);
    // GW3: in the Shorts view a table's frame is made small enough to fit beside the Short and its bar (at 1366 the
    // strip is ≈ 420 px, under a table's smallest size): over the bar it hid "↩ Room view". Its own layout scales down.
    const low = shortsView() ? Math.min(range.low, MIN_ZOOM) : range.low;
    const high = range.high;
    const saved = Number(load(zoomKey(kind)) || '0');
    const room = area();
    const most = Math.min(high, (room.width - 2 * EDGE) / w, (room.height - 2 * EDGE) / h);
    // Until I size it myself, a window grows with the screen (LAYOUT1, the Planner's B2: the games' own sizes are made
    // for 1366 × 768, so on a 2560 × 1440 screen a side game was 6 % of it): 1 on a laptop, ≈ 1.4 at 1920 × 1080, the
    // game's largest size (≈ 1.5) at 2560 × 1440.
    const screenZoom = Math.max(1, Math.min(innerWidth / 1366, innerHeight / 768));
    const wanted = want ?? (Number.isFinite(saved) && saved > 0 ? saved : screenZoom);
    return Math.min(most, Math.max(low, wanted));
  }
  /**
   * 0.9.97.112 (owner): where a game plays when I haven't picked. The tables (big, shared) always play in the video's
   * place, with no switch (over YouTube, where nothing may cover the player, beside it): `STAGE_READY`, on since card
   * PROP (0.9.97.113) made every table read well there. A side game opens as the free window in its home
   * right of the video when it fits there at its smallest readable size (`homeBox`), else in the video's place; my own
   * pick with the switch wins. Tablets and the video's fullscreen keep the catalog's default.
   */
  function placeOf(kind: Kind): Place {
    if (!isSoloKind(kind)) return STAGE_READY ? 'stage' : (savedPlace(kind) ?? catalogOf(kind).place);
    // 0.9.97.114 (owner: the video's place for a side game is "pointless, delete it"): side games only ever play in the
    // free window; narrow screens keep their own pick, below / large.
    return narrow.matches ? (savedPlace(kind) ?? catalogOf(kind).place) : 'float';
  }
  /**
   * 0.9.97.112 (owner: "open towards the right, over the chat; never cover any part of our video screen"): until I move
   * or resize it, a free window opens in the column right of the video (over the side panel), as big as that column
   * allows up to the game's largest size, never over the video, and never smaller than the game's smallest readable
   * size (catalog `minSize`). No room there: the largest strip beside the video (above, below, left). No room anywhere beside it (the video's fullscreen, cinema mode on a small screen) or on a
   * tablet (card GT keeps it clear of the chat): null, and the window takes `SPOT_HOME`.
   */
  /** QA-G1: just under the side panel's Chat / Queue / People tabs when they show inside `area` above `limit` (else null). */
  function tabsBottom(area: { left: number; right: number; top: number; bottom: number }, limit: number): number | null {
    // (The tabs, or the Together card above them when the tabs do not show.)
    let bottom: number | null = null;
    for (const sel of ['.room .side .tabs', '.room .side #together']) {
      const r = document.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
      if (!r || r.height < 1 || r.right <= area.left + 1 || r.left >= area.right - 1) continue;
      if (r.bottom > area.top && r.bottom < limit) bottom = Math.max(bottom ?? 0, r.bottom + EDGE / 2);
    }
    return bottom;
  }
  function homeBox(kind: Kind): Box | null {
    if (inFullscreen() || isPhoneLayout()) return null;
    const video = theater.getBoundingClientRect();
    if (video.width < 2 || video.height < 2) return null;
    const [w, h] = sizeOf(kind).size;
    const page = pageRoom();
    const bar = Math.max(page.top, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
    const fits = (b: Box) => Math.min((b.width - 2 * EDGE) / w, (b.height - 2 * EDGE) / h);
    let col: Box | null = { left: video.right, top: bar, width: page.left + page.width - video.right, height: page.top + page.height - bar };
    const { low, high } = zoomRange(kind);
    // Game Studio's review (0.9.97.117): the home lines up with the side panel: from its top down to just above the chat's
    // message box, so no sliver of chat shows around it and the message box stays free; the game is fitted in it.
    // QA2 (owner's rule, 11 Nov 2026: never over the video, tablets too): beside the video (a computer, a sideways tablet)
    // it is at least the game's smallest width, right-aligned to the panel, out over the theater card's padding but never
    // over the picture or the link box's "Play now"; under the video (an upright tablet) it takes the panel's width.
    const panel = document.querySelector<HTMLElement>('.room .side')?.getBoundingClientRect();
    const form = document.getElementById('chat-form')?.getBoundingClientRect();
    // Over YouTube only on a tablet (a computer keeps YTG's column below), and then never over the player itself.
    const yt = overYoutube();
    if ((!yt || isTablet()) && panel && panel.width > 1) {
      const { minSize, maxSize } = sizeOf(kind);
      // Another tab (people, queue) hides the message box: then down to the panel's bottom.
      const inPanel = form && form.height > 1 && form.top > panel.top && form.top <= panel.bottom;
      const height = Math.round((inPanel ? form.top - EDGE / 2 : panel.bottom) - panel.top);
      // A tablet's panel may be shorter (the game is fitted to it), but not so short that its text gets tiny.
      const tallEnough = height >= minSize[1] * (isTablet() ? 0.85 : 1);
      // QA-5 (QA4 sweep): on a computer the home is the chat's own area, under the panel's Chat / Queue / People tabs (it
      // covered them at 1366), foot-aligned, never smaller than the game's smallest readable size (`minSize`: its text
      // stays ≥ 13 px). In order: (1) inside the panel, above the message box, leaving CHAT_KEEP px of chat above it
      // when it can (at 1920 × 1080 the chat was down to one line); (2) as wide as the game needs, out over the theater
      // card's padding but never over the video (QA2; a 1366 panel is 300 px, the games' smallest width 320); (3) on a
      // short screen (1366 × 768: Snack Bar and Five Frames are taller than the chat's area) the whole space under the
      // tabs above the message box (QA7). Not even that (a very short window): the older home below.
      if (!isTablet() && panel.left >= video.right - 1) {
        const [dw, dh] = sizeOf(kind).size;
        const low = Math.max(minSize[0] / dw, minSize[1] / dh);
        // QA-G1 (25 Nov sweep): never down over the message box any more (nobody could chat with Snack Bar or Five Frames
        // open at 1366 × 768).
        // The game's own size first (its 13 px text and 24 px targets hold there), then down to its smallest size.
        const fit = (least: number): Box | null => {
          const top = tabsBottom(panel, panel.bottom) ?? panel.top;
          const formNow = document.getElementById('chat-form')?.getBoundingClientRect();
          const aboveInput = inPanel && formNow ? formNow.top - EDGE / 2 : panel.bottom;
          // Past the panel only as far as the smallest readable width needs (never over the video).
          const widest = Math.min(Math.max(panel.width, dw * low), panel.right - Math.max(page.left + EDGE, wrap.getBoundingClientRect().right + EDGE / 2));
          const tries: [number, number][] = [
            [panel.width, aboveInput - top - CHAT_KEEP >= minSize[1] ? CHAT_KEEP : 0],
            [widest, 0],
          ];
          for (const [wide, keep] of tries) {
            const zoom = Math.min(maxSize[0] / dw, wide / dw, (aboveInput - top - keep) / dh);
            if (zoom < least - 0.001) continue;
            const width = Math.round(dw * zoom);
            const height = Math.round(dh * zoom);
            return { left: Math.round(panel.right - width), top: Math.round(aboveInput - height), width, height };
          }
          return null;
        };
        const own = Math.max(low, 1);
        // QA7 (owner, 2 Dec 2026): the Chat / Queue / People tabs always stay in view (the old `roomier` step hid them at
        // 1366 × 768). The game's own size, then its smallest size, under the tabs; past that the window takes the whole
        // space under the tabs above the message box, the panel's width, and the game reflows there (`refit`'s `snug`:
        // Five Frames' short tiers), scaled only as far as it still does not fit; only where that space is at least `SQUEEZE`
        // × the game's catalog `fit` height (text ≥ ≈ 11 px). A shorter window keeps the older home below. There the
        // window's head is slimmer (`tight`, room.css: 32 px buttons), giving the game back most of the tabs' height.
        let box: Box | null = fit(own) ?? fit(low);
        if (!box) {
          const top = Math.round(tabsBottom(panel, panel.bottom) ?? panel.top);
          const formNow = document.getElementById('chat-form')?.getBoundingClientRect();
          const bottom = Math.round(inPanel && formNow ? formNow.top - EDGE / 2 : panel.bottom);
          if (bottom - top >= sizeOf(kind).fit[1] * SQUEEZE) box = { left: Math.round(panel.left), top, width: Math.round(panel.width), height: bottom - top, tight: true };
        }
        if (box) return box;
      }
      if (panel.left >= video.right - 1 && tallEnough) {
        const width = Math.round(Math.min(maxSize[0], Math.max(minSize[0], panel.width)));
        // (It keeps the game's smallest readable width even where that reaches a few px over the link box's edge on a
        // 1366 laptop: narrowing it for a gap to "Play now" made its text too small, QA2.)
        const left = Math.max(page.left + EDGE, (yt ? video : wrap.getBoundingClientRect()).right + EDGE / 2, panel.right - width);
        // 0.9.97.135 (B2 on .132): a sideways tablet has no 4 px to spare over "Play now": the window starts 2 px right of
        // the link row, at least the game's smallest readable width (`minSize`, 0.9.97.134's Snack Bar text ≥ 13 px needs
        // it), reaching a few px past the panel's right edge if it must (never closer than EDGE to the page's edge), at the
        // panel's full height. Only when that does not fit does it start under the link row (shorter, still fitted). The
        // 1366 laptop keeps option 1.
        // QA-G1 (25 Nov sweep): a sideways tablet's window starts under the panel's Chat / Queue / People tabs (it covered
        // them), down to the message box (placeFloat fits the game's shape in it).
        // A game taller than that space is fitted to it (QA7: the tabs always stay in view).
        const [gw, gh] = sizeOf(kind).size;
        const before = stage.classList.contains('roomy');
        let fromTop = panel.top;
        let tall = height;
        let roomy: 0 | 1 = 0;
        for (const level of [0, 1] as const) {
          stage.classList.toggle('roomy', level === 1);
          const below = tabsBottom(panel, panel.top + height);
          fromTop = Math.round(below ?? panel.top);
          tall = Math.round(panel.top + height - fromTop);
          roomy = level;
          if (tall >= (gh * Math.min(gw, panel.right - left)) / gw - 1) break;
        }
        stage.classList.toggle('roomy', before);
        const link = document.getElementById('media-form')?.getBoundingClientRect();
        if (isTablet() && link && link.height > 1 && link.right > left && link.bottom > fromTop && link.top < fromTop + tall) {
          const beside = Math.round(link.right) + 2;
          const narrow = Math.max(Math.round(panel.right - beside), minSize[0]);
          if (beside + narrow <= Math.min(panel.right + EDGE, innerWidth - EDGE)) return { left: beside, top: fromTop, width: narrow, height: tall, roomy };
          const top = Math.round(link.bottom + EDGE / 2);
          return { left: Math.round(left), top, width: Math.round(panel.right - left), height: Math.round(fromTop + tall - top), roomy };
        }
        return { left: Math.round(left), top: fromTop, width: Math.round(panel.right - left), height: tall, roomy };
      }
      // Under the video (an upright tablet): the panel's column beside the chat (Together, the queue), its full height,
      // so the chat stays whole and the game keeps a tall, readable shape (CI's tablet harness, card GT); the whole panel
      // only when there is no such column.
      if (panel.top >= video.bottom - 1) {
        const chat = document.querySelector<HTMLElement>('.room .chat-panel')?.getBoundingClientRect();
        const left = chat && chat.width > 1 && chat.left <= panel.left + 1 ? Math.round(chat.right + EDGE) : 0;
        // QA-G1 (25 Nov sweep: it covered Join voice) and GL5T (owner, 17 Dec 2026: "in the Queue / People place"): the
        // window opens in that column and never over the chat or the Together card (Join voice). Under the Queue / People
        // tabs while the game is readable there; else from the Together card down, over those tabs (the chat whole).
        if (left && panel.right - left >= minSize[0] * MIN_FIT * 2) {
          const [dw, dh] = sizeOf(kind).size;
          const least = zoomRange(kind).low * SQUEEZE;
          const zoomIn = (b: Box) => Math.min(b.width / dw, b.height / dh);
          const width = Math.round(panel.right - left);
          const below = tabsBottom({ left, right: panel.right, top: panel.top, bottom: panel.bottom }, panel.bottom);
          if (below !== null) {
            const under: Box = { left, top: Math.round(below), width, height: Math.round(panel.bottom - below) };
            if (zoomIn(under) >= least - 0.001) return under;
          }
          const together = document.getElementById('together')?.getBoundingClientRect();
          const top = together && together.height > 1 && together.left < panel.right && together.right > left && together.bottom < panel.bottom ? Math.max(panel.top, together.bottom + EDGE / 2) : panel.top;
          // Over the tabs: `overTabs` hides them and the Queue / People list while it is there (stage.css; nothing half under it).
          return { left, top: Math.round(top), width, height: Math.round(panel.bottom - top), overTabs: true };
        }
        if (tallEnough) return { left: Math.round(panel.left), top: Math.round(panel.top), width: Math.round(panel.width), height };
      }
    }
    // Over YouTube nothing may cover the player: the window shrinks to the column (or the largest strip beside it).
    // Elsewhere (0.9.97.114, owner) a side game keeps at least its smallest readable size in the right column, sticking
    // out over the video's right edge when the column is narrower than that (a 1366 laptop: ≈ 46 px).
    if (overYoutube()) {
      if (fits(col) < MIN_ZOOM) col = largestClear(page, video);
      if (!col || fits(col) < MIN_ZOOM) return null;
    }
    const most = Math.min((page.width - 2 * EDGE) / w, (page.top + page.height - col.top - 2 * EDGE) / h);
    const zoom = overYoutube() ? Math.min(high, fits(col)) : Math.min(most, Math.max(low, Math.min(high, fits(col))));
    const width = Math.round(w * zoom);
    const height = Math.round(h * zoom);
    // Right-aligned at the top of the column (over the side panel's top); centred in a strip above or below the video.
    const right = col.left >= video.right - 1;
    return {
      left: Math.round(Math.max(page.left + EDGE, right ? col.left + col.width - EDGE - width : col.left + (col.width - width) / 2)),
      top: Math.round(col.top + EDGE),
      width,
      height,
    };
  }
  /** The free window's spot once I moved or resized it (each game its own; null: its home, `homeBox`). */
  let spot: { x: number; y: number } | null = null;
  let spotFor: Kind | null = null;
  const saveSpot = () => spotFor && save(spotKey(spotFor), spot ? JSON.stringify(spot) : '');
  function placeFloat(zoom?: number): void {
    const kind = shownKind() ?? 'xox';
    if (spotFor !== kind) {
      spotFor = kind;
      spot = readPair(spotKey(kind));
      side = null;
    }
    // GW2: a table's frame starts at the right edge at its own size (grown with the screen, never past it); the home in
    // the column right of the video is for the small side games (a table squeezed there was unreadable).
    const home = !spot && zoom === undefined && isSoloKind(kind) ? homeBox(kind) : null;
    stage.classList.toggle('roomy', home?.roomy === 1);
    stage.classList.toggle('tight', !!home?.tight);
    stage.classList.toggle('over-tabs', !!home?.overTabs);
    if (home) {
      // GW5: the home keeps the game's shape too (no empty bands in a tall column): as wide as it gets, its height from
      // that, down at the column's foot (just above the chat's message box), so the panel's top (Together, voice, the
      // tabs) stays in view; or, when the column is the shorter side, as tall, right-aligned to the panel.
      const [dw, dh] = sizeOf(kind).size;
      const tall = Math.round((home.width * dh) / dw);
      const beside = home.top < theater.getBoundingClientRect().bottom;
      // GL5: a column narrower than the game's smallest readable width (an upright 768 tablet's, ≈ 296 px) keeps its whole
      // height: the game lays out at its own size there (`refit`'s `snug`), so the height is room, not a band.
      const snug = home.width < frameDesign(kind)[0] * SNUG;
      if (snug) {
        // (as it is)
      } else if (home.height > tall) {
        // (Under the video, an upright tablet's column beside the chat, it stays at the column's top.)
        if (beside) home.top += home.height - tall;
        home.height = tall;
      } else {
        const width = lowWidth(kind, Math.round((home.height * dw) / dh), home.width);
        home.left += home.width - width;
        home.width = width;
      }
      // FF5 (lane A's first look at 1366: the window stuck out ≈ 20 px past the side panel toward the video, its smallest
      // readable width being 320 against a 300 px panel): on a computer it keeps inside the panel; the game lays out at
      // that width (`refit`'s `snug`) instead.
      const panel = document.querySelector<HTMLElement>('.room .side')?.getBoundingClientRect();
      if (!isTablet() && beside && panel && panel.width > 1 && home.left < panel.left - 1 && home.left + home.width > panel.left + 1) {
        const cut = Math.round(panel.left - home.left);
        home.left += cut;
        home.width -= cut;
      }
      stage.style.left = `${home.left}px`;
      stage.style.top = `${home.top}px`;
      stage.style.width = `${home.width}px`;
      stage.style.height = `${home.height}px`;
      clearOfTogether();
      return;
    }
    zoom ??= floatZoom();
    const where = spot ?? SPOT_HOME;
    const [w, h] = sizeOf(kind).size;
    const width = Math.round(w * zoom);
    const height = Math.round(h * zoom);
    const room = posRoom();
    const x = Math.min(1, Math.max(0, where.x));
    const y = Math.min(1, Math.max(0, where.y));
    const wanted = { left: room.left + EDGE + Math.max(0, room.width - 2 * EDGE - width) * x, top: room.top + EDGE + Math.max(0, room.height - 2 * EDGE - height) * y };
    // GW2 (owner, 15 Nov 2026; CLAUDE.md §7): a frame I dragged stays where I dropped it, over a YouTube player too. We
    // never put it there ourselves: its home (no spot yet) keeps clear of the player.
    const at = spot ? wanted : clearOfPlayer(wanted, width, height, room);
    stage.style.left = `${Math.round(at.left)}px`;
    stage.style.top = `${Math.round(at.top)}px`;
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    clearOfTogether();
  }
  /**
   * GL4 (owner's hand test, 30 Nov: Five Frames opened over "Join voice" at 1568 × 703): a free window we place (its
   * home, or a spot remembered from another screen size) never covers the side panel's Together card (voice, share).
   * It moves down below the card, else below it made smaller in its own shape (a table never under its smallest
   * readable size). A drag during the visit still goes anywhere (GW2): this runs when the window is placed,
   * not while it is dragged.
   */
  function clearOfTogether(): void {
    // A tablet's free window has its own room clear of the chat and Join voice (card GT, `clearOfChat`).
    if (inFullscreen() || isPhoneLayout() || isTablet()) return;
    const kind = shownKind();
    const card = document.getElementById('together')?.getBoundingClientRect();
    if (!kind || !card || card.width < 1 || card.height < 1) return;
    const box = stage.getBoundingClientRect();
    if (box.right <= card.left || box.left >= card.right || box.bottom <= card.top || box.top >= card.bottom) return;
    // 1. Below the card, at its size.
    const top = Math.round(card.bottom + EDGE / 2);
    const room = innerHeight - EDGE / 2 - top;
    if (box.height <= room) {
      stage.style.top = `${top}px`;
      return;
    }
    // 2. Below it, smaller in its own shape. A table keeps its smallest readable size (a readable game over the card
    //    beats an unreadable one: games-youtube's remembered Sea Battle frame at 1024 × 640); a side game (the owner's
    //    Five Frames over "Join voice") is fitted below the card, a little smaller if it must. Never moved over the video.
    const shaped = Math.round((box.width * room) / box.height);
    const width = isSoloKind(kind) ? lowWidth(kind, shaped, Math.round(box.width)) : shaped;
    if (!isSoloKind(kind) && width < sizeOf(kind).minSize[0]) return;
    stage.style.left = `${Math.round(box.right - width)}px`;
    stage.style.top = `${top}px`;
    stage.style.width = `${width}px`;
    stage.style.height = `${Math.round(room)}px`;
  }

  /** The spot of the window as it stands now (after it settled beside a YouTube player): what a drop remembers. */
  function spotNow(): { x: number; y: number } {
    const room = posRoom();
    const box = stage.getBoundingClientRect();
    const freeX = room.width - 2 * EDGE - box.width;
    const freeY = room.height - 2 * EDGE - box.height;
    return {
      x: freeX > 0 ? Math.min(1, Math.max(0, (box.left - room.left - EDGE) / freeX)) : 0,
      y: freeY > 0 ? Math.min(1, Math.max(0, (box.top - room.top - EDGE) / freeY)) : 0,
    };
  }
  // Bug W5: the drag follows the mouse once per frame (pointer events can come faster than the screen draws).
  let drag: { x: number; y: number; left: number; top: number; id: number } | null = null;
  let dragAt: { x: number; y: number } | null = null;
  let dragFrame = 0;
  head.addEventListener('pointerdown', (event) => {
    if (mode !== 'float' || event.button !== 0 || (event.target as Element).closest('button, a, select, input')) return;
    const box = stage.getBoundingClientRect();
    drag = { x: event.clientX, y: event.clientY, left: box.left, top: box.top, id: event.pointerId };
    side = null;
    // Leaving its home: the window keeps the size it had there.
    const kind = shownKind();
    if (kind && !spot) save(zoomKey(kind), String(Math.round((box.width / sizeOf(kind).size[0]) * 1000) / 1000));
    if (!menu.hidden && menu.parentElement === headMenuWrap) setHub(false);
    stage.classList.add('game-dragging');
    // The capture keeps the drag on the head over iframes; the move and the release are also heard on the page, so a
    // capture that didn't take (a busy page) still drags and still ends.
    try {
      head.setPointerCapture(event.pointerId);
    } catch {
      /* the page-level listeners carry the drag */
    }
  });
  addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    // A move with no button held is not part of the drag (another pointer, a window-system move such as another
    // window opening under the cursor, or a release nobody heard: the next press ends that, see below).
    if (!(event.buttons & 1)) return;
    if (mode !== 'float') return endDrag(event, true);
    // Lost capture (below): take it back while the button is still held, so the drag goes on over iframes too.
    if (!head.hasPointerCapture(event.pointerId)) {
      try {
        head.setPointerCapture(event.pointerId);
      } catch {
        /* the page-level listeners carry the drag */
      }
    }
    dragAt = { x: event.clientX, y: event.clientY };
    if (!dragFrame) dragFrame = requestAnimationFrame(dragStep);
  });
  function dragStep(): void {
    dragFrame = 0;
    if (!drag || !dragAt) return;
    const room = posRoom();
    const box = stage.getBoundingClientRect();
    const freeX = Math.max(1, room.width - 2 * EDGE - box.width);
    const freeY = Math.max(1, room.height - 2 * EDGE - box.height);
    spot = {
      x: Math.min(1, Math.max(0, (drag.left + dragAt.x - drag.x - room.left - EDGE) / freeX)),
      y: Math.min(1, Math.max(0, (drag.top + dragAt.y - drag.y - room.top - EDGE) / freeY)),
    };
    placeFloat();
    dispatchEvent(new Event('swm-layout'));
  }
  // 0.9.97.117: a release nobody heard (outside the page) leaves the drag open but still: the next press anywhere ends
  // it where the window stands; replaying the old pointer there would throw the window back over a resize since.
  addEventListener('pointerdown', (event) => endDrag(event, true), true);
  function endDrag(event: PointerEvent, lost = false): void {
    if (!drag || event.pointerId !== drag.id) return;
    if (dragFrame) cancelAnimationFrame(dragFrame);
    if (mode === 'float' && !lost) dragStep();
    drag = null;
    dragAt = null;
    stage.classList.remove('game-dragging');
    if (mode !== 'float') return;
    spot = spotNow();
    saveSpot();
  }
  addEventListener('pointerup', (event) => endDrag(event));
  addEventListener('pointercancel', (event) => endDrag(event));
  // CI (state matrix, 16 Nov 2026): Chromium can drop the capture in the middle of a drag while the button is still
  // held (a busy page, another window taking focus); it reports buttons 0 then, so the event can't tell a release from
  // a lost capture. Ending the drag there stopped the window after one step. The drag ends only on a real release
  // (`pointerup` / `pointercancel` on the page), a move with no button, or the next press anywhere.
  /** Double click on the head (or the lab): the game's own size, back where it first opened. */
  function resetFloat(): void {
    const kind = shownKind();
    if (!kind) return;
    save(zoomKey(kind), '');
    spotFor = kind;
    spot = null;
    side = null;
    saveSpot();
    // GP1: a table's frame over YouTube without a spot of mine may have no readable place left beside the player (the
    // video's place then).
    if (mode === 'float') current ? place() : placeFloat();
    if (mode === 'stage' && current) autoPause();
    dispatchEvent(new Event('swm-layout'));
  }
  head.addEventListener('dblclick', (event) => {
    if (mode !== 'float' || (event.target as Element).closest('button, a, select, input')) return;
    resetFloat();
  });
  // The corner: the top-left stays put and the window grows or shrinks in proportion (the game keeps its shape).
  // 0.9.97.112 (owner: hovering the corner made the window jump): a resize lives only while the button is held on the
  // corner; a gesture whose end was lost (released outside the page, capture lost) ends at the next move, never resizes.
  let sizing: { x: number; y: number; w: number; h: number; left: number; top: number; id: number } | null = null;
  grip.addEventListener('pointerdown', (event) => {
    if (mode !== 'float' || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const box = stage.getBoundingClientRect();
    sizing = { x: event.clientX, y: event.clientY, w: box.width, h: box.height, left: box.left, top: box.top, id: event.pointerId };
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', (event) => {
    const kind = shownKind();
    if (!sizing || !kind || event.pointerId !== sizing.id) return;
    if (!(event.buttons & 1) || mode !== 'float') return endSizing();
    const [w, h] = sizeOf(kind).size;
    const room = posRoom();
    // Follow the mouse along the window's diagonal; keep the window on the screen.
    const want = ((sizing.w + event.clientX - sizing.x) / w + (sizing.h + event.clientY - sizing.y) / h) / 2;
    const fits = Math.min((room.left + room.width - EDGE - sizing.left) / w, (room.top + room.height - EDGE - sizing.top) / h);
    const zoom = floatZoom(Math.min(want, fits));
    const width = w * zoom;
    const height = h * zoom;
    spot = {
      x: room.width - 2 * EDGE - width > 0 ? (sizing.left - room.left - EDGE) / (room.width - 2 * EDGE - width) : 0,
      y: room.height - 2 * EDGE - height > 0 ? (sizing.top - room.top - EDGE) / (room.height - 2 * EDGE - height) : 0,
    };
    save(zoomKey(kind), String(Math.round(zoom * 1000) / 1000));
    placeFloat(zoom);
    dispatchEvent(new Event('swm-layout'));
  });
  function endSizing(): void {
    if (!sizing) return;
    sizing = null;
    if (mode !== 'float') return;
    spot = spotNow();
    saveSpot();
  }
  grip.addEventListener('pointerup', endSizing);
  grip.addEventListener('pointercancel', endSizing);
  grip.addEventListener('lostpointercapture', endSizing);

  narrowQuery.addEventListener('change', place);
  onTabletUpright(place);
  onPhoneLayout(() => place());
  addEventListener('fullscreenchange', place);
  addEventListener('resize', () => {
    if (mode === 'below') placeBelow();
    if (mode === 'float') placeFloat();
  });
  // QA2: a window still at its home follows the page when the video box changes size (a video's first frame grows the
  // player; on an upright tablet the side panel under it moves down), so it never ends up over the video.
  const followHome = new ResizeObserver(() => {
    if (mode === 'float' && !spot && !stage.hidden && !drag) placeFloat();
  });
  followHome.observe(theater);
  // QA-5: the home sits under the side panel's tabs, so it follows the cards above them too (the voice card grows and
  // shrinks with its status lines: the tabs moved 30 px while a side game opened and the window stayed over them).
  for (const card of document.querySelectorAll<HTMLElement>('.room .side > :not(.tabs-card)')) followHome.observe(card);
  // Fullscreen without the Fullscreen API (iPhone, the film page) is a class on the theater.
  new MutationObserver(() => {
    const fs = inFullscreen();
    const yt = overYoutube();
    if (fs !== wasFs || yt !== wasYoutube) {
      wasFs = fs;
      wasYoutube = yt;
      place();
    }
  }).observe(theater, { attributes: true, attributeFilter: ['class'] });
  let wasFs = inFullscreen();
  let wasYoutube = overYoutube();
  let wasShorts = shortsView();
  let wasCinema = cinemaOn();
  new MutationObserver(() => {
    const cinema = cinemaOn();
    if (cinema !== wasCinema) {
      wasCinema = cinema;
      // Cinema mode turned on over YouTube with a game open: the game goes away (a dot on 🎮), as in fullscreen.
      // QA2: a side game too (its free window would sit over the video).
      if (cinema && (overYoutube() || (!current && !!solo)) && !stage.hidden && !narrow.matches) return minimize('put away: cinema mode over the video');
      if (!stage.hidden) place();
    }
    const now = shortsView();
    if (now === wasShorts) return;
    wasShorts = now;
    if (now && solo) besideShorts(solo);
    place();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // GW-BIG: 📱 Shorts view pressed while my table shows on a computer or tablet: I want the Shorts, so the table is put
  // away (a dot on 🎮; 🎮 brings it back into the video's place, out of the Shorts view again). A Short that turns the
  // view on by itself instead takes me back to the room view (`place`). Our own press (`exitShorts`' way back) comes
  // with the table already off screen.
  // Capture phase: before room.ts's own listener turns the view on (applied at once without a view transition, the
  // class observer would otherwise see the table still showing and turn the view straight back off).
  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target as Element | null)?.closest?.('#shorts-enter') || !current || stage.hidden || narrow.matches) return;
      setLeftShorts(false);
      minimize('put away: the Shorts view');
    },
    true,
  );
  /** The free space right of the upright Short: the window goes there, made small enough to fit beside it. */
  function besideShorts(kind: Kind): void {
    save(`gamePlace:${kind}`, 'float');
    spotFor = kind;
    spot = { x: 1, y: 0.4 };
    saveSpot();
    requestAnimationFrame(() => {
      const [w] = sizeOf(kind).size;
      // Right of the video's column: since 0.9.92.2 the Shorts rail (and ▲▼) sit between the video and this space.
      const rail = document.getElementById('shorts-nav')?.getBoundingClientRect();
      const right = Math.max(wrap.getBoundingClientRect().right, rail && rail.width ? rail.right : 0);
      const beside = innerWidth - right - 3 * EDGE;
      if (beside > 0 && shownKind() === kind) {
        save(zoomKey(kind), String(Math.round(Math.max(MIN_ZOOM, Math.min(floatZoom(), beside / w)) * 1000) / 1000));
        if (mode === 'float') placeFloat();
        dispatchEvent(new Event('swm-layout'));
      }
    });
  }
  place();

  // W1 (owner, 10 Nov 2026): no game goes to its own full screen ("I don't want ANY game taken to full screen and made
  // huge"): two placements only, the video's place and the free window (inside the video's fullscreen while there is
  // one). Card GW's ⛶ and its whole-tab view are gone.

  // ---- Fit the game to its box: no scrollbars, ever (owner's rule) ----
  let fitting = false;
  /** GW5: a free window's head height in design pixels, per game and head shape (`refit`). */
  const headHeights = new Map<string, number>();
  /** QA2 (B2's sweep): the head's buttons show their words whenever they fit beside the game's name, else icons only. */
  let measureCanvas: HTMLCanvasElement | undefined;
  function fitHeadLabels(): void {
    stage.classList.add('head-labels');
    stage.classList.remove('head-wrap');
    const name = titleText.querySelector<HTMLElement>('.game-stage-title-name') ?? titleText;
    // An upright phone's head is icons only (pick 1); held sideways it has room for "Leave table" / "Close table".
    // QZ8: the name beside the words also counts as too tight when it would need a row of its own (Turkish "Bilgi
    // yarışması" on a sideways tablet: the head took two rows and the game lost their height): icons only then.
    const tightNow = () => head.scrollWidth > head.clientWidth + 1 || name.scrollWidth > name.clientWidth + 1 || name.getBoundingClientRect().right > title.getBoundingClientRect().right + 1;
    // GL4: "· started by Robin" gives way first (it is shortened or dropped below), so the buttons' words are measured
    // without it: a Turkish head lost its words to the opener's name while the English one kept them.
    const byNode = titleText.querySelector<HTMLElement>('.game-stage-title-by');
    if (byNode) byNode.style.display = 'none';
    const tight = tightNow();
    if ((isPhoneLayout() && !isSideways()) || tight) stage.classList.remove('head-labels');
    // QA-G7 (25 Nov sweep): a touch tablet has no hover for the tooltips, and ↩ (leave) and ⏹ (close the table) look
    // alike: when the full words don't fit, those two keep a short word ("Leave", "End"); icons only if even that won't.
    stage.classList.remove('head-short');
    if (tight && isTouch() && !hasMouse() && !isPhoneLayout()) {
      stage.classList.add('head-short');
      if (tightNow()) stage.classList.remove('head-short');
    }
    if (byNode) byNode.style.display = '';
    // QZ8: "· started by Robin" cut beside the words (Turkish at 1366: "· Robin a…") says just "· Robin"; when even that
    // is cut it goes (the tooltip has it all) and the buttons keep their words (QA2; GN2's first look: a Turkish Quiz
    // head lost its words to the opener's name). Widths are measured on a canvas, so the text changes only when it must
    // (a change is a mutation, and a mutation refits).
    const by = titleText.querySelector<HTMLElement>('.game-stage-title-by');
    if (by?.dataset.full) {
      const ctx = (measureCanvas ??= document.createElement('canvas')).getContext('2d');
      const cs = getComputedStyle(by);
      if (ctx) ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const full = by.dataset.full;
      const short = by.dataset.short ?? full;
      const room = title.getBoundingClientRect().right - by.getBoundingClientRect().left + 1;
      const fits = (text: string) => !ctx || ctx.measureText(text).width <= room;
      const want = fits(full) ? full : fits(short) ? short : '';
      if (by.textContent !== want) by.textContent = want;
    }
    // R10: a window too narrow for the game's name beside the icons gives the name its own row of the head (a phone's
    // Games tab keeps one row: its height goes to the game).
    if (!stage.classList.contains('in-tab') && name.getBoundingClientRect().right > title.getBoundingClientRect().right + 1) stage.classList.add('head-wrap');
  }
  /** GFIT1: the game mounted now fills the video's place (its root carries `data-fill`). */
  const fills = () => !!body.querySelector(':scope > [data-fill]');
  function refit(): void {
    const kind = shownKind();
    if (fitting || stage.hidden || !kind) return;
    // GW5 (owner, 17 Nov 2026: "every game looks the same at any size, only bigger or smaller"): a free window lays out
    // once at its design size (`frameDesign`) and the whole of it, head included, is scaled to the window, so nothing
    // wraps, collapses to icons or leaves empty bands as it is resized.
    let win = !narrow.matches && mode === 'float' ? stage.offsetWidth / frameDesign(kind)[0] : 0;
    // GL5 (a 1000 × 680 window, an upright 768 tablet: a side game's home squeezed under its smallest readable size, its
    // text at 12 px): a window smaller than its design lays the game out at its own size instead (its layout reflows to
    // the box, like the video's place), shrunk only if something still would not fit.
    // (Side games only, whose design is their smallest readable size: a table's frame may be dragged down to its
    // `minSize` and stays scaled, GW5; `SNUG` leaves the rounding of a window at exactly its smallest size alone.)
    const snug = !!win && win < SNUG && isSoloKind(kind);
    if (snug) win = 0;
    if (stage.classList.contains('snug') !== snug) stage.classList.toggle('snug', snug);
    head.style.zoom = win ? String(win) : '';
    fitHeadLabels();
    const W = frame.clientWidth;
    const H = frame.clientHeight;
    if (!W || !H) return;
    fitting = true;
    // Phones have their own narrow layouts: only overflow shrinks the game there.
    const [fw, fh] = narrow.matches ? [0, 0] : sizeOf(kind).fit;
    let scale = Math.min(1, fw ? W / fw : 1, fh ? H / fh : 1);
    // Card GW: a free window grown past the game's own size shows the game bigger
    // (in proportion, as at its own size) instead of stretching its layout: the scale grows with the window.
    // It keeps its own shape (the layout it was made for), centred in what is left over.
    let own: [number, number] | null = null;
    let designPick: { scale: number; own: [number, number] | null } | null = null;
    if (win) {
      // GW5: the game's own box is the frame in design pixels; the window keeps the design's shape, so this is the
      // design's inside (a screen-limited window may differ by a few px: the box follows it, never a band).
      // The chrome in design pixels: the head's own height (it is zoomed, so its offsetHeight is unscaled) and the border,
      // so the game's own box is the same whole numbers at every size.
      const [dw, dh] = frameDesign(kind);
      const bx = stage.offsetWidth - stage.clientWidth;
      const by = stage.offsetHeight - stage.clientHeight;
      // (A zoomed head's text snaps to whole pixels, so its height can differ by a pixel or two between zooms: the first
      // height seen for this game and head shape is kept.)
      const headKey = `${kind}:${stage.classList.contains('head-wrap')}`;
      const headH = headHeights.get(headKey) ?? head.offsetHeight;
      headHeights.set(headKey, headH);
      own = [dw - bx, dh - by - headH];
      scale = Math.min(W / own[0], H / own[1]);
    } else if (stage.classList.contains('in-tab') && !TAB_LAYOUT.has(kind)) {
      // PH2: a game without its own Games-tab layout yet (Game Studio adds them, `TAB_LAYOUT`) lays out at the height it
      // had on the phone's whole screen and is scaled into the panel, so nothing in it is squeezed.
      const ih = Math.max(H, TAB_H);
      scale = H / ih;
      own = [Math.round(W / scale), ih];
    } else if (!narrow.matches && mode === 'stage' && fills()) {
      // GFIT1: the game fills the box (its own layout stretches); only the reading size grows with the screen.
      scale = Math.max(1, Math.min(W / FILL_BASE[0], H / FILL_BASE[1], MAX_FILL));
      own = [Math.floor(W / scale), Math.floor(H / scale)];
    } else if (!narrow.matches && mode === 'stage') {
      // PROP (owner: "the same experience in both modes"): in the video's place the game keeps its own shape too, scaled
      // to the box like the free window, from the shape that suits the box best: its own (`size`) or its wide one (`wide`).
      const info = sizeOf(kind) as { size: readonly [number, number]; wide?: readonly [number, number] };
      for (const [sw, sh] of [info.size, ...(info.wide ? [info.wide] : [])]) {
        const iw = sw - CHROME_W;
        const ih = sh - CHROME_H;
        const up = Math.max(MIN_FIT, Math.min(W / iw, H / ih, MAX_STAGE));
        if (!own || up > scale) {
          scale = up;
          own = [iw, ih];
        }
      }
      // GW5 (Game Studio's GW3 handoff): a box smaller than the game's own size (a sideways tablet's video's place,
      // 740 × 650) no longer scales the game below its own size (its text went under 13 px): the game lays out in the box
      // itself at full size, shrunk only if something still would not fit (the loop below). If it would have to shrink
      // below the scaled design (Last Heart running: it needs ≈ 930 × 715), the scaled design stays.
      if (scale < 1) {
        designPick = { scale, own };
        scale = 1;
        own = null;
      }
    }
    const shrinkToFit = () => {
      for (let i = 0; i < 4; i++) {
        body.style.width = `${own ? own[0] : W / scale}px`;
        body.style.height = `${own ? own[1] : H / scale}px`;
        body.style.transform = scale !== 1 ? `scale(${scale})` : '';
        let over = Math.max(body.scrollHeight / body.clientHeight, body.scrollWidth / body.clientWidth);
        // Boxes that clip their own content (the drawing's overlay, the quiz card) must fit too.
        let inside = 0;
        for (const box of body.querySelectorAll<HTMLElement>(FIT_INSIDE)) {
          if (box.clientHeight > 0 && !box.hidden) {
            over = Math.max(over, box.scrollHeight / box.clientHeight);
            inside = Math.max(inside, box.scrollHeight - box.clientHeight);
          }
        }
        if (over <= 1.005 || scale <= MIN_FIT) break;
        // LH2: a game laid out in a fixed box of its own (`own`) that overflows it does not shrink by scaling (the box stays
        // the same, so the overflow did too and the scale fell to MIN_FIT: six at Last Heart showed at 0.4): the box
        // grows to the content and the whole is scaled into the window.
        // SB5: a clipping box inside (`FIT_INSIDE`) that overflows grows the box by what it lacks (a wider font wraps the
        // Snack Bar's head to two lines: its own box overflowed while the body did not, and scaling never fixed it).
        const grow: [number, number] | null = own ? [Math.max(own[0], body.scrollWidth), Math.max(own[1], body.scrollHeight, own[1] + Math.ceil(inside))] : null;
        if (own && grow && (grow[0] > own[0] + 1 || grow[1] > own[1] + 1)) {
          own = grow;
          scale = Math.max(MIN_FIT, Math.min(W / own[0], H / own[1]));
        } else scale = Math.max(MIN_FIT, scale / over);
      }
    };
    shrinkToFit();
    if (designPick && scale < designPick.scale - 0.005) {
      ({ scale, own } = designPick);
      shrinkToFit();
    }
    body.style.left = own ? `${Math.max(0, Math.round((W - own[0] * scale) / 2))}px` : '';
    body.style.top = own ? `${Math.max(0, Math.round((H - own[1] * scale) / 2))}px` : '';
    stage.style.setProperty('--fit', String(scale));
    stage.classList.toggle('fill', !narrow.matches && mode === 'stage' && fills());
    fitting = false;
  }
  let fitQueued = false;
  const queueFit = () => {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => {
      fitQueued = false;
      refit();
    });
  };
  new ResizeObserver(queueFit).observe(frame);
  /**
   * Card NIGHT1 (CI game-steady, laptop/tr/snack after a day change): a game's window stays hidden until the font files
   * its text needs have arrived, then the game is fitted and shown (800 ms at most). A Turkish "ş" or "ğ" loads the
   * latin-ext file only when it first shows (today's ⭐ special put one there), and the game was fitted to the fallback
   * font a frame before the real one came: the whole game jumped from 0.97 to 1. Five Frames, Window Garden and the
   * window's own title did the same on a reload with slow font files.
   */
  let fontsSeq = 0;
  const afterFonts = (): void => {
    if (!document.fonts) return;
    // Laid out now (hidden is still laid out), so the font files its text needs are asked for.
    void stage.offsetHeight;
    // The faces its text needs, asked for by name: a file the layout hasn't asked for yet (Turkish letters → latin-ext)
    // still counts, where `document.fonts.status` may say 'loaded' a moment before it starts (Linux CI).
    const text = stage.textContent ?? '';
    const fonts = new Set<string>();
    for (const node of [stage, ...stage.querySelectorAll('*')].slice(0, 400)) {
      const style = getComputedStyle(node);
      fonts.add(`${style.fontStyle} ${style.fontWeight} 16px ${style.fontFamily}`);
    }
    const missing = [...fonts].filter((font) => {
      try {
        return !document.fonts.check(font, text);
      } catch {
        return false;
      }
    });
    // Even with every face there, the window stays hidden until its size settles: a game's own fitting (Snack Bar's
    // rows on Linux CI) can still refit it a frame after it first showed.
    for (const font of missing) document.fonts.load(font, text).catch(() => {});
    const seq = ++fontsSeq;
    const until = performance.now() + 800;
    stage.setAttribute('data-fonts', '');
    // Waits again while more files start loading (the room's own text arriving while the game waits): 800 ms at most.
    const wait = (): void => {
      if (seq !== fontsSeq) return;
      const waiting = document.fonts.status === 'loading' || missing.some((font) => !document.fonts.check(font, text));
      if (waiting && performance.now() < until) {
        void Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, until - performance.now()))]).then(() => requestAnimationFrame(wait));
        return;
      }
      queueFit();
      // Shown once the window and the game keep their size for two frames (the game's own fitting, e.g. Snack Bar's
      // rows, runs a frame or two after the refit): ten frames at most.
      let last = '';
      let same = 0;
      const settle = (frames: number): void => {
        if (seq !== fontsSeq) return;
        const r = stage.getBoundingClientRect();
        const g = body.firstElementChild?.getBoundingClientRect();
        const now = `${r.width},${r.height},${g?.width},${g?.height},${getComputedStyle(stage).getPropertyValue('--fit')}`;
        same = now === last ? same + 1 : 0;
        last = now;
        if (same >= 2 || frames >= 10) stage.removeAttribute('data-fonts');
        else requestAnimationFrame(() => settle(frames + 1));
      };
      requestAnimationFrame(() => settle(0));
    };
    wait();
  };
  // A new phase (lobby → question → podium) changes what has to fit.
  // 0.9.97.134: something shown or hidden too (Snack Bar's `fitRows` hides the stands that do not fit after the window
  // was scaled for more of them: without a new fit the game stayed shrunk, its text under 11 px on an upright tablet).
  // QZ8: `data-squeeze` is Quiz's card settling on a smaller step for a long question (quiz.ts `fitCard`).
  new MutationObserver(queueFit).observe(body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'data-fill', 'data-squeeze'] });
  // Classics changed its screen (picker ↔ a board): the free window takes that screen's size.
  body.addEventListener('swm-game-size', () => {
    if (mode === 'float') placeFloat();
    queueFit();
    dispatchEvent(new Event('swm-layout'));
  });

  const meId = () => opts.me().id;
  const canClose = (table: RoomGame) => table.by.id === meId() || opts.amHost();
  const titleOf = (kind: RoomGameKind) => t(`games.${kind}.title`);
  /** People who have this table open (one entry per person, R11: by the server's person key). */
  function peopleAt(id: string): Member[] {
    const seen = new Set<string>();
    return opts.members().filter((m) => {
      if (m.table !== id || m.tv) return false;
      const key = personOf(m);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function labels(): void {
    hubButton.label(t('hub.title'));
    minimizeButton.label(t('game.minimize'));
    leaveButton.label(t('hub.leave'));
    endButton.label(t('hub.close'));
    leaveButton.short(t('hub.leaveShort'));
    endButton.short(t('hub.end'));
    moreButton.label(t('more.button'));
    leaveButton.node.hidden = !current;
    for (const b of triggers) b.title = t('hub.title');
    stage.classList.toggle('solo-game', !current && !!solo);
    if (current) {
      titleIcon.replaceChildren(gameIcon(current.kind));
      // R10: the game's name never shrinks; only "· started by …" gets cut in a narrow window (the tooltip has it all).
      // ROOM-POLISH: my own table says "started by you", not my name.
      const mine = current.by.id === meId();
      const by = mine ? t('game.byYou') : t('game.by', { name: current.by.name });
      const short = mine ? by : current.by.name;
      titleText.replaceChildren(el('span', { class: 'game-stage-title-name' }, titleOf(current.kind)), el('span', { class: 'game-stage-title-by', 'data-full': `\u00a0· ${by}`, 'data-short': `\u00a0· ${short}` }, `\u00a0· ${by}`));
      title.title = `${titleOf(current.kind)} · ${by}`;
      endButton.node.hidden = !canClose(current);
    } else if (solo) {
      titleIcon.replaceChildren(soloIcon(solo));
      // Card GP: just the game's name, so it shows in full in the narrow window; "just you, on the side" is its tooltip.
      titleText.textContent = t(`games.${solo}.title`);
      title.title = `${t(`games.${solo}.title`)} · ${t('hub.solo')}`;
      endButton.node.hidden = true;
    }
    phoneHead();
    for (const b of triggers) {
      b.classList.toggle('game-on', tables.length > 0);
      b.classList.toggle('game-new', unseenNews(load(SEEN_KEY)).length > 0);
    }
    if (!menu.hidden) drawHub();
  }

  // ---- The hub: the games gallery (card GG, owner's pick B "two tabs"), drawn by its own chunk ----
  const TAB_KEY = 'opt:hubTab';
  let gallery: typeof import('./gallery.ts') | null = null;
  let galleryLoading = false;
  const loadGallery = (): void => {
    if (galleryLoading) return;
    galleryLoading = true;
    void import('./gallery.ts').then(
      (m) => {
        gallery = m;
        if (!menu.hidden) drawHub();
      },
      // A failed load (offline, a new deploy): the next open tries again.
      () => (galleryLoading = false),
    );
  };
  // GL7 (local hand tests round 6: a phone's Games tab was blank for about a second): the hall's chunk loads once the
  // room has settled, not at the first press, so the hall draws at once.
  whenIdle(loadGallery);
  /** GL7: until the hall's chunk is there, its title and grey card shapes (never an empty sheet). */
  const hubPlaceholder = (): HTMLElement =>
    el(
      'div',
      { class: 'hub-wait', 'aria-busy': 'true', role: 'status', 'aria-label': t('hub.title') },
      el('b', { class: 'hub-wait-title' }, `🎮 ${t('hub.title')}`),
      el('div', { class: 'hub-wait-tabs', 'aria-hidden': 'true' }, el('span', { class: 'hub-wait-tab' }), el('span', { class: 'hub-wait-tab' }), el('span', { class: 'hub-wait-count' })),
      el('span', { class: 'hub-wait-strip', 'aria-hidden': 'true' }),
      el('span', { class: 'hub-wait-label', 'aria-hidden': 'true' }),
      el('div', { class: 'hub-wait-cards', 'aria-hidden': 'true' }, ...Array.from({ length: 6 }, () => el('span', { class: 'hub-wait-card' }))),
    );
  function drawHub(): void {
    if (!gallery) {
      if (!menu.querySelector('.hub-wait')) menu.replaceChildren(hubPlaceholder());
      // The hall's own box (a phone: the Games tab's panel, not a pop-up off the hidden 🎮).
      menu.classList.add('gallery');
      loadGallery();
      return;
    }
    menu.replaceChildren(
      ...gallery.renderGallery({
        tab: load(TAB_KEY) === 'side' ? 'side' : 'together',
        setTab: (id) => {
          save(TAB_KEY, id);
          drawHub();
        },
        news: unseenNews(load(SEEN_KEY)),
        tables,
        currentId: current?.id ?? null,
        solo,
        peopleAt,
        canClose,
        titleOf,
        soloIcon,
        gameIcon,
        avatarNode,
        redraw: () => {
          if (!menu.hidden) drawHub();
        },
        join: (table) => {
          setHub(false);
          void open(table);
        },
        close: (id) => void endTable(id),
        openTable: (kind) => void pickTable(kind),
        openSolo: (kind) => {
          setHub(false);
          void openSolo(kind);
        },
      }),
    );
    menu.classList.add('gallery');
    requestAnimationFrame(keepHubOnScreen);
  }

  /** Slides the gallery back onto the screen when its button sits near an edge (phones: a bottom sheet). */
  function keepHubOnScreen(): void {
    menu.style.removeProperty('translate');
    if (menu.hidden || isPhoneLayout()) return;
    const r = menu.getBoundingClientRect();
    const dx = r.left < EDGE ? EDGE - r.left : r.right > innerWidth - EDGE ? innerWidth - EDGE - r.right : 0;
    let dy = r.top < EDGE ? EDGE - r.top : r.bottom > innerHeight - EDGE ? innerHeight - EDGE - r.bottom : 0;
    // GL5 (THEME10's first look: on an upright tablet the hall opened from the rail hung down over the chat and Join
    // voice): on a tablet it moves up to stay inside the video's card when it fits there.
    const card = theater.getBoundingClientRect();
    // (Taller than the card, an iPad mini's: it starts at the card's top, so it covers as little below as it can.)
    if (isTablet() && r.top < card.bottom && r.bottom + dy > card.bottom) dy = Math.max(card.bottom - EDGE / 2 - r.bottom, card.top - r.top);
    if (dx || dy) menu.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
  }

  // Card R8: the side games' chunks (their pictures and "How to play" cards are inlined in them) start loading as soon
  // as the hall opens, so a game picked from it shows its cards at once instead of after a network round trip.
  // GP1 (owner, 15 Nov 2026: "Classics stutters while opening"): the tables' chunks too, the most played first, each
  // after the previous one so the hall itself keeps drawing smoothly.
  let soloWarm = false;
  function warmSolo(): void {
    if (soloWarm) return;
    soloWarm = true;
    void import('./snack-bar.ts').catch(() => (soloWarm = false));
    void import('./garden.ts').catch(() => (soloWarm = false));
    void import('./five-frames.ts').catch(() => (soloWarm = false));
    const tables: (() => Promise<unknown>)[] = [() => import('./match.ts'), () => import('./sea.ts'), () => import('./duel.ts'), () => import('./quiz.ts'), () => import('./draw.ts'), () => import('./poker.ts')];
    void tables.reduce((chain, load) => chain.then(load).catch(() => undefined), Promise.resolve<unknown>(undefined));
  }

  // GP1: how long the last game took from the click in the hall to its first frame (the Test Lab's `games.openTime`).
  let openClickAt = 0;
  let lastOpen: { kind: string; ms: number } | null = null;
  const markOpened = (kind: string): void => {
    if (!openClickAt) return;
    const from = openClickAt;
    openClickAt = 0;
    requestAnimationFrame(() => (lastOpen = { kind, ms: Math.round(performance.now() - from) }));
  };
  function openTable(kind: RoomGameKind): void {
    openClickAt = performance.now();
    wanted = kind;
    wantedAt = Date.now();
    // Card R1: pressed while the room connection was reconnecting (a deploy, a network blip) the request used to
    // be lost and the game opened only on the second press: it goes out again once the room is back.
    wantedUnsent = send({ t: 'table', open: kind }) === false;
    setHub(false);
  }

  /**
   * GN2 (owner, 23 Nov 2026): a game picked in the games hall while a table I opened is still open asks first, in the
   * page's own dialog: "Close it and open {new game}?". Yes closes my table for everyone (as its "Close table" does:
   * the opener ends a table for the whole room) and then opens the new one in my frame (SLOT1); no keeps everything as
   * it is. Side games switch without asking (`openSolo`). Resolves with what happened (the Test Lab's `game.switch`).
   */
  async function pickTable(kind: RoomGameKind): Promise<'opened' | 'kept' | 'closed-and-opened'> {
    const me = meId();
    const mine = current && current.by.id === me ? current : tables.find((x) => x.by.id === me);
    if (!mine) {
      openTable(kind);
      return 'opened';
    }
    setHub(false);
    const sure = await confirmDialog({
      icon: '🎲',
      title: t('hub.switchAsk', { game: titleOf(mine.kind), next: titleOf(kind) }),
      text: t('hub.switchAskText'),
      yes: t('hub.switchYes'),
      no: t('hub.switchNo'),
      danger: true,
      destructive: true,
    });
    if (!sure) return 'kept';
    // The table may have gone while the dialog was open: then the new one simply opens.
    if (tables.some((x) => x.id === mine.id)) send({ t: 'table', close: mine.id });
    openTable(kind);
    return 'closed-and-opened';
  }

  function setHub(show: boolean): void {
    if (show) {
      warmSolo();
      drawHub();
      requestAnimationFrame(keepHubOnScreen);
    }
    else if (!menu.hidden) {
      // Closing the hub counts as having seen what's new.
      save(SEEN_KEY, LATEST_NEWS);
      for (const b of triggers) b.classList.remove('game-new');
    }
    menu.hidden = !show;
    for (const b of triggers) b.setAttribute('aria-expanded', String(show && menu.parentElement === b.parentElement));
  }
  const triggers = [button, ...(opts.extraButtons ?? [])];

  // ---- My table ----
  // BHG: the tab remembers the table I am at (and whether it was minimized), so a reload mid-game takes me back to it.
  const atKey = `swm:table:${location.pathname}`;
  const rememberAt = (at: { id: string; min: boolean } | null) => {
    try {
      if (at) sessionStorage.setItem(atKey, JSON.stringify(at));
      else sessionStorage.removeItem(atKey);
    } catch {
      /* storage blocked: a reload simply leaves the table */
    }
  };
  const rememberedAt = (): { id: string; min: boolean } | null => {
    try {
      const at = JSON.parse(sessionStorage.getItem(atKey) ?? 'null') as { id?: unknown; min?: unknown } | null;
      return at && typeof at.id === 'string' ? { id: at.id, min: at.min === true } : null;
    } catch {
      return null;
    }
  };

  /** `resume`: back to the table this tab was at (a reload), not a fresh open: no automatic pause then. */
  /**
   * The room's intro (`.swm-intro`, over the video for its first seconds) ends when a game opens: in the video's place it
   * sat over the game and took the first click on its head (Game Studio + B2's QA1 matrix). room.ts sees it leave.
   */
  const endIntro = () => wrap.querySelector('.swm-intro')?.remove();

  async function open(table: RoomGame, resume = false): Promise<void> {
    // CI13: someone else's table opened (an invite, the hall, the chat's game line) while my own table was still asked
    // for: the newer choice wins. The room's late answer used to open my table on top of it, even after I had put the
    // game away (a slow room: the frame went back to the game seconds later). My asked-for table, nobody at it, closes
    // by itself (TABLE_EMPTY_MS on the server).
    if (wanted && table.by.id !== meId()) wanted = null;
    document.getElementById('game-invite')?.remove();
    endIntro();
    rememberAt({ id: table.id, min: false });
    if (stage.hidden) slideIn(stage);
    stage.hidden = false;
    for (const b of triggers) b.classList.remove('game-waiting');
    if (current?.id === table.id && unmount) return place();
    // GW-BIG: back to the table I had left the Shorts view for (a reload): the way back to the Shorts holds.
    if (resume) {
      try {
        leftShorts = sessionStorage.getItem(LEFT_SHORTS_KEY) === '1';
      } catch {
        /* storage blocked */
      }
    }
    unmount?.();
    unmount = null;
    headSlot.replaceChildren();
    solo = null;
    current = table;
    labels();
    place();
    send({ t: 'at', table: table.id });
    if (!resume) autoPause();
    body.replaceChildren(el('p', { class: 'muted game-stage-loading' }, '…'));
    const { name, avatar } = opts.me();
    // Game code lives in separate chunks: not downloaded when entering the room.
    const seq = ++openSeq;
    // Still the open that counts (not switched, closed or opened again while the chunk loaded): GL8.
    const fresh = () => seq === openSeq && current?.id === table.id;
    let stop: (() => void) | null = null;
    if (table.kind === 'draw') {
      const m = await import('./draw.ts');
      if (fresh()) stop = m.mountDraw(body, table.id, name, avatar, (who) => silent(opts.members(), opts.members().filter(opts.blocked).map((one) => one.id)).has(who));
    } else if (table.kind === 'quiz') {
      const m = await import('./quiz.ts');
      if (fresh()) stop = m.mountQuiz(body, table.id, name, avatar);
    } else if (table.kind === 'poker') {
      const m = await import('./poker.ts');
      if (fresh()) stop = m.mountPoker(body, table.id, name, avatar);
    } else if (table.kind === 'sea') {
      const m = await import('./sea.ts');
      if (fresh()) stop = m.mountSea(body, table.id, name, avatar);
    } else if (table.kind === 'duel') {
      const m = await import('./duel.ts');
      if (fresh()) stop = m.mountDuel(body, table.id, name, avatar);
    } else {
      const m = await import('./match.ts');
      if (fresh()) stop = m.mountMatch(body, table.kind, table.id, name, avatar);
    }
    // Switched, closed or opened again while loading: the newer open (or nothing) owns the window.
    if (!stop) return;
    // GL2: hidden until the table has drawn its first state (answered.ts `tableDrawn`); one that has not answered in 4 s
    // shows anyway, with its own "reconnecting" line.
    const page = body.firstElementChild;
    page?.setAttribute('data-pending', '');
    setTimeout(() => page?.removeAttribute('data-pending'), 4000);
    afterFonts();
    queueFit();
    markOpened(table.kind);
    unmount = stop;
  }

  /** When the last automatic pause happened (the Test Lab's status line). */
  let pausedAt = 0;
  /**
   * 0.9.97.114 (owner): a table that opens in the video's place while the video plays pauses it, once, for everyone
   * (nobody watches a film hidden under a game). Never over YouTube (the table sits beside the player there, so the film
   * stays in view), never for side games (the free window), and closing the table doesn't play it again.
   */
  function autoPause(): void {
    // SLOT1: only a phone's Games tab still pauses (the video's place unloads my video instead, see `syncPlaced`).
    // PH5b: a phone's Games tab takes my frame now (my video unloads, the others keep watching): nothing pauses.
    if (phoneTab() || !stage.classList.contains('in-tab') || !current || !opts.pauseVideo?.()) return;
    pausedAt = Date.now();
    // GP1 (first look): in a phone's Games tab a note under the head covered the game's own title and buttons; GW4: on a
    // computer it covered Sea Battle's "My sea" header the same way. The head's title line says it for 2.8 s instead,
    // everywhere (it covers nothing). QA-9 (QA4 sweep): beside the game's name, in the place of "· started by …" (it
    // replaced the name, so for those seconds nothing named the game); QA-7: no bubble above the head any more when the
    // words don't fit (on a tablet it floated over "Now playing" and the head's top edge), see below.
    titleNote.textContent = `⏸ ${t('game.pausedForGame')}`;
    titleNote.hidden = false;
    title.classList.add('noting');
    const done = () => {
      fit.disconnect();
      titleNote.hidden = true;
      title.classList.remove('noting');
    };
    // A narrow head (a tablet's: 20–90 px for the title once the game's own buttons are in) cut the note to "⏸ Vide…",
    // a phone's cut the name too: the short words, and when the note or the name is still cut, ⏸ alone (its words for
    // screen readers and as the tooltip). Checked as the head fills in after the window opens (its sizes change, and a
    // little later for what doesn't resize: the first look caught "Video paus…" at 1366).
    // Measured by the text's own width, not scrollWidth: whole pixels hid a 0.2 px overflow that still drew "…".
    const cut = (node: Element | null): boolean => {
      if (!node) return false;
      const range = document.createRange();
      range.selectNodeContents(node);
      const style = getComputedStyle(node);
      const right = node.getBoundingClientRect().right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
      return range.getBoundingClientRect().right > right + 0.05;
    };
    const fitNote = () => {
      if (titleNote.hidden) return;
      const name = titleText.querySelector('.game-stage-title-name');
      if (!cut(titleNote) && !cut(name)) return;
      if (!titleNote.dataset.short) {
        titleNote.dataset.short = '1';
        titleNote.textContent = `⏸ ${t('game.pausedShort')}`;
        if (!cut(titleNote) && !cut(name)) return;
      }
      if (titleNote.dataset.short === '2') return;
      titleNote.dataset.short = '2';
      titleNote.replaceChildren(el('span', { 'aria-hidden': 'true' }, '⏸'), el('span', { class: 'sr-only' }, t('game.pausedForGame')));
    };
    const fit = new ResizeObserver(fitNote);
    titleNote.title = t('game.pausedForGame');
    delete titleNote.dataset.short;
    fit.observe(titleNote);
    fit.observe(title);
    for (const ms of [250, 800]) setTimeout(fitNote, ms);
    setTimeout(done, 2800);
  }

  // Card GC2a (owner: "pressing random keys threw me out of Quiz"): why the game last went off my screen, and whether a
  // key or a pointer did it, for the Test Lab's `game.lastExit` and the console. A Tab-focused head button pressed by
  // Enter / Space is the keyboard's way out; the leave / close confirms open on Cancel since GC2a.
  let lastInput: 'key' | 'pointer' = 'pointer';
  addEventListener('keydown', () => (lastInput = 'key'), true);
  addEventListener('pointerdown', () => (lastInput = 'pointer'), true);
  let lastExit = '';
  function noteExit(why: string): void {
    if (!current && !solo) return;
    lastExit = `${new Date().toLocaleTimeString()} · ${why} · by ${lastInput === 'key' ? 'a key' : 'a pointer'}${lastInput === 'key' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? ` (focus: ${document.activeElement.getAttribute('aria-label') || document.activeElement.textContent?.trim().slice(0, 30) || document.activeElement.tagName})` : ''}`;
    console.info(`[game] off screen: ${lastExit}`);
  }

  /** Leave my table (for me only): the game closes, the room learns I'm no longer there. */
  function leave(tell = true, why = 'left'): void {
    noteExit(why);
    // A solo game closes for me only: the room never knew about it.
    if (!current) tell = false;
    unmount?.();
    unmount = null;
    headSlot.replaceChildren();
    current = null;
    solo = null;
    rememberAt(null);
    stage.hidden = true;
    place();
    body.replaceChildren();
    for (const b of triggers) b.classList.remove('game-waiting');
    if (tell) send({ t: 'at', table: null });
  }

  function minimize(why = 'put away'): void {
    if (!stage.hidden) noteExit(why);
    if (current || solo) rememberAt({ id: current ? current.id : `solo:${solo}`, min: true });
    stage.hidden = true;
    place();
    if (current || solo) for (const b of triggers) b.classList.add('game-waiting');
  }

  /** Opens a solo game on the side; my table (if any) is left first: the window shows one game at a time. */
  async function openSolo(kind: SoloKind): Promise<void> {
    openClickAt ||= performance.now();
    // CI13: a side game picked after asking for a table: the newer choice wins (see `open`).
    wanted = null;
    document.getElementById('game-invite')?.remove();
    endIntro();
    if (stage.hidden) slideIn(stage);
    stage.hidden = false;
    for (const b of triggers) b.classList.remove('game-waiting');
    if (solo === kind && unmount) return place();
    if (current) leave(true, 'left for a side game');
    rememberAt({ id: `solo:${kind}`, min: false });
    unmount?.();
    unmount = null;
    headSlot.replaceChildren();
    solo = kind;
    labels();
    if (shortsView()) besideShorts(kind);
    stage.hidden = false;
    place();
    body.replaceChildren(el('p', { class: 'muted game-stage-loading' }, '…'));
    // Its code and stylesheet are a separate chunk: not downloaded when entering the room.
    // GL8: only the newest open mounts (see `openSeq`).
    const seq = ++openSeq;
    const fresh = () => seq === openSeq && solo === kind;
    let stop: (() => void) | null = null;
    if (kind === 'garden') {
      const m = await import('./garden.ts');
      if (fresh()) stop = m.mountGarden(body, soloRoom);
    } else if (kind === 'word') {
      const m = await import('./five-frames.ts');
      if (fresh()) stop = m.mountFiveFrames(body);
    } else {
      const m = await import('./snack-bar.ts');
      if (fresh()) stop = m.mountSnackBar(body, soloRoom);
    }
    if (!stop) return;
    afterFonts();
    queueFit();
    markOpened(kind);
    unmount = stop;
  }

  function invite(table: RoomGame): void {
    document.getElementById('game-invite')?.remove();
    const join = el('button', { type: 'button', class: 'btn small-btn primary' }, t('hub.join'));
    const later = el('button', { type: 'button', class: 'btn small-btn' }, t('game.later'));
    // GFIT1 (Planner): the words in their own span, so a narrow phone shortens them with "…" (a flex box's bare text
    // was cut with no ellipsis).
    const words = t('hub.opened', { name: table.by.name, game: titleOf(table.kind) });
    const text = el('span', { class: 'game-invite-text', title: words }, gameIcon(table.kind), el('span', { class: 'game-invite-words' }, words));
    const card = el('div', { id: 'game-invite', class: 'home-ask game-invite', role: 'status', 'data-table': table.id }, text, join, later);
    join.addEventListener('click', () => void open(table));
    later.addEventListener('click', () => card.remove());
    wrap.append(card);
    setTimeout(() => card.remove(), 20_000);
  }

  /** Asks first while my table's game is in progress (leaving or ending it then is a real loss). */
  async function sure(kind: 'leave' | 'end'): Promise<boolean> {
    if (kind === 'leave' && !gameLive()) return true;
    return confirmDialog({
      icon: kind === 'end' ? '⏹' : '↩',
      title: t(kind === 'end' ? 'hub.closeAsk' : 'hub.leaveAsk'),
      text: t(kind === 'end' ? 'hub.closeAskText' : 'hub.leaveAskText'),
      yes: t(kind === 'end' ? 'hub.close' : 'hub.leave'),
      danger: true,
      // QA26: closing a table ends the game for everyone (red); leaving it is not (accent).
      destructive: kind === 'end',
    });
  }
  async function endTable(id: string): Promise<void> {
    if (await sure('end')) send({ t: 'table', close: id });
  }
  // PH2: in the phone's Games tab another tab already puts the game away, so a side game's ✕ closes it (its progress is
  // kept) and the hall shows there again.
  minimizeButton.node.addEventListener('click', () => (stage.classList.contains('in-tab') && !current ? leave(false, 'closed (✕)') : minimize('put away (✕ Back to video)')));
  leaveButton.node.addEventListener('click', async () => {
    const table = current;
    if (table && (await sure('leave')) && current?.id === table.id) leave(true, 'left (Leave table, confirmed)');
  });
  endButton.node.addEventListener('click', () => current && void endTable(current.id));
  /** PH2: what the phone's Games tab shows (the Test Lab's `phoneGames.state`, the harnesses). */
  function phoneGamesState() {
    const html = document.documentElement;
    const panel = gamesPanel()?.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    const scale = Number(/scale\(([\d.]+)\)/.exec(body.style.transform)?.[1] ?? 1);
    return {
      tab: html.dataset.phTab ?? null,
      game: shownKind(),
      shown: !stage.hidden,
      inTab: stage.classList.contains('in-tab'),
      waiting: document.getElementById('ph-tab-games')?.classList.contains('game-waiting') ?? false,
      upright: isSideways() ? 'sideways' : 'upright',
      fit: {
        panel: panel ? [Math.round(panel.width), Math.round(panel.height)] : null,
        window: [Math.round(box.width), Math.round(box.height)],
        scale: Math.round(scale * 100) / 100,
        inPanel: !!panel && box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1 && box.left >= panel.left - 1 && box.right <= panel.right + 1,
        cut: frame.scrollHeight > frame.clientHeight + 1 || frame.scrollWidth > frame.clientWidth + 1,
      },
    };
  }
  /** An upright phone with a table: Leave / Close live behind ⋯ (QA2). */
  function tightHead(): boolean {
    return isPhoneLayout() && (!isSideways() || phoneTab()) && !!current;
  }
  // While the head is tight, Leave / Close wait in the menu (a phone sheet, `.live-menu`, out of the page until ⋯).
  function closeMore(): void {
    morePop.hidden = true;
    morePop.remove();
    moreButton.node.setAttribute('aria-expanded', 'false');
  }
  function phoneHead(): void {
    const tight = tightHead();
    if (tight && leaveButton.node.parentElement !== morePop) morePop.append(leaveButton.node, endButton.node);
    if (!tight && leaveButton.node.parentElement === morePop) {
      closeMore();
      moreButton.node.before(leaveButton.node, endButton.node);
    }
    for (const b of [leaveButton.node, endButton.node]) {
      if (tight) b.setAttribute('role', 'menuitem');
      else b.removeAttribute('role');
    }
    moreButton.node.hidden = !tight || (leaveButton.node.hidden && endButton.node.hidden);
  }
  moreButton.node.setAttribute('aria-haspopup', 'menu');
  moreButton.node.setAttribute('aria-expanded', 'false');
  moreButton.node.addEventListener('click', () => {
    if (!morePop.hidden) return closeMore();
    document.body.append(morePop);
    morePop.hidden = false;
    moreButton.node.setAttribute('aria-expanded', 'true');
  });
  // A choice in the menu (it asks first where the head's button asks), a tap elsewhere or Esc closes it.
  morePop.addEventListener('click', () => closeMore());
  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Node | null;
    if (!morePop.hidden && target && !morePop.contains(target) && !moreButton.node.contains(target)) closeMore();
  });
  document.addEventListener('keydown', (event) => event.key === 'Escape' && closeMore());
  // Closing the tab (or reloading it) in the middle of a game asks first. Automated browsers only with
  // `opt:leaveWarn` = '1' (a harness that reloads mid-game would otherwise be stopped by the prompt).
  addEventListener('beforeunload', (event) => {
    if (!current || !gameLive()) return;
    if (navigator.webdriver && load('opt:leaveWarn') !== '1') return;
    event.preventDefault();
    event.returnValue = '';
  });
  // Bug W3: the head's 🎮 opens the games hall next to itself. It used to open it beside the toolbar's 🎮, which a
  // computer hides, so nothing showed. The hall hangs from a fixed box under the button (inside the fullscreen view
  // while there is one, or the browser would hide it).
  const headMenuWrap = el('div', { class: 'game-menu-wrap more-game-wrap head-game-wrap' });
  // Above the window in every placement, the game's own full screen included (no room.css rule: its budget is full).
  headMenuWrap.style.zIndex = '2147483001';
  function hubFromHead(): void {
    if (!menu.hidden && menu.parentElement === headMenuWrap) return setHub(false);
    const parent = document.fullscreenElement ?? document.body;
    if (headMenuWrap.parentElement !== parent) parent.append(headMenuWrap);
    if (menu.parentElement !== headMenuWrap) headMenuWrap.append(menu);
    setHub(true);
    // 0.9.97.112 (owner): from a free window the hall slides out of the window's left side (its right side when there
    // is no room on the left), level with its top, so it shows wherever the window is; elsewhere it hangs under the 🎮.
    const r = hubButton.node.getBoundingClientRect();
    const win = stage.getBoundingClientRect();
    const mw = menu.getBoundingClientRect().width || 440;
    let from: 'left' | 'right' | null = null;
    if (mode === 'float' && !isPhoneLayout()) from = win.left - 2 * EDGE >= mw ? 'left' : innerWidth - win.right - 2 * EDGE >= mw ? 'right' : null;
    headMenuWrap.style.top = `${Math.round(from ? win.top : r.bottom + 6)}px`;
    headMenuWrap.style.right = `${Math.round(from === 'left' ? innerWidth - win.left + EDGE : from === 'right' ? innerWidth - win.right - EDGE - mw : Math.max(EDGE, innerWidth - r.right))}px`;
    headMenuWrap.dataset.side = from ?? 'below';
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      menu.animate([{ opacity: 0, transform: `translateX(${from === 'left' ? 24 : -24}px)` }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    requestAnimationFrame(keepHubOnScreen);
  }
  hubButton.node.addEventListener('click', hubFromHead);
  function hubBeside(trigger: HTMLElement): void {
    if (!menu.hidden && menu.parentElement === headMenuWrap) return setHub(false);
    if (headMenuWrap.parentElement !== document.body) document.body.append(headMenuWrap);
    if (menu.parentElement !== headMenuWrap) headMenuWrap.append(menu);
    setHub(true);
    const r = trigger.getBoundingClientRect();
    const mh = menu.getBoundingClientRect().height;
    headMenuWrap.style.top = `${Math.round(Math.max(EDGE, Math.min(r.top, innerHeight - EDGE - mh)))}px`;
    headMenuWrap.style.right = `${Math.round(innerWidth - r.left + EDGE)}px`;
    headMenuWrap.dataset.side = 'left';
    requestAnimationFrame(keepHubOnScreen);
  }
  for (const trigger of triggers) {
    trigger.addEventListener('click', () => {
      // A minimized table comes back first; the hub is one more press away (or the head's 🎮).
      if (menu.hidden && current && stage.hidden) return void open(current);
      if (menu.hidden && solo && stage.hidden) return void openSolo(solo);
      // QA2 (B2's sweep): on a tablet the rail's 🎮 sits in the video's frame, which cut the hall's second row off
      // (upright) or hid "Next" (sideways): there the hall hangs from the fixed box instead, left of the 🎮, its top
      // level with the button and moved up as far as it needs to show whole.
      if (isTablet() && !inFullscreen() && trigger.closest('.fs-dock')) return hubBeside(trigger);
      // The hub opens next to the 🎮 that was pressed.
      if (trigger.parentElement && menu.parentElement !== trigger.parentElement) {
        trigger.parentElement.append(menu);
        if (!menu.hidden) return setHub(true);
      }
      setHub(!!menu.hidden);
    });
  }
  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (!menu.hidden && target && !menu.contains(target) && !triggers.some((b) => b.contains(target)) && !hubButton.node.contains(target)) setHub(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) setHub(false);
  });
  addEventListener('langchange', labels);
  labels();

  // Test Lab (bug W1–W5, GW2, GP1): the game window's commands live in the lab's own chunk (lab-tools.ts), so the room
  // page doesn't download their texts (scripts/size-budget.mjs). With the lab off nothing loads.
  const windowLab: WindowLab = {
    kind: shownKind,
    place: () => mode,
    table: () => !!current,
    reset: resetFloat,
    autoPause,
    setMode: () => {
      // GW-BIG: a table has one mode left (the video's place): only the state is written.
      const box = stage.getBoundingClientRect();
      const view = shortsView() ? 'shorts' : mode === 'stage' ? 'place' : mode === 'float' ? 'frame' : mode;
      return { mode: 'place', view, place: mode, big: cinemaOn(), leftShorts, gameFullscreen: !!document.fullscreenElement && stage.contains(document.fullscreenElement), pausedForPlace, fill: stage.classList.contains('fill'), fit: Number(stage.style.getPropertyValue('--fit')), own: [body.offsetWidth, body.offsetHeight], box: [Math.round(box.left), Math.round(box.top), Math.round(box.width), Math.round(box.height)], youtube: overYoutube() };
    },
    lastOpen: () => lastOpen,
    lastExit: () => lastExit,
    fit: () => {
      const box = stage.getBoundingClientRect();
      const fit = Number(stage.style.getPropertyValue('--fit')) || 1;
      let smallest = Infinity;
      for (const node of body.querySelectorAll<HTMLElement>('*')) {
        if (!node.offsetWidth || node.closest('[aria-hidden="true"], svg, [hidden]')) continue;
        if (![...node.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) continue;
        smallest = Math.min(smallest, parseFloat(getComputedStyle(node).fontSize) * fit);
      }
      return { kind: shownKind(), place: mode, fit: Math.round(fit * 1000) / 1000, snug: stage.classList.contains('snug'), box: [Math.round(box.width), Math.round(box.height)], smallestText: Number.isFinite(smallest) ? Math.round(smallest * 10) / 10 : null };
    },
    scaleTo: (arg) => {
      // GW5: the free window at its smallest, a middle or its largest size (the screen allows), then what it looks like.
      const kind = shownKind();
      if (!kind || mode !== 'float') return null;
      const { low, high } = zoomRange(kind);
      const want = arg === 'min' ? low : arg === 'max' ? high : (low + high) / 2;
      const zoom = floatZoom(want);
      placeFloat(zoom);
      refit();
      const box = stage.getBoundingClientRect();
      const [dw, dh] = frameDesign(kind);
      // The game's layout in its own pixels (before the scale): the same numbers at every size = nothing reflowed.
      // Heights only: a wrapped line changes a height; a ticking number only changes a width.
      const layout = [...body.querySelectorAll<HTMLElement>('*')].filter((e) => e.offsetParent).map((e) => e.offsetHeight).join(',');
      let hash = 0;
      for (let i = 0; i < layout.length; i++) hash = (hash * 31 + layout.charCodeAt(i)) | 0;
      return { kind, size: arg || 'mid', zoom: Math.round(zoom * 1000) / 1000, box: [Math.round(box.width), Math.round(box.height)], ratio: Math.round((box.width / box.height) * 1000) / 1000, design: Math.round((dw / dh) * 1000) / 1000, fit: Number(stage.style.getPropertyValue('--fit')), own: [body.offsetWidth, body.offsetHeight], labels: stage.classList.contains('head-labels'), layout: hash, head: Math.round(head.getBoundingClientRect().height) };
    },
    shown: () => !stage.hidden,
    hall: () => hubButton.node.click(),
    moreShown: () => !moreButton.node.hidden,
    more: () => moreButton.node.click(),
    phoneTab,
    phoneState: phoneGamesState,
    status: () => {
      const kind = shownKind();
      if (!kind) return '';
      const where = stage.hidden ? 'minimized' : mode;
      const home = mode === 'float' && !spot ? ' · home' : '';
      const hall = !menu.hidden && menu.parentElement === headMenuWrap ? ` · hall ${headMenuWrap.dataset.side ?? ''}` : '';
      const labelled = stage.classList.contains('head-labels') ? ' · labels' : '';
      const paused = pausedAt ? ` · paused the video ${Math.round((Date.now() - pausedAt) / 1000)} s ago` : '';
      const filled = stage.classList.contains('fill') ? ' · fills the place' : '';
      return `${kind} · ${where}${home}${filled}${hall}${labelled}${paused}${overYoutube() ? ' · YouTube' : ''}`;
    },
  };
  const loadWindowLab = () => void loadChunk(() => import('./lab-tools.ts')).then((m) => m?.registerWindowLab(windowLab));
  // The lab already on: ready at once (the harnesses run these right after a game opens). Switched on later: the first
  // look at the lab loads the chunk, which registers the real commands in place of this empty entry.
  if (labIsOn()) loadWindowLab();
  else debugHooks.register('gameWindow', () => (loadWindowLab(), { commands: [] }));
  // DOCK2: my table in the video's place (or big mode) and my video beside it: where it plays, the same player node.
  debugHooks.register('dock-game', () => ({
    commands: [
      {
        id: 'dock.game',
        tab: 'games',
        available: () => (current ? true : { en: 'no table open', tr: 'açık masa yok' }),
        run: () => JSON.stringify({ frame: frameOwner.current(), table: current?.kind ?? null, mode, big: cinemaOn(), ...dockState() }),
      },
    ],
  }));
  // GW-BIG: my table on a computer or tablet is in the video's place (or big mode), never a free frame, never beside a
  // Short, and its head has no 🪟 any more. `ok` is what the harnesses check.
  debugHooks.register('games.bigOnly', () => ({
    commands: [
      {
        id: 'games.bigOnly',
        tab: 'games',
        available: () => (!current ? { en: 'no table open', tr: 'açık masa yok' } : narrow.matches ? { en: 'on a computer or tablet (a phone keeps its layout)', tr: 'bilgisayar ya da tablette (telefon kendi düzenini korur)' } : true),
        run: () => {
          const inPlace = mode === 'stage' && stage.parentElement === wrap;
          const frameButton = !!head.querySelector('.game-mode');
          const ok = stage.hidden || (inPlace && !shortsView() && !frameButton);
          return JSON.stringify({ ok, shown: !stage.hidden, place: mode, inPlace, big: cinemaOn(), shorts: shortsView(), frameButton, leftShorts, frame: frameOwner.current() });
        },
      },
    ],
  }));
  // GD1: how many people the room counts at my table (0 while I sit there = the room would close it as empty).
  debugHooks.register('game.at', () => ({
    status: () =>
      current
        ? [[{ en: 'At my table (room)', tr: 'Masamda (oda)' }, { en: String(peopleAt(current.id).length), tr: String(peopleAt(current.id).length) }]]
        : [],
  }));

  return {
    /**
     * The room's tables: on entry (`announce` false: no chat line, no invite for tables already open) and on every
     * change, with what happened (`opened` / `closed` and by whom).
     */
    setTables(next: RoomGame[], change: { opened?: string; closed?: string; by?: Member } = {}, announce = true): void {
      tables = next;
      if (wanted && Date.now() - wantedAt > WANTED_MS) wanted = null;
      // Entering the room (a reload, a dropped connection): back to the table this tab was at, as it was.
      const at = !announce && !current && !solo ? rememberedAt() : null;
      const back = at && tables.find((x) => x.id === at.id);
      const sideKind = at?.id.startsWith('solo:') ? at.id.slice(5) : '';
      const side = isSoloKind(sideKind) ? sideKind : undefined;
      if (at && !back && !side) rememberAt(null);
      if (back) void open(back, true).then(() => at!.min && current?.id === back.id && minimize());
      else if (side) void openSolo(side).then(() => at!.min && solo === side && minimize());
      // Card R1: my table opened while the room connection was down (its "opened" never reached me): open it now.
      if (wanted && !change.opened && !current) {
        const mine = tables.find((x) => x.kind === wanted && x.by.id === meId());
        if (mine) {
          wanted = null;
          void open(mine);
        }
      }
      // My table closed: back to the video.
      if (current && !tables.some((x) => x.id === current!.id)) {
        const who = change.by?.name;
        leave(false, `table closed${who ? ` by ${who}` : ''}`);
        opts.hint(who ? t('hub.closedBy', { name: who }) : t('hub.closed'));
      }
      const opened = change.opened ? tables.find((x) => x.id === change.opened) : undefined;
      if (opened && announce) {
        // GL4: no activity line here: the chat's GN1 game line already says who opened which table.
        if (opened.by.id === meId() && wanted === opened.kind) {
          wanted = null;
          void open(opened);
        } else if (opened.by.id !== meId() && !current) {
          invite(opened);
          playSound('gameInvite');
        }
      }
      if (change.closed && announce && change.by) {
        const who = change.by.name;
        opts.activity(() => t('hub.closedBy', { name: who }));
      }
      // An invite for a table that is gone.
      const card = document.getElementById('game-invite');
      if (card && !tables.some((x) => x.id === card.dataset.table)) card.remove();
      labels();
    },
    /** The room connection is back (after its welcome): a table asked for while it was down goes out now. */
    rejoined(): void {
      // GD1: the new room connection doesn't know which table this tab has open (that mark lives on the old
      // connection): say it again, or the room counts the table as empty and closes it after TABLE_EMPTY_MS, throwing
      // everyone at it out (both players' rooms reconnect after a deploy or a phone wake).
      if (current && tables.some((x) => x.id === current!.id)) send({ t: 'at', table: current.id });
      if (!wanted || Date.now() - wantedAt > WANTED_MS) return void (wanted = null);
      if (wantedUnsent || !tables.some((x) => x.kind === wanted && x.by.id === meId())) wantedUnsent = send({ t: 'table', open: wanted }) === false;
    },
    /** People moved between tables. */
    membersChanged(): void {
      if (!menu.hidden) drawHub();
    },
    /** The server refused to open a table. */
    refused(code: 'tables_full' | 'table_own' | 'game_busy'): void {
      wanted = null;
      opts.hint(t(code === 'game_busy' ? 'game.busy' : `error.${code}`));
    },
    isOpen: () => !stage.hidden,
    /** GN1: Join from the chat's game line (like the invite card's); false when the table is gone. */
    join(id: string): boolean {
      const table = tables.find((x) => x.id === id);
      if (!table) return false;
      if (current?.id !== id) void open(table);
      return true;
    },
    /** The Test Lab's game commands: loaded only while the lab is on in this tab (`?debug=1`, `debug-lab.ts`). */
    lab: labIsOn()
      ? void import('./lab-tools.ts').then((m) => {
          labRoom = m.labRoom;
          m.registerGamesLab(openTable, openSolo, send, () => current, pickTable);
        })
      : undefined,
    /** Opens a solo game (the room's ⋯ menu or a test). */
    openSolo: (kind: SoloKind) => void openSolo(kind),
  };
}
