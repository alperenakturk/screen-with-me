/**
 * Where everything in a room stands. The only place that decides it: no screen does its own arithmetic, so the rule
 * "nothing of ours touches the video" (YouTube's rule, mobile-app.md §10) is kept and tested here for every window.
 * Numbers come from the approved pictures (docs/internal/design/mobile-app/screens.html). The window's size decides, never
 * the name of the device: split screen, a foldable and a tablet are just windows.
 */
import { bigIn, gridOf, gridUpTo, TILE_GAP } from './cam-grid.ts';

export type View = 'room' | 'short' | 'short-chat';

export interface LayoutInput {
  width: number;
  height: number;
  /** What the phone itself needs at the edges (status bar, home bar, camera hole). */
  insets: { top: number; right: number; bottom: number; left: number };
  /** Height the open keyboard covers from the bottom of the window; 0 = closed. */
  keyboard: number;
  /** The phone's text size; 1 = normal. */
  textScale: number;
  /** People in the room, you included. */
  people: number;
  view: View;
  /** Microphone and camera: how many of the two buttons this version has. */
  voice: 0 | 1 | 2;
  /** So many people stand in pictures while cameras are on, at most four (`room/stage.ts`). Left out: no camera is on. */
  cams?: number;
  /** One of them is large (card APP41). */
  camBig?: boolean;
  /** Something to say above the chat: one line with a button, or a card that takes the faces' place. */
  notice: 'none' | 'line' | 'card';
  /** Nobody else is here: the invitation stands where buttons and chat would be. */
  alone: boolean;
  /** A sheet is open (queue, find, invite …); the open keyboard belongs to it. */
  sheet: boolean;
  /** A phone's chat shows all messages instead of the last words: it gets the place of the buttons. Lying down it opens beside the video, which gives way. */
  reading?: boolean;
  /** The film of a lying phone may have the whole window (card APP50), or has it. Left out: nothing is on that could. */
  full?: 'may' | 'on' | undefined;
}

export interface Rect { x: number; y: number; w: number; h: number }

export interface RoomLayout {
  kind: 'phone' | 'phone-side' | 'tablet-wide' | 'tablet-tall';
  /** `cams`: large pictures instead of faces. Where faces stand beside a video, the pictures take their place if they fit (`gridOf`). */
  faces: 'big' | 'small' | 'strip' | 'column' | 'cams' | 'none';
  /** Diameter of the biggest face. */
  faceSize: number;
  /** So many cinema seats stand beside each other, the free ones too; 0 = the faces stand without them. */
  seats: number;
  /** Height (and least width) of a button. */
  button: number;
  video: Rect;
  /** Leave and the room's name; where there is no dock also queue and invite. */
  top: Rect | null;
  faceArea: Rect | null;
  /** Microphone and camera of a tablet, or of somebody who types; beside a Short also next and add. */
  tools: Rect | null;
  /** A phone's row of equal buttons under the faces: add, queue, invite, later microphone and camera. A new button joins here, never the top line. */
  dock: Rect | null;
  /** Under a full-width Short: faces, "Next", microphone in one row. */
  strip: Rect | null;
  /** The raised sheet behind chat and message field. */
  panel: Rect | null;
  /** What closes the chat: the bar at its top under a Short, a button beside the faces where all messages are open. */
  grip: Rect | null;
  chat: Rect | null;
  composer: Rect | null;
  /** Beside the video of a lying phone: the button that opens the chat. */
  opener: Rect | null;
  /** The last words of the chat, for a moment, over that button; without faces also where a short sentence of the app appears. */
  said: Rect | null;
  /** At the top beside that video: the button that gives the film the whole window, and the way back. */
  grow: Rect | null;
  /** Under the chat of a lying phone, where the message field would be: nobody writes there (YouTube's least height), but everybody reacts. */
  reacts: Rect | null;
  notice: Rect | null;
  alone: Rect | null;
  /** Where queue, find and the others open: under the video, on a tablet over the chat. Whatever it covers is `null` while one is open. */
  sheet: Rect | null;
  /** Somebody types and the field does not fit under the video: it opens on a page of its own, over nothing; this is the room without a keyboard. */
  apart: boolean;
}

/** YouTube's smallest allowed player, each way. */
export const VIDEO_MIN = 200;
const TABLET_WIDTH = 600;
const LYING_HEIGHT = 480;
/** Below this, between the phone's own edges, large buttons, the smallest player and the message field no longer fit under each other. */
const USABLE_HEIGHT = 392;
/** One line at normal text size. The chat is left out rather than shown as a line nobody can read. */
export const LINE = 24;
/** Three people have room for big faces; from four on, the chat matters more. */
export const BIG_FACES_MAX = 3;
/** A cinema seat around a face, in face widths: how wide it is, how high with a name on its cushion, how high without. */
export const SEAT = { w: 1.5, h: 1.58, low: 1.3 } as const;
/** Smaller, and nobody knows a face in its seat any more. */
const SEAT_FACE_MIN = 38;
/** Under a phone's video one row of pictures is so high, two are so high; what they do not need is the chat's. */
const CAMS = { one: 188, two: 288, big: 312 } as const;
/** The button that closes all messages, with its words. */
const CLOSE = 148;
/** Between two buttons of the dock. */
export const DOCK_GAP = 8;
/** Under the video of a lying tablet, big faces need this much. */
const BIG_FACES_REST = 200;
/** What the video of a lying tablet leaves free goes to the chat, up to here. */
const PANEL_MAX = 480;
/** So much of a sheet should stay to be seen while somebody types into it; the video gives way down to its minimum. */
const SHEET_GOOD = 200;
/** The smallest player of a film: as wide as its least height makes it. */
const FILM_MIN = Math.ceil((VIDEO_MIN * 16) / 9);
/** Beside the video of a lying phone: a face, a round button, short words under each other. */
const SIDE = { least: 84, most: 116, gap: 12 } as const;
/** The narrowest chat beside a video, and the narrowest place for a sheet. */
const SIDE_CHAT = 196;
const SIDE_SHEET = 256;
/** One row of reactions with its dots, and the line that says where one can write. */
const REACTS = { row: 82, hint: 24 } as const;

const rect = (x: number, y: number, w: number, h: number): Rect => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const bottom = (r: Rect) => r.y + r.h;
const right = (r: Rect) => r.x + r.w;

/** The film's light can come down on the faces: they stand under it and nothing is said in between. */
export const underFilm = ({ video, faceArea, notice }: Pick<RoomLayout, 'video' | 'faceArea' | 'notice'>): boolean =>
  faceArea !== null && faceArea.y >= bottom(video) && faceArea.x < right(video) && !(notice && notice.y >= bottom(video) && notice.y < faceArea.y);
const chatOrNot = (f: Frame, x: number, y: number, w: number, h: number) => (h >= f.line ? rect(x, y, w, h) : null);

interface Frame {
  /** Width between the phone's own edges; everything is placed in it and moved right by `left` at the end. */
  width: number;
  top: number;
  /** The lowest line anything may reach. */
  floor: number;
  /** Where a sheet ends: the window's edge, or the keyboard. */
  end: number;
  typing: boolean;
  /** What is typed goes into a sheet. */
  sheet: boolean;
  bigText: boolean;
  scale: number;
  /** Typing in a low window: without faces and buttons. */
  bare: boolean;
  line: number;
  button: number;
  field: number;
  people: number;
  voice: number;
  cams: number;
  camBig: boolean;
  notice: LayoutInput['notice'];
  alone: boolean;
  reading: boolean;
  full: LayoutInput['full'];
}

type Placed = Omit<RoomLayout, 'kind' | 'button' | 'apart' | 'seats'> & { seats?: number };
const EMPTY = { top: null, faceArea: null, tools: null, dock: null, strip: null, panel: null, grip: null, chat: null, composer: null, opener: null, said: null, grow: null, reacts: null, notice: null, alone: null, sheet: null } as const;

/** One line of words and a button beside it; in a narrow place the button stands under the words. */
export const besideWords = (w: number, scale: number): boolean => w >= 300 * Math.max(1, scale);
/** The same with two buttons beside the words. */
export const besideTwo = (w: number, scale: number): boolean => w >= 360 * Math.max(1, scale);
/** Such a line is so high. */
export const barHeight = (w: number, scale: number, button: number): number => Math.round(besideWords(w, scale) ? button : button + 28 * Math.max(1, scale));
/** A card: a title, two or three lines (about 640 points of words), a row of buttons. */
const cardHeight = (f: Frame, w: number) => 45 + f.button + f.scale * (26 + LINE * Math.ceil((640 * f.scale) / (w - 40)));
const noticeHeight = (f: Frame, w: number) => (f.notice === 'card' ? cardHeight(f, w) : barHeight(w, f.scale, f.button));
/** While somebody types: the sheet's title and tabs over the field. Android takes no letters for a field that lies outside. */
const SHEET_HEAD = 130;
const sheetNeeds = (f: Frame) => f.field + (f.typing ? SHEET_HEAD * f.scale : 24);
const sheetOrNot = (f: Frame, sheet: Rect) => (sheet.h >= sheetNeeds(f) ? sheet : null);

const touch = (a: Rect, b: Rect) => a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a);
/** Nothing on anything else, nothing without a size, nothing above the window's usable part (the field is placed from below). */
function fits(l: RoomLayout, top: number): boolean {
  const all = [l.top, l.video, l.faceArea, l.tools, l.dock, l.strip, l.grip, l.notice, l.alone, l.chat, l.composer, l.opener, l.said, l.grow, l.reacts].filter((r) => r !== null);
  return all.every((a, i) => a.w > 0 && a.h > 0 && a.y >= top && all.slice(i + 1).every((b) => !touch(a, b))) && !(l.panel && touch(l.panel, l.video));
}

export function roomLayout(input: LayoutInput): RoomLayout {
  const full = place(input, false);
  if (input.keyboard <= 0) return full;
  const field = (l: RoomLayout) => (input.sheet ? l.sheet : l.composer);
  // A phone has no message field beside a Short.
  if (input.view === 'short' && !input.sheet && !full.composer) return full;
  if (field(full)) for (const l of [full, place(input, true)]) if (field(l) && fits(l, input.insets.top)) return l;
  return { ...place({ ...input, keyboard: 0 }, false), apart: true };
}

/**
 * Where a short sentence appears for a moment, in the column of the message field or sheet it belongs to: from the video's
 * lower edge to the lowest line it may use. It stands above the field; without room for that it lies on the field.
 */
export function toastPlace(video: Rect | null, over: Rect, top: number, end: number): Rect {
  const from = video && over.x < right(video) && video.x < right(over) ? bottom(video) + 6 : top;
  return rect(over.x, from, over.w, end - from);
}

function place(input: LayoutInput, bare: boolean): RoomLayout {
  const { height, insets, keyboard, view } = input;
  const width = input.width - insets.left - insets.right;
  const typing = keyboard > 0;
  const bigText = input.textScale >= 1.3;
  const tablet = width >= TABLET_WIDTH;
  const button = bigText ? 56 : 48;
  const frame = (margin: number): Frame => ({
    width, typing, bigText, bare, button, line: LINE * Math.max(1, input.textScale), top: insets.top, field: bigText ? 62 : 52, people: input.people,
    floor: height - (typing ? keyboard + 8 : insets.bottom + margin), end: height - (typing ? keyboard : 0), sheet: input.sheet,
    scale: Math.max(1, input.textScale), voice: input.voice, cams: input.cams ?? 0, camBig: input.camBig === true,
    // While typing every point goes to the chat.
    notice: typing ? 'none' : input.notice, alone: input.alone && !typing, reading: input.reading === true && !typing && !input.alone, full: input.full,
  });

  let kind: RoomLayout['kind'];
  let placed: Placed;
  if (height < LYING_HEIGHT || height - insets.top - insets.bottom < USABLE_HEIGHT) {
    kind = 'phone-side';
    placed = lying({ ...frame(0), floor: height - insets.bottom }, view, typing, input.reading === true || input.sheet);
  } else if (!tablet) {
    kind = 'phone';
    placed = view === 'room' ? phoneRoom(frame(4)) : view === 'short' ? phoneShort({ ...frame(0), floor: height - insets.bottom }) : phoneShortChat(frame(4));
  } else {
    kind = width > height ? 'tablet-wide' : 'tablet-tall';
    placed = view !== 'room' ? tabletShort(frame(20)) : kind === 'tablet-wide' ? tabletWide(frame(20)) : tabletTall(frame(20));
  }

  if (bare) placed = { ...placed, faces: 'none', faceArea: null, tools: null };
  if (input.sheet && placed.sheet) {
    const under = (r: Rect | null) => (r && touch(r, placed.sheet!) ? null : r);
    placed = {
      ...placed, faces: under(placed.faceArea) ? placed.faces : 'none', faceArea: under(placed.faceArea), tools: under(placed.tools), dock: under(placed.dock), strip: under(placed.strip), grip: under(placed.grip),
      notice: under(placed.notice), alone: under(placed.alone), chat: under(placed.chat), composer: under(placed.composer),
      opener: under(placed.opener), said: under(placed.said), grow: under(placed.grow), reacts: under(placed.reacts),
    };
  }
  const move = (r: Rect | null) => (r ? { ...r, x: r.x + insets.left } : null);
  return {
    kind, button, faces: placed.faces, faceSize: placed.faceSize, seats: placed.faceArea ? placed.seats ?? 0 : 0, video: move(placed.video)!, top: move(placed.top), faceArea: move(placed.faceArea),
    tools: move(placed.tools), dock: move(placed.dock), strip: move(placed.strip), panel: move(placed.panel), grip: move(placed.grip), chat: move(placed.chat), composer: move(placed.composer), opener: move(placed.opener), said: move(placed.said), grow: move(placed.grow), reacts: move(placed.reacts),
    notice: move(placed.notice), alone: move(placed.alone), sheet: move(placed.sheet),
    apart: false,
  };
}

/**
 * A phone lying down (mobile-app/phone-10-sideways.png). Watching: the video as large as it can be, beside it the faces (or
 * what there is to say) and the way to the chat. With the chat or a sheet open the video gives way, and the buttons stand
 * under it. Nobody writes here: with a keyboard the video would be lower than YouTube allows. Without room for a column, the video alone.
 */
/** How wide the chat, a sheet or a question is beside the video of a lying phone, with its 4 dp to the window's edge. */
const besideWidth = (width: number, video = FILM_MIN): number => Math.min(between(width * 0.4, 260, 340), width - SIDE.gap - video);
/** A question's card beside the video of a lying phone, exactly over the chat's place; `null`: there is none, so it takes the lower edge. All sizes without the phone's own edges. */
export function questionWidth(width: number, height: number, scale = 1): number | null {
  if (height >= LYING_HEIGHT || height >= width) return null;
  const card = besideWidth(width) - 4;
  return card >= SIDE_CHAT - 4 && height >= VIDEO_MIN + 10 + (scale >= 1.3 ? 56 : 48) ? card : null;
}

function lying(f: Frame, view: View, typing: boolean, open: boolean): Placed {
  const film = view === 'room';
  const high = f.floor - f.top;
  const ratio = film ? 16 / 9 : 9 / 16;
  const base = { ...EMPTY, faces: 'none' as const, faceSize: 44 };
  const middle = (left: number, w: number) => {
    const h = between(w / ratio, VIDEO_MIN, Math.max(VIDEO_MIN, high));
    return rect(left, f.top + (high - h) / 2, w, h);
  };
  const width = between(high * ratio, VIDEO_MIN, f.width);
  const only: Placed = { ...base, video: middle((f.width - width) / 2, width) };
  if (typing || high < 240) return only;
  const beside = besideWidth(f.width, film ? FILM_MIN : VIDEO_MIN + 2 * (f.button + 16));
  const panel = beside >= SIDE_CHAT ? rect(f.width - beside, f.top + 4, beside - 4, high - 8) : null;
  if (film) {
    const chat = panel && sideChat(f, panel);
    return (open && chat) || (f.full === 'on' && sideWhole(f, chat !== null)) || sideWatch(f, chat !== null) || only;
  }
  if (!panel) return only;

  // A Short leaves so much free that the chat is always there: faces and the way out left of it, back and on right of it.
  const left = panel.x - SIDE.gap;
  const w = between(high * ratio, VIDEO_MIN, left - 2 * (f.button + 16));
  const video = middle((left - w) / 2, w);
  const column = video.x - 8;
  const stack = 3 * f.button + 2 * 6;
  const dock = rect((column - f.button) / 2, f.floor - 8 - stack, f.button, stack);
  const faceArea = rect(0, f.top + 8, column, dock.y - 12 - f.top - 8);
  const seen = faceArea.h >= 50;
  return {
    ...base, video, dock, faces: seen ? 'column' : 'none', faceSize: 48, faceArea: seen ? faceArea : null,
    tools: rect(right(video) + 8, f.top + 8, left - right(video) - 8, high - 16),
    ...sidePanel(f, panel, panel.y + 14),
  };
}

/**
 * The film alone (card APP50): from edge to edge, so that one wider than 16:9 is larger too, and as high as the window. Beside
 * it stays a strip for the way back, the microphone in use and the chat; what has to be said stands there where it fits.
 */
function sideWhole(f: Frame, chat: boolean): Placed | null {
  const high = f.floor - f.top;
  const side = Math.floor(between(f.width - (high * 16) / 9 - SIDE.gap, f.button + 8, SIDE.most));
  const x = f.width - side;
  const video = rect(0, f.top, x - SIDE.gap, high);
  const words = side >= SIDE.least * Math.min(1.3, f.scale);
  if (video.w < FILM_MIN || (f.notice !== 'none' && !words)) return null;
  const button = (y: number) => rect(x + (side - f.button) / 2, y, f.button, f.button);
  const grow = button(f.top + 8);
  const opener = chat ? button(f.floor - 8 - f.button) : null;
  const tools = f.voice === 2 ? button((opener?.y ?? f.floor + 2) - 10 - f.button) : null;
  const until = (tools ?? opener)?.y ?? f.floor + 2;
  const free = words ? rect(x, bottom(grow) + 10, side - 8, until - bottom(grow) - 20) : null;
  return { ...EMPTY, faces: 'none', faceSize: 48, video, grow, opener, tools, ...(f.notice === 'none' ? { said: opener && free } : { notice: free }) };
}

function sideWatch(f: Frame, chat: boolean): Placed | null {
  const high = f.floor - f.top;
  const least = SIDE.least * Math.min(1.3, f.scale);
  const w = Math.min((high * 16) / 9, f.width - least - SIDE.gap);
  if (w < FILM_MIN) return null;
  const h = (w * 9) / 16;
  const side = Math.floor(between(f.width - w - SIDE.gap, least, SIDE.most));
  const video = rect((f.width - w - SIDE.gap - side) / 2, f.top + (high - h) / 2, w, h);
  const x = right(video) + SIDE.gap;
  const grow = f.full ? rect(x + (side - f.button) / 2, f.top + 8, f.button, f.button) : null;
  const from = grow ? bottom(grow) + 10 : f.top + 8;
  // In voice the microphone is in reach here too: a held one is of no use behind the chat.
  const both = chat && f.voice === 2 && side >= 2 * f.button + 8;
  const low = f.floor - 8 - f.button;
  const opener = chat ? rect(x + (side - f.button) / 2 + (both ? f.button / 2 + 4 : 0), low, f.button, f.button) : null;
  const tools = f.voice === 2 ? rect(x + (side - f.button) / 2 - (both ? f.button / 2 + 4 : 0), chat && !both ? low - 10 - f.button : low, f.button, f.button) : null;
  const until = Math.min(opener?.y ?? Infinity, tools?.y ?? Infinity, f.floor + 2) - 10;
  const column = (y: number, end: number) => rect(x, y, side, end - y);
  const base = { ...EMPTY, faceSize: 48, video, opener, tools, grow };
  if (f.notice !== 'none') {
    // Friends who are seen stay while the film is paused: two pictures above three lines of words, a button and its own words.
    const asks = 150 * Math.min(1.3, f.scale);
    if (f.cams > 0 && f.notice === 'line' && until - from >= asks + 10 + 2 * 62) return { ...base, faces: 'column', faceArea: column(from, until - asks - 10), notice: column(until - asks, until) };
    return { ...base, faces: 'none', notice: column(from, until) };
  }
  // Three lines of small words and who says them.
  const words = 74 * Math.min(1.3, f.scale);
  const said = opener && until - from >= words + 8 + (grow ? 100 : 2 * 62) ? column(until - words, until) : null;
  return { ...base, faces: 'column', said, faceArea: column(from, said ? said.y - 8 : until) };
}

function sideChat(f: Frame, panel: Rect): Placed | null {
  const high = f.floor - f.top;
  const left = panel.x - SIDE.gap;
  const w = between(((high - f.button - 10) * 16) / 9, FILM_MIN, left);
  const h = Math.max(VIDEO_MIN, (w * 9) / 16);
  const rest = high - h - 10;
  if (rest < f.button) return null;
  // Drawings over words where they fit, drawings alone where they do not.
  const worded = rest >= dockHeight(f);
  const row = worded ? dockHeight(f) : f.button;
  const video = rect((left - w) / 2, f.top + (rest - row) / 2, w, h);
  const y = bottom(video) + 10;
  const buttons = Math.min(video.w, worded ? Math.round(4 * 64 * Math.min(1.3, f.scale)) + 3 * DOCK_GAP : 4 * f.button + 3 * 6);
  const free = video.w - buttons - 10;
  const seen = free >= 90;
  const grip = Math.min(panel.w - 16, Math.round(CLOSE * Math.min(1.4, f.scale)));
  const close = rect(right(panel) - 8 - grip, panel.y + 6, grip, f.button);
  return {
    ...EMPTY, faces: seen ? 'small' : 'none', faceSize: 44, video,
    faceArea: seen ? rect(video.x, y + (row - f.button) / 2, free, f.button) : null,
    dock: rect(right(video) - buttons, y, buttons, row), grip: close,
    ...sidePanel(f, panel, bottom(close) + 4),
  };
}

/** Notice, invitation or chat, and the reactions, in the panel beside a lying phone's video. */
function sidePanel(f: Frame, panel: Rect, from: number): Pick<Placed, 'panel' | 'chat' | 'reacts' | 'notice' | 'alone' | 'sheet'> {
  const pad = panel.w < SIDE_SHEET ? 12 : 18;
  const row = REACTS.row + Math.round(REACTS.hint * Math.min(1.4, f.scale));
  const place = (until: number) => talk(f, panel.x + pad, from, panel.w - 2 * pad, until);
  const reacts = f.alone ? null : rect(panel.x + 10, bottom(panel) - 8 - row, panel.w - 20, row);
  const words = place(reacts ? reacts.y - 6 : bottom(panel) - 14);
  // The words before the reactions, where only one of them fits.
  const both = !reacts || (words.chat !== null && words.chat.h >= 2 * f.line);
  return { panel, reacts: both ? reacts : null, sheet: panel.w >= SIDE_SHEET ? panel : null, ...(both ? words : place(bottom(panel) - 14)) };
}

/** A drawing over a word. In a low window the drawing alone, as high as any button (`dock.h === button`). */
const dockHeight = (f: Frame) => Math.round(44 + 20 * Math.min(1.5, f.scale));

function phoneRoom(f: Frame): Placed {
  const top = f.typing ? null : rect(0, f.top, f.width, f.button);
  const y = top ? bottom(top) : f.top;
  const composer = rect(16, f.floor - f.field, f.width - 32, f.field);
  const row = Math.max(52, f.button);
  const chatGap = f.typing ? 10 : 18;
  // The video gives way (down to YouTube's minimum) before the chat loses its last lines, or somebody alone the invitation. A notice never changes its size.
  const lean = f.typing || f.reading;
  const under = lean ? 0 : dockHeight(f) + 10;
  const last = f.sheet && f.typing ? f.end - 12 - Math.max(SHEET_GOOD, sheetNeeds(f)) : composer.y - 13 - row - under - 16 - (f.alone ? 130 : 60) - chatGap;
  const h = between((f.width * 9) / 16, VIDEO_MIN, Math.max(VIDEO_MIN, last - y));
  const w = Math.min(f.width, Math.max(VIDEO_MIN, (h * 16) / 9));
  // A phone narrower than 356 points: at full width the picture would be flatter than YouTube allows.
  const video = rect((f.width - w) / 2, y, w, h);
  const below = bottom(video);
  const base = { ...EMPTY, video, top, composer, sheet: sheetOrNot(f, rect(0, below + 12, f.width, f.end - below - 12)) };
  const until = composer.y - chatGap;
  const chatFor = (from: number) => chatOrNot(f, 24, from, f.width - 48, until - from);
  const aloneFor = (from: number) => (f.alone && until - from >= f.button ? rect(22, from, f.width - 44, until - from) : null);
  const wide = f.width - 32;

  if (f.notice === 'card') {
    const notice = rect(16, below + 16, wide, Math.min(cardHeight(f, wide), until - below - 16));
    return { ...base, faces: 'none', faceSize: 46, notice, chat: chatFor(bottom(notice) + 16) };
  }
  const dockAt = (from: number) => rect(16, from, wide, dockHeight(f));
  const line = f.notice === 'line' ? barHeight(wide, f.scale, f.button) : 0;
  const notice = line ? rect(16, below + 12, wide, line) : null;
  if (!lean && f.cams > 0) {
    const from = notice ? bottom(notice) + 10 : below + 12;
    const rest = 10 + dockHeight(f) + 16 + (f.alone ? 118 : 2 * f.line);
    const free = Math.floor(until - from - rest);
    const spots = f.camBig ? bigIn(f.cams, { x: 16, w: wide, h: Math.min(free, CAMS.big) }) : null;
    const grid = gridOf(f.cams, wide, Math.min(free, f.cams > 3 ? CAMS.two : CAMS.one));
    const high = spots ? Math.max(...spots.map((s) => s.y + s.h)) + Math.min(...spots.map((s) => s.y)) : grid ? grid.rows * (grid.h + TILE_GAP) - TILE_GAP : 0;
    if (high > 0) {
      const faceArea = rect(16, from, wide, high);
      const dock = dockAt(bottom(faceArea) + 10);
      const alone = aloneFor(bottom(dock) + 12);
      return { ...base, faces: 'cams', faceSize: 46, notice, faceArea, dock, alone, chat: alone ? null : chatFor(bottom(dock) + 16) };
    }
  }
  if (!lean && !f.bigText && f.people <= BIG_FACES_MAX && f.width >= 320) {
    // Three seats beside each other, whoever is in them.
    const seat = Math.floor(wide / BIG_FACES_MAX / SEAT.w);
    const faceArea = line ? rect(16, below + 24 + line, wide, 110) : rect(16, below, wide, 162);
    const dock = dockAt(bottom(faceArea) + 12);
    const big = { ...base, faces: 'big' as const, seats: BIG_FACES_MAX, faceSize: Math.min(seat, line ? 66 : 76), notice, faceArea, dock };
    const alone = aloneFor(bottom(dock) + 12);
    if (alone && alone.h >= 118) return { ...big, alone };
    const chat = f.alone ? null : chatFor(bottom(dock) + 16);
    if (chat && chat.h >= 96) return { ...big, chat };
  }
  const at = below + 13 + (line ? line + 8 : 0);
  if (lean) {
    // Only the microphone stays: the rest is one tap away, under the keyboard or behind the button that closes all messages.
    const beside = (free: number, w: number) => rect(16 + free - w, at + (row - f.button) / 2, w, f.button);
    const mic = f.voice ? f.button + 8 : 0;
    const words = Math.round(CLOSE * Math.min(1.6, f.scale));
    const grip = f.reading ? beside(wide, wide - mic - words - 8 >= 2.5 * row ? words : f.button) : null;
    const free = wide - (grip ? grip.w + 8 : 0);
    const tools = f.voice ? beside(free, f.button) : null;
    const faceArea = rect(16, at, free - mic, row);
    return { ...base, faces: 'small', faceSize: f.bigText ? 52 : 46, notice, faceArea, tools, grip, chat: chatFor(f.bare ? below + 10 : bottom(faceArea) + 16) };
  }
  const size = { faceSize: f.bigText ? 52 : 46 };
  const lowest = composer.y - 8;
  // Smaller seats without names, as many as stand beside each other. For one person more than that they move together; from
  // there on the faces stand without seats.
  const beside = f.bigText ? 0 : Math.floor(wide / (size.faceSize * SEAT.w));
  const closer = Math.floor(wide / (f.people * SEAT.w));
  const seats = beside > 0 && f.people === beside + 1 && closer >= SEAT_FACE_MIN ? f.people : beside;
  if (f.people <= seats) {
    const seated = { faceSize: seats > beside ? closer : size.faceSize };
    const high = Math.round(seated.faceSize * SEAT.low) + 4;
    const faceArea = line ? rect(16, at, wide, high) : rect(16, below, wide, 13 + high);
    const dock = dockAt(bottom(faceArea) + 10);
    const from = bottom(dock) + 16;
    const alone = aloneFor(from);
    const chat = f.alone ? null : chatFor(from);
    if (alone || (chat && chat.h >= 96)) return { ...base, ...seated, faces: 'small', seats, notice, faceArea, dock, alone, chat };
  }
  const dock = dockAt(at + row + 10);
  const from = bottom(dock) + 16;
  // Four lines of the chat stay under it, or the invitation's button.
  if (until - from >= (f.alone ? f.button : 4 * f.line)) {
    const alone = aloneFor(from);
    return { ...base, ...size, faces: 'small', notice, faceArea: rect(16, at, wide, row), dock, alone, chat: alone ? null : chatFor(from) };
  }
  // A low window: what there is to say goes before the faces.
  if (line && at + row > lowest) return { ...base, ...size, faces: 'none', notice: rect(16, below + 10, wide, Math.min(line, composer.y - 18 - below)) };
  // Faces and buttons share one row, the buttons as drawings only.
  const count = Math.min(3 + Math.min(1, f.voice), Math.floor((wide - row - 8 + 6) / (f.button + 6)));
  const w2 = count * (f.button + 6) - 6;
  const alone = aloneFor(at + row + 16);
  return {
    ...base, ...size, faces: 'small', notice, faceArea: rect(16, at, wide - w2 - 8, row), dock: rect(f.width - 16 - w2, at + (row - f.button) / 2, w2, f.button),
    alone, chat: alone ? null : chatFor(at + row + 16),
  };
}

/** Notice, invitation or chat under each other, in the place a raised sheet has for them. */
function talk(f: Frame, x: number, y: number, w: number, until: number): Pick<Placed, 'notice' | 'alone' | 'chat'> {
  const h = f.notice === 'none' ? 0 : Math.min(noticeHeight(f, w), until - y);
  const notice = h >= f.button ? rect(x, y, w, h) : null;
  const from = notice ? bottom(notice) + 14 : y;
  if (f.alone && until - from >= f.button) return { notice, alone: rect(x, from, w, until - from), chat: null };
  return { notice, alone: null, chat: chatOrNot(f, x, from, w, until - from) };
}

function phoneShort(f: Frame): Placed {
  const stripHeight = f.bigText ? 56 : 52;
  const room = f.floor - f.top;
  // Full width wherever the strip still fits under it; only a short old phone gets a narrower Short.
  const full = (f.width * 16) / 9;
  const h = full <= room - stripHeight - 8 ? full : room - stripHeight - 12;
  const w = between((h * 9) / 16, VIDEO_MIN, f.width);
  const video = rect((f.width - w) / 2, f.top, w, h);
  const spare = f.floor - bottom(video) - stripHeight;
  // In the middle of what is left; where little is left, off the video rather than off the phone's own bar.
  const strip = rect(12, bottom(video) + Math.max(Math.min(12, spare), Math.floor(spare / 2)), f.width - 24, stripHeight);
  return { ...EMPTY, faces: 'strip', faceSize: 50, video, strip };
}

function phoneShortChat(f: Frame): Placed {
  const top = f.typing ? null : rect(0, f.top, f.width, f.button);
  const y = (top ? bottom(top) : f.top) + 2;
  const composer = rect(16, f.floor - f.field, f.width - 32, f.field);
  const chatGap = f.typing ? 10 : 18;
  const full = between(f.width - 2 * (f.button + 8), VIDEO_MIN, 212);
  const h = between((full * 16) / 9, VIDEO_MIN, Math.max(VIDEO_MIN, composer.y - y - 43 - 60 - chatGap));
  const w = between((h * 9) / 16, VIDEO_MIN, full);
  // Too narrow for a column on each side: the Short stands left, faces over buttons in one column beside it.
  const narrow = (f.width - w) / 2 - 4 < f.button;
  const video = rect(narrow ? 0 : (f.width - w) / 2, y, w, h);
  const side = video.x - 4;
  const panelTop = bottom(video) + 13;
  // The sheet reaches the window's edge under the message field.
  const panel = rect(0, panelTop, f.width, bottom(composer) - panelTop);
  const column = { x: right(video) + 4, w: f.width - right(video) - 4 };
  const half = Math.floor((h - 8) / 2);
  const grip = rect(0, panelTop, f.width, 28);
  return {
    ...EMPTY, faces: 'column', faceSize: 50, video, top, composer,
    faceArea: narrow ? rect(column.x, y + 8, column.w, half - 4) : rect(0, y + 8, side, h - 8),
    tools: narrow ? rect(column.x, y + 8 + half + 4, column.w, half - 4) : rect(column.x, y + 8, column.w, h - 8),
    panel, grip, sheet: sheetOrNot(f, rect(0, panelTop, f.width, f.end - panelTop)),
    ...talk(f, 24, bottom(grip) + 2, f.width - 48, composer.y - chatGap),
  };
}

/** Chat and message field inside a raised sheet. */
function chatPanel(panel: Rect, f: Frame, from = panel.y + 22): Pick<Placed, 'panel' | 'chat' | 'composer' | 'notice' | 'alone' | 'sheet'> {
  const composer = rect(panel.x + 16, bottom(panel) - (f.typing ? 10 : 16) - f.field, panel.w - 32, f.field);
  return { panel, composer, sheet: sheetOrNot(f, panel), ...talk(f, panel.x + 22, from, panel.w - 44, composer.y - 14) };
}

function tabletWide(f: Frame): Placed {
  const top = rect(20, f.top, f.width - 40, f.button);
  const y = bottom(top) + 10;
  const least = Math.round(between(f.width * 0.271, 260, 380));
  const most = f.width - 60 - least;
  const full = between((most * 9) / 16, VIDEO_MIN, Math.max(VIDEO_MIN, f.floor - y - f.button - 24));
  // A few points less video where that gives everybody a big face (1280 × 800, the most common tablet).
  const less = f.floor - y - BIG_FACES_REST;
  const h = less < full && less >= Math.max(VIDEO_MIN, 0.9 * full) ? less : full;
  const w = between((h * 16) / 9, VIDEO_MIN, most);
  const panelWidth = Math.round(Math.max(least, Math.min(PANEL_MAX, f.width - 60 - w)));
  const panel = rect(f.width - 20 - panelWidth, y, panelWidth, f.floor - y);
  const left = panel.x - 40;
  const video = rect(20 + (left - w) / 2, y, w, h);
  const below = bottom(video);
  const rest = f.floor - below;
  const base = { ...EMPTY, video, top, ...chatPanel(panel, f) };
  const stack = f.voice * f.button + (f.voice - 1) * 10;
  const beside = f.voice ? Math.min(152, Math.floor(left / 2) - 8) + 8 : 0;
  const seat = Math.min(140, Math.floor((rest - 14) / (SEAT.h + 0.12)), Math.floor((left - beside) / BIG_FACES_MAX / SEAT.w));
  if (rest >= BIG_FACES_REST && seat >= 60) {
    return {
      ...base, faces: 'big', faceSize: seat, seats: BIG_FACES_MAX,
      tools: f.voice ? rect(20, f.floor - stack, beside - 8, stack) : null,
      faceArea: rect(20 + beside, below + 8, left - beside, rest - 8),
    };
  }
  const toolsWidth = f.voice * (f.button + 8) - 8;
  const wide = f.voice ? left - toolsWidth - 10 : left;
  // Pictures are worth all the room under the film, faces only a line.
  const pictures = f.cams > 0 && gridUpTo(f.cams, wide, rest - 10) !== null;
  return {
    ...base, faces: pictures ? 'cams' : 'small', faceSize: 48,
    faceArea: pictures ? rect(20, below + 10, wide, rest - 10) : rect(20, f.floor - f.button, wide, f.button),
    tools: f.voice ? rect(20 + left - toolsWidth, f.floor - f.button, toolsWidth, f.button) : null,
  };
}

function tabletTall(f: Frame): Placed {
  const top = f.typing ? null : rect(20, f.top, f.width - 40, f.button);
  const y = top ? bottom(top) + 16 : f.top;
  const h = between((f.width * 9) / 16, VIDEO_MIN, Math.max(VIDEO_MIN, f.floor - y - (f.typing ? (f.sheet ? 20 + sheetNeeds(f) : 172) : 260)));
  const w = Math.min(f.width, Math.max(VIDEO_MIN, (h * 16) / 9));
  const video = rect((f.width - w) / 2, y, w, h);
  const from = bottom(video) + 20;
  const panelWidth = Math.round(f.width * 0.573);
  const panel = rect(f.width - 20 - panelWidth, from, panelWidth, f.floor - from);
  const tools = f.voice ? rect(20, f.floor - f.button, panel.x - 40, f.button) : null;
  const faceArea = rect(20, from, panel.x - 40, (tools ? tools.y - 8 : f.floor) - from);
  return { ...EMPTY, faces: faceArea.h >= 230 ? 'big' : 'column', faceSize: faceArea.h >= 230 ? 124 : 48, video, top, tools, faceArea, ...chatPanel(panel, f, panel.y + (f.typing ? 10 : 21)) };
}

function tabletShort(f: Frame): Placed {
  const top = rect(20, f.top, f.width - 40, f.button);
  const y = bottom(top) + 10;
  const room = f.floor - y;
  const panelWidth = Math.round(between(f.width * 0.271, 260, 380));
  const w = Math.max(VIDEO_MIN, (room * 9) / 16);
  const x = f.width - 20 - panelWidth - 36 - w;
  // A wide tablet: faces and buttons left of the Short, chat right of it.
  if (x - 80 >= 200 && room >= 360) {
    const buttons = 2 * f.button + 26;
    return {
      ...EMPTY, faces: 'column', faceSize: 92, top, video: rect(x, y, w, room),
      faceArea: rect(40, y + 20, Math.round(x) - 80, room - buttons - 40),
      tools: rect(40, f.floor - buttons, Math.round(x) - 80, buttons),
      ...chatPanel(rect(f.width - 20 - panelWidth, y, panelWidth, room), f),
    };
  }
  // Every other tablet window: the Short left, everything else in one column beside it.
  const width = between(w, VIDEO_MIN, f.width - 60 - 260);
  const video = rect(20, y, width, between((width * 16) / 9, VIDEO_MIN, room));
  const panel = rect(right(video) + 20, y, f.width - right(video) - 40, room);
  const faceArea = rect(panel.x + 16, y + 10, panel.w - 32, f.button);
  const small = { ...EMPTY, faces: 'small' as const, faceSize: 48, top, video, faceArea };
  // Under the Short there is room for large buttons and who brought the room here; else they stand small under the faces.
  const under = rect(video.x, bottom(video) + 16, video.w, f.button + 36);
  if (bottom(under) <= f.floor) return { ...small, tools: under, ...chatPanel(panel, f, bottom(faceArea) + 10) };
  const tools = rect(panel.x + 16, bottom(faceArea) + 8, panel.w - 32, f.button);
  return { ...small, tools, ...chatPanel(panel, f, bottom(tools) + 10) };
}
