/**
 * Where everything in a room stands. The only place that decides it: no screen does its own arithmetic, so the rule
 * "nothing of ours touches the video" (YouTube's rule, mobile-app.md §10) is kept and tested here for every window.
 * Numbers come from the approved pictures (docs/internal/design/mobile-app/screens.html). The window's size decides, never
 * the name of the device: split screen, a foldable and a tablet are just windows.
 */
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
}

export interface Rect { x: number; y: number; w: number; h: number }

export interface RoomLayout {
  kind: 'phone' | 'phone-side' | 'tablet-wide' | 'tablet-tall';
  faces: 'big' | 'small' | 'strip' | 'column' | 'none';
  /** Diameter of the biggest face. */
  faceSize: number;
  /** Height (and least width) of a button. */
  button: number;
  video: Rect;
  /** Leave, the room's name, queue, invite. */
  top: Rect | null;
  faceArea: Rect | null;
  /** Microphone, camera, add; with a Short also previous and next. */
  tools: Rect | null;
  /** Under a full-width Short: faces, "Next", microphone in one row. */
  strip: Rect | null;
  /** The raised sheet behind chat and message field. */
  panel: Rect | null;
  chat: Rect | null;
  composer: Rect | null;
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
const LINE = 24;
/** Three people have room for big faces; from four on, the chat matters more. */
const BIG_FACES_MAX = 3;

const rect = (x: number, y: number, w: number, h: number): Rect => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const bottom = (r: Rect) => r.y + r.h;
const right = (r: Rect) => r.x + r.w;
const chatOrNot = (f: Frame, x: number, y: number, w: number, h: number) => (h >= f.line ? rect(x, y, w, h) : null);

interface Frame {
  /** Width between the phone's own edges; everything is placed in it and moved right by `left` at the end. */
  width: number;
  top: number;
  /** The lowest line anything may reach. */
  floor: number;
  typing: boolean;
  bigText: boolean;
  /** Typing in a low window: without faces and buttons. */
  bare: boolean;
  line: number;
  button: number;
  field: number;
  people: number;
}

type Placed = Omit<RoomLayout, 'kind' | 'button' | 'apart'>;
const EMPTY = { top: null, faceArea: null, tools: null, strip: null, panel: null, chat: null, composer: null } as const;

const touch = (a: Rect, b: Rect) => a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a);
/** Nothing on anything else, nothing without a size, nothing above the window's usable part (the field is placed from below). */
function fits(l: RoomLayout, top: number): boolean {
  const all = [l.top, l.video, l.faceArea, l.tools, l.strip, l.chat, l.composer].filter((r) => r !== null);
  return all.every((a, i) => a.w > 0 && a.h > 0 && a.y >= top && all.slice(i + 1).every((b) => !touch(a, b))) && !(l.panel && touch(l.panel, l.video));
}

export function roomLayout(input: LayoutInput): RoomLayout {
  const full = place(input, false);
  // A phone has no message field beside a Short.
  if (input.keyboard <= 0 || (input.view === 'short' && !full.composer)) return full;
  if (full.composer) for (const l of [full, place(input, true)]) if (fits(l, input.insets.top)) return l;
  return { ...place({ ...input, keyboard: 0 }, false), apart: true };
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
    floor: height - (typing ? keyboard + 8 : insets.bottom + margin),
  });

  let kind: RoomLayout['kind'];
  let placed: Placed;
  if (height < LYING_HEIGHT || height - insets.top - insets.bottom < USABLE_HEIGHT) {
    kind = 'phone-side';
    placed = lying(width, height - insets.top - insets.bottom, insets.top, view);
  } else if (!tablet) {
    kind = 'phone';
    placed = view === 'room' ? phoneRoom(frame(4)) : view === 'short' ? phoneShort({ ...frame(0), floor: height - insets.bottom }) : phoneShortChat(frame(4));
  } else {
    kind = width > height ? 'tablet-wide' : 'tablet-tall';
    placed = view !== 'room' ? tabletShort(frame(20)) : kind === 'tablet-wide' ? tabletWide(frame(20)) : tabletTall(frame(20));
  }

  if (bare) placed = { ...placed, faces: 'none', faceArea: null, tools: null };
  const move = (r: Rect | null) => (r ? { ...r, x: r.x + insets.left } : null);
  return {
    kind, button, faces: placed.faces, faceSize: placed.faceSize, video: move(placed.video)!, top: move(placed.top), faceArea: move(placed.faceArea),
    tools: move(placed.tools), strip: move(placed.strip), panel: move(placed.panel), chat: move(placed.chat), composer: move(placed.composer),
    apart: false,
  };
}

/** Step 6 adds faces and chat beside it; until then a lying phone shows the video and nothing else. */
function lying(width: number, height: number, top: number, view: View): Placed {
  const ratio = view === 'room' ? 16 / 9 : 9 / 16;
  const w = between(height * ratio, VIDEO_MIN, width);
  const h = between(w / ratio, VIDEO_MIN, height);
  return { ...EMPTY, faces: 'none', faceSize: 44, video: rect((width - w) / 2, top + (height - h) / 2, w, h) };
}

function phoneRoom(f: Frame): Placed {
  const top = f.typing ? null : rect(0, f.top, f.width, f.button);
  const y = top ? bottom(top) : f.top;
  const composer = rect(16, f.floor - f.field, f.width - 32, f.field);
  const row = Math.max(52, f.button);
  const chatGap = f.typing ? 10 : 18;
  // The video gives way (down to YouTube's minimum) before the chat loses its last lines.
  const h = between((f.width * 9) / 16, VIDEO_MIN, Math.max(VIDEO_MIN, composer.y - y - 13 - row - 16 - 60 - chatGap));
  const w = Math.min(f.width, Math.max(VIDEO_MIN, (h * 16) / 9));
  // A phone narrower than 356 points: at full width the picture would be flatter than YouTube allows.
  const video = rect((f.width - w) / 2, y, w, h);
  const below = bottom(video);

  const chatFor = (from: number) => chatOrNot(f, 24, from, f.width - 48, composer.y - chatGap - from);
  if (!f.typing && !f.bigText && f.people <= BIG_FACES_MAX && f.width >= 320) {
    const tools = rect(16, below + 181, f.width - 32, f.button);
    const chat = chatFor(bottom(tools) + 16);
    if (chat && chat.h >= 96) return { ...EMPTY, faces: 'big', faceSize: 88, video, top, faceArea: rect(16, below, f.width - 32, 171), tools, chat, composer };
  }
  // While typing only the microphone stays: the rest is one tap away, under the keyboard.
  const buttons = f.typing ? 1 : 3;
  const toolsWidth = buttons * f.button + (buttons - 1) * 6;
  const faceArea = rect(16, below + 13, f.width - 32 - toolsWidth - 8, row);
  const tools = rect(f.width - 16 - toolsWidth, below + 13 + (row - f.button) / 2, toolsWidth, f.button);
  return { ...EMPTY, faces: 'small', faceSize: f.bigText ? 52 : 46, video, top, faceArea, tools, chat: chatFor(f.bare ? below + 10 : bottom(faceArea) + (f.typing ? 16 : 24)), composer };
}

function phoneShort(f: Frame): Placed {
  const stripHeight = f.bigText ? 56 : 52;
  const room = f.floor - f.top;
  // Full width wherever the strip still fits under it; only a short old phone gets a narrower Short.
  const h = Math.min((f.width * 16) / 9, room - stripHeight - 8);
  const w = between((h * 9) / 16, VIDEO_MIN, f.width);
  const video = rect((f.width - w) / 2, f.top, w, h);
  const strip = rect(12, bottom(video) + Math.floor((f.floor - bottom(video) - stripHeight) / 2), f.width - 24, stripHeight);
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
  const column = { x: right(video) + 4, w: f.width - right(video) - 4 };
  const half = Math.floor((h - 8) / 2);
  return {
    ...EMPTY, faces: 'column', faceSize: 50, video, top, composer,
    faceArea: narrow ? rect(column.x, y + 8, column.w, half - 4) : rect(0, y + 8, side, h - 8),
    tools: narrow ? rect(column.x, y + 8 + half + 4, column.w, half - 4) : rect(column.x, y + 8, column.w, h - 8),
    // The sheet reaches the window's edge under the message field.
    panel: rect(0, panelTop, f.width, bottom(composer) - panelTop),
    chat: chatOrNot(f, 24, panelTop + 30, f.width - 48, composer.y - chatGap - panelTop - 30),
  };
}

/** Chat and message field inside a raised sheet. */
function sheet(panel: Rect, f: Frame, from = panel.y + 22): Pick<Placed, 'panel' | 'chat' | 'composer'> {
  const composer = rect(panel.x + 16, bottom(panel) - (f.typing ? 10 : 16) - f.field, panel.w - 32, f.field);
  return { panel, composer, chat: chatOrNot(f, panel.x + 22, from, panel.w - 44, composer.y - 14 - from) };
}

function tabletWide(f: Frame): Placed {
  const top = rect(20, f.top, f.width - 40, f.button);
  const y = bottom(top) + 10;
  const panelWidth = Math.round(between(f.width * 0.271, 260, 380));
  const panel = rect(f.width - 20 - panelWidth, y, panelWidth, f.floor - y);
  const left = panel.x - 40;
  const h = between((left * 9) / 16, VIDEO_MIN, Math.max(VIDEO_MIN, f.floor - y - f.button - 24));
  const w = between((h * 16) / 9, VIDEO_MIN, left);
  const video = rect(20 + (left - w) / 2, y, w, h);
  const below = bottom(video);
  const rest = f.floor - below;
  const base = { ...EMPTY, video, top, ...sheet(panel, f) };
  if (rest >= 200) {
    const stack = 2 * f.button + 10;
    const toolsWidth = Math.min(152, Math.floor(left / 2) - 8);
    return {
      ...base, faces: 'big', faceSize: rest >= 230 && left >= 640 ? 140 : 88,
      tools: rect(20, f.floor - stack, toolsWidth, stack),
      faceArea: rect(20 + toolsWidth + 8, below + 8, left - toolsWidth - 8, rest - 8),
    };
  }
  const toolsWidth = 2 * f.button + 8;
  return {
    ...base, faces: 'small', faceSize: 48,
    faceArea: rect(20, f.floor - f.button, left - toolsWidth - 10, f.button),
    tools: rect(20 + left - toolsWidth, f.floor - f.button, toolsWidth, f.button),
  };
}

function tabletTall(f: Frame): Placed {
  const top = f.typing ? null : rect(20, f.top, f.width - 40, f.button);
  const y = top ? bottom(top) + 16 : f.top;
  const h = between((f.width * 9) / 16, VIDEO_MIN, Math.max(VIDEO_MIN, f.floor - y - (f.typing ? 172 : 260)));
  const w = Math.min(f.width, Math.max(VIDEO_MIN, (h * 16) / 9));
  const video = rect((f.width - w) / 2, y, w, h);
  const from = bottom(video) + 20;
  const panelWidth = Math.round(f.width * 0.573);
  const panel = rect(f.width - 20 - panelWidth, from, panelWidth, f.floor - from);
  const tools = rect(20, f.floor - f.button, panel.x - 40, f.button);
  const faceArea = rect(20, from, panel.x - 40, tools.y - 8 - from);
  return { ...EMPTY, faces: faceArea.h >= 230 ? 'big' : 'column', faceSize: faceArea.h >= 230 ? 124 : 48, video, top, tools, faceArea, ...sheet(panel, f, panel.y + (f.typing ? 10 : 21)) };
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
      ...sheet(rect(f.width - 20 - panelWidth, y, panelWidth, room), f),
    };
  }
  // Every other tablet window: the Short left, everything else in one column beside it.
  const width = between(w, VIDEO_MIN, f.width - 60 - 260);
  const video = rect(20, y, width, between((width * 16) / 9, VIDEO_MIN, room));
  const panel = rect(right(video) + 20, y, f.width - right(video) - 40, room);
  const faceArea = rect(panel.x + 16, y + 10, panel.w - 32, f.button);
  const tools = rect(panel.x + 16, bottom(faceArea) + 8, panel.w - 32, f.button);
  return { ...EMPTY, faces: 'small', faceSize: 48, top, video, faceArea, tools, ...sheet(panel, f, bottom(tools) + 10) };
}
