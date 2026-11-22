import { camFill, camNaturalHeight, type CamFill } from '@swm/shared/cam-grid';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { setIcon } from './icons.ts';

/** A saved place and size, as a share of the container (window or video), so it survives size changes. */
interface Spot {
  x: number;
  y: number;
  w: number;
  /** Height as a share of the container, once the person has resized it (0.9.85: both directions). */
  h?: number;
}

/** One camera's own place and size in the free layout (0.9.90.5); no x/y = lined up automatically. */
interface TileSpot {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

export type CamSize = 'small' | 'medium' | 'large';

/**
 * Default sizes (shares of the container's width). The default place is worked out from the video (card NP1, owner's
 * C2, like Meet): its bottom-left corner, above the video's own controls (`PLAYER_BAR`), until the person moves it.
 */
const NORMAL_DEFAULT: Spot = { x: 0, y: 0, w: 0.2 };
const FS_DEFAULT: Spot = { x: 0, y: 0, w: 0.26 };
/** Room left free under a default camera window for the player's own bar (YouTube's is ≈ 48 px plus its seek line). */
const PLAYER_BAR = 72;
/**
 * The one window keeps its cameras side by side (owner, 0.9.93.2: in fullscreen it was narrow and stacked them), but a
 * fresh one is never more than this share of its container.
 */
const ROW_MAX_SHARE = 0.5;
/** CAM4: a fresh one window's width for 1, 2, 3 … cameras (share of the page's width; fullscreen a bit more). */
const DEFAULT_SHARE = [0.2, 0.3, 0.36, 0.3, 0.36, 0.36, 0.4, 0.4];
const MIN_WIDTH = 140;
const MIN_HEIGHT = 110;
/** A window may grow to at most this share of its container (it must not cover the whole video). */
const MAX_SHARE = 0.7;
/** Free layout: smallest camera tile, default width and the size presets (share of the container's width). */
const MIN_TILE_W = 96;
const MIN_TILE_H = 72;
const TILE_W = { normal: 0.15, fs: 0.14 };
const SIZES: Record<CamSize, { normal: number; fs: number }> = {
  small: { normal: 0.1, fs: 0.09 },
  medium: { normal: 0.16, fs: 0.15 },
  large: { normal: 0.27, fs: 0.26 },
};
const GAP = 8;
/** Space between tiles in the one window (CAM4: 4 px, like Meet's thin gaps). */
const TILE_GAP = 4;
/** CAM4: the one window's frame around its cameras (its padding); the title strip lies over the picture. */
const PAD = 3;
/** CAM4 strip (▭): each camera's width in a fresh strip. */
const STRIP_TILE_W = 128;
/**
 * CAM4: a tile may be any shape from square to 16:9 and the picture is cropped to fill it (like Meet, Discord, Zoom);
 * our cameras are 4:3, so at most a quarter of the picture's edge is cut, the face kept (room.css `object-position`).
 */
const MIN_RATIO = 1;
const MAX_RATIO = 16 / 9;
/** A tile's shape: a webcam picture (the grid keeps every tile at it, so faces are never cut by a squeezed tile). */
const TILE_RATIO = 4 / 3;
/** The eight resize handles (CAM3, owner: "resize from any edge"); "se" keeps the old corner grip's class. */
const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
type Edge = (typeof EDGES)[number];
const handles = (corner: string, edge: string): HTMLElement[] =>
  EDGES.map((e) => el('span', { class: e === 'se' ? `${corner} ${edge}` : edge, 'data-edge': e, 'aria-hidden': 'true' }));
/**
 * The saved camera layout (CAM3, owner 21 Nov 2026): every browser starts in the one window ("framed") once more. Old
 * browsers had "free" saved in `opt:camLayout` from an earlier default; that key is no longer read, so the switch
 * starts fresh here and the free layout is still one press away.
 */
const LAYOUT_KEY = 'opt:camView';
const EDGE = 12;
/** At most this many people's tile places are remembered. */
const MAX_REMEMBERED = 30;

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;

function readSpot(key: string, fallback: Spot): Spot {
  try {
    const spot = JSON.parse(load(key) ?? 'null') as Spot | null;
    if (spot && [spot.x, spot.y, spot.w].every(finite)) {
      return spot.h !== undefined && !(finite(spot.h) && spot.h > 0) ? { x: spot.x, y: spot.y, w: spot.w } : spot;
    }
  } catch {
    // broken record: default
  }
  return fallback;
}

function readTiles(key: string): Map<string, TileSpot> {
  const map = new Map<string, TileSpot>();
  try {
    const raw = JSON.parse(load(key) ?? '{}') as Record<string, TileSpot>;
    for (const [person, spot] of Object.entries(raw ?? {})) {
      if (!spot || typeof spot !== 'object') continue;
      const clean: TileSpot = {};
      for (const k of ['x', 'y', 'w', 'h'] as const) if (finite(spot[k])) clean[k] = spot[k];
      map.set(person, clean);
    }
  } catch {
    // broken record: everything lined up
  }
  return map;
}

/**
 * Camera tiles (video chat) live in one of three places:
 * - In the "Birlikte" card (default): a small grid; "⧉" pops them out.
 * - Floating (on the site, not fullscreen) or inside the video in fullscreen. There are two layouts (owner's choice
 *   "layout 2", 29 Oct 2026):
 *   - **free** (default): every camera is its own small window: drag it anywhere, resize it from its corner, double
 *     click puts it back in line. A small pill holds the count, "line up", "back to default", "one window" and "back
 *     to the card" (0.9.91.5, owner: only camera and placement there; mic / camera / stream are on the dock). The
 *     cameras start attached under the pill and move with it; a camera dragged away is detached (double click or
 *     "line up" attaches it again). Places are remembered per person (name + avatar), separately for the page and
 *     fullscreen. The pill shows only while there is a camera.
 *   - **group**: the 0.9.81 window, all tiles in one box (dragged and resized as a whole).
 * The tiles are always the same elements: moving them never rebuilds the picture; moved videos are played again.
 * In the room view on the film page (shell) floating pieces are islands (`data-island`): visible over the hole.
 */
export function createCamWindow(opts: {
  box: HTMLElement;
  theater: HTMLElement;
  wrap: HTMLElement;
  onMove: () => void;
  /** A tile was clicked (not dragged): opens the person menu. */
  onTileClick?: (tile: HTMLElement) => void;
  /** "👁 N": show the cameras I hid again. */
  onShowHidden?: () => void;
  /** CAM4: a tile's own 📌 (pin for me) or 🙈 (hide myself / hide for me) was pressed. */
  onTileTool?: (tile: HTMLElement, tool: 'pin' | 'hide') => void;
}) {
  const { box, theater, wrap } = opts;
  // Where it sits in the card (to come back).
  const home = document.createComment('cameras');
  box.before(home);

  const grid = el('div', { class: 'cam-grid' });
  const title = el('span', { class: 'cam-bar-title' });
  const foldButton = el('button', { type: 'button', class: 'cam-btn cam-fold' });
  const hiddenButton = el('button', { type: 'button', class: 'cam-btn cam-hidden-btn' });
  const lineUpButton = el('button', { type: 'button', class: 'cam-btn cam-lineup' }, '⊞');
  const resetButton = el('button', { type: 'button', class: 'cam-btn cam-reset' }, '↺');
  const layoutButton = el('button', { type: 'button', class: 'cam-btn cam-layout' });
  /** CAM4: ▭ puts the cameras in one small row (a strip), ⊞ back to the grid. */
  const stripButton = el('button', { type: 'button', class: 'cam-btn cam-strip' });
  const bar = el(
    'div',
    { class: 'cam-bar' },
    el('span', { class: 'cam-grip', 'aria-hidden': 'true' }, '⠿'),
    title,
    hiddenButton,
    lineUpButton,
    resetButton,
    stripButton,
    layoutButton,
    foldButton,
  );
  /** The one window's eight resize handles (the "se" one is the old `.cam-resize` corner grip). */
  const edges = handles('cam-resize', 'cam-edge');
  /** Test Lab `camera.grid`: drawn cameras that fill the grid with no one in voice. */
  const labTiles: HTMLElement[] = [];
  /** Free layout: the bar in one small draggable pill. */
  const pill = el('div', { class: 'cam-pill' });
  /** Its corner makes the pill bigger or smaller (0.9.90.8, owner's request); remembered in this browser. */
  const pillGrip = el('span', { class: 'cam-pill-resize', 'aria-hidden': 'true' });
  const PILL_MIN = 0.7;
  const PILL_MAX = 1.8;
  let pillScale = Math.min(PILL_MAX, Math.max(PILL_MIN, Number(load('camPill:scale')) || 1));
  const setPillScale = (scale: number) => {
    pillScale = Math.min(PILL_MAX, Math.max(PILL_MIN, scale));
    pill.style.transform = pillScale === 1 ? '' : `scale(${pillScale.toFixed(3)})`;
  };
  setPillScale(pillScale);

  // Card 6g.7 (owner, like Meet): cameras start in their own window, never as tiles in the Together card (the chat keeps
  // its height), in the one-window layout. A saved "free" is only ever written by the person pressing the switch (the
  // old default was never saved), so it is kept.
  let folded = load('opt:camFolded') === '1';
  let layout: 'free' | 'group' = load(LAYOUT_KEY) === 'free' ? 'free' : 'group';
  /** CAM4: the one window as a strip (one row, or a column when it stands up). */
  let strip = load('opt:camStrip') === '1';
  /** A saved place, or null: the default place (bottom left of the video). A reset saves 'null'. */
  const savedSpot = (key: string, fallback: Spot): Spot | null => (load(key) && load(key) !== 'null' ? readSpot(key, fallback) : null);
  let spots = { normal: savedSpot('camFloat:spot', NORMAL_DEFAULT), fs: savedSpot('camFloat:fsSpot', FS_DEFAULT) };
  const tileSpots = { normal: readTiles('camTiles:spot'), fs: readTiles('camTiles:fsSpot') };
  let pillSpots: { normal: Spot | null; fs: Spot | null } = {
    normal: load('camPill:spot') ? readSpot('camPill:spot', NORMAL_DEFAULT) : null,
    fs: load('camPill:fsSpot') ? readSpot('camPill:fsSpot', FS_DEFAULT) : null,
  };
  let count = 0;
  let hiddenCount = 0;
  let front = 1;

  const isFs = () => theater.matches(':fullscreen, .fake-fs');
  const mode = (): 'card' | 'float' | 'fs' => (isFs() ? 'fs' : 'float');
  const isFree = () => layout === 'free' && mode() !== 'card';
  const where = (): 'normal' | 'fs' => (mode() === 'fs' ? 'fs' : 'normal');
  /** Size of what floating pieces live in: the page, or the video box in fullscreen. */
  const container = () => (mode() === 'fs' ? { w: wrap.clientWidth, h: wrap.clientHeight } : { w: innerWidth, h: innerHeight });
  const tilesNow = () => [...grid.children] as HTMLElement[];
  const personOf = (tile: HTMLElement) => tile.dataset.person ?? tile.dataset.voiceId ?? '';

  function labels(): void {
    title.textContent = String(count);
    setIcon(title, 'cam');
    title.title = t('cam.title');
    const set = (button: HTMLElement, text: string) => {
      button.title = text;
      button.setAttribute('aria-label', text);
    };
    foldButton.textContent = folded ? '＋' : '−';
    set(foldButton, t(folded ? 'cam.expand' : 'cam.collapse'));
    hiddenButton.hidden = hiddenCount === 0;
    hiddenButton.textContent = `👁 ${hiddenCount}`;
    set(hiddenButton, t('cam.showHidden', { n: hiddenCount }));
    set(lineUpButton, t('cam.lineUp'));
    set(resetButton, t('cam.reset'));
    layoutButton.textContent = layout === 'free' ? '▣' : '⊡';
    set(layoutButton, t(layout === 'free' ? 'cam.group' : 'cam.free'));
    stripButton.hidden = layout === 'free';
    stripButton.textContent = strip ? '⊞' : '▭';
    set(stripButton, t(strip ? 'cam.unstrip' : 'cam.strip'));
    stripButton.setAttribute('aria-pressed', String(strip));
    for (const tile of tilesNow()) toolLabels(tile);
  }

  /** CAM4: a tile's own buttons (shown while the pointer is over it, like Meet's): 📌 pin, 🙈 hide. */
  function tools(tile: HTMLElement): void {
    if (tile.querySelector(':scope > .cam-tile-tools')) return;
    const pin = el('button', { type: 'button', class: 'cam-btn cam-tile-pin', 'data-tool': 'pin' }, '📌');
    const hide = el('button', { type: 'button', class: 'cam-btn cam-tile-hide', 'data-tool': 'hide' }, '🙈');
    tile.append(el('span', { class: 'cam-tile-tools' }, pin, hide));
    toolLabels(tile);
  }
  function toolLabels(tile: HTMLElement): void {
    const pin = tile.querySelector<HTMLElement>(':scope > .cam-tile-tools .cam-tile-pin');
    const hide = tile.querySelector<HTMLElement>(':scope > .cam-tile-tools .cam-tile-hide');
    if (!pin || !hide) return;
    const pinned = tile.classList.contains('pinned');
    // Pinning makes sense with two cameras or more, in the one window, not in a strip.
    pin.hidden = isFree() || strip || count < 2;
    pin.setAttribute('aria-pressed', String(pinned));
    for (const [button, text] of [
      [pin, t(pinned ? 'voice.unpin' : 'voice.pin')],
      [hide, t(tile.classList.contains('mine') ? 'voice.hideSelf' : 'voice.hideCam')],
    ] as const) {
      button.title = text;
      button.setAttribute('aria-label', text);
    }
  }

  function saveTiles(at: 'normal' | 'fs'): void {
    const map = tileSpots[at];
    while (map.size > MAX_REMEMBERED) map.delete(map.keys().next().value as string);
    save(at === 'fs' ? 'camTiles:fsSpot' : 'camTiles:spot', JSON.stringify(Object.fromEntries(map)));
  }
  function setTileSpot(person: string, spot: TileSpot): void {
    const map = tileSpots[where()];
    // Re-insert: the most recently touched is kept longest.
    map.delete(person);
    map.set(person, spot);
    saveTiles(where());
  }

  /**
   * Where the automatic places are: the video's top-right corner (on the page the video box, in fullscreen the whole
   * screen), in the container's coordinates.
   */
  function area(c: { w: number; h: number }): { top: number; right: number; bottom: number; left: number; maxW?: number } {
    // With the dock on the right (option A, 0.9.91.1; in the window too since 0.9.91.5) the column starts left of it.
    const docked = theater.classList.contains('dock-mode') ? theater.querySelector<HTMLElement>('#fs-dock')?.getBoundingClientRect() : undefined;
    const dock = docked && docked.width > 0 ? docked : undefined;
    if (mode() === 'fs') {
      const right = dock ? dock.left - wrap.getBoundingClientRect().left - GAP : c.w;
      return { top: 0, right: Math.min(c.w, right), bottom: c.h, left: 0 };
    }
    const r = wrap.getBoundingClientRect();
    return r.width > 200 && r.height > 120
      ? { top: Math.max(0, r.top), right: Math.min(c.w, dock ? dock.left - GAP : r.right), bottom: Math.min(c.h, r.bottom), left: Math.max(0, r.left) }
      : { top: 0, right: c.w, bottom: c.h, left: 0 };
  }

  /**
   * Free layout: places the pill and every tile: its own spot, or attached to the pill (a column under it, or above
   * it when the pill sits in the lower half; a new column to the left when full). `pillAt` while the pill is dragged:
   * the attached cameras follow it.
   */
  function applyFree(pillAt?: { left: number; top: number }): void {
    const at = where();
    const c = container();
    const map = tileSpots[at];
    const box = area(c);
    // The pill is scaled from its top-left corner: its drawn size counts for the corner and the edges.
    const pw = pill.offsetWidth * pillScale;
    const ph = pill.offsetHeight * pillScale;
    let pillLeft: number;
    let pillTop: number;
    if (pillAt) ({ left: pillLeft, top: pillTop } = pillAt);
    else {
      const spot = pillSpots[at];
      pillLeft = Math.round(Math.min(Math.max(0, spot ? spot.x * c.w : box.right - EDGE - pw), Math.max(0, c.w - pw)));
      pillTop = Math.round(Math.min(Math.max(0, spot ? spot.y * c.h : box.top + EDGE), Math.max(0, c.h - ph)));
      pill.style.left = `${pillLeft}px`;
      pill.style.top = `${pillTop}px`;
    }
    const up = pillTop + ph / 2 > c.h / 2;
    const startY = up ? pillTop - GAP : pillTop + ph + GAP;
    let right = Math.max(pillLeft + pw, MIN_TILE_W);
    let y = startY;
    let column = 0;
    for (const tile of tilesNow()) {
      const spot = map.get(personOf(tile)) ?? {};
      const attached = spot.x === undefined || spot.y === undefined;
      // CAM3: a tile always keeps the camera's shape (an older saved height is ignored): faces are never cut.
      const width = Math.round(Math.min(Math.max((spot.w ?? TILE_W[at]) * c.w, MIN_TILE_W), c.w * MAX_SHARE, c.h * MAX_SHARE * TILE_RATIO, attached ? (box.maxW ?? Infinity) : Infinity));
      const height = Math.round(width / TILE_RATIO);
      let left: number;
      let top: number;
      if (spot.x !== undefined && spot.y !== undefined) {
        left = spot.x * c.w;
        top = spot.y * c.h;
      } else {
        const full = up ? y - height < EDGE && y < startY : y + height > c.h - EDGE && y > startY;
        if (full) {
          right -= column + GAP;
          y = startY;
          column = 0;
        }
        left = right - width;
        top = up ? y - height : y;
        y = up ? y - height - GAP : y + height + GAP;
        column = Math.max(column, width);
      }
      tile.style.width = `${width}px`;
      tile.style.height = `${height}px`;
      tile.style.left = `${Math.round(Math.min(Math.max(0, left), Math.max(0, c.w - width)))}px`;
      tile.style.top = `${Math.round(Math.min(Math.max(0, top), Math.max(0, c.h - height)))}px`;
    }
  }

  function clearTiles(): void {
    for (const tile of tilesNow()) tile.style.left = tile.style.top = tile.style.width = tile.style.height = tile.style.zIndex = '';
    grid.style.height = '';
  }

  /** The tiles' rows in the one window right now (Test Lab `camera.grid`, harness). */
  let rowsNow: number[] = [];
  /** CAM4: the space the tiles really use inside the grid (the window hugs it). */
  let usedNow = { w: 0, h: 0 };
  /** CAM4: the window's frame (padding + border) on each axis. */
  const frameW = () => box.offsetWidth - grid.clientWidth;
  const frameH = () => box.offsetHeight - grid.offsetHeight;
  /** A strip that stands up (the window is taller than wide) is one column. */
  const stripRows = (n: number, w: number, h: number) => (strip ? (h > w * 1.2 ? n : 1) : undefined);
  /**
   * CAM3 + CAM4: the one window's tiles. Every row has the same height; tiles flex from square to 16:9 and the picture
   * is cropped to fill them (`camFill`: the row count that covers the most, a short last row gets wider tiles). With no
   * set height the window is as tall as its rows of 4:3 tiles (`camNaturalHeight`). A pinned camera takes the left ¾
   * (a wide window) or the top ¾ (a tall one); the others share the rest. In a strip (▭) they are one row (a column
   * when the window stands up).
   */
  function layoutGrid(): void {
    const tiles = tilesNow();
    const width = grid.clientWidth;
    if (!tiles.length || width <= 0 || folded) {
      rowsNow = [];
      usedNow = { w: 0, h: 0 };
      grid.style.height = '';
      return;
    }
    const sized = box.classList.contains('sized');
    const c = container();
    const maxH = Math.max(MIN_TILE_H, c.h * MAX_SHARE - 2 * PAD);
    const pinned = tiles.length > 1 && !strip ? tiles.find((tile) => tile.classList.contains('pinned')) : undefined;
    const fillOpts = { gap: TILE_GAP, ratio: TILE_RATIO, minRatio: MIN_RATIO, maxRatio: MAX_RATIO };
    const put = (tile: HTMLElement, b: { x: number; y: number; w: number; h: number }) => {
      tile.style.left = `${Math.round(b.x)}px`;
      tile.style.top = `${Math.round(b.y)}px`;
      tile.style.width = `${Math.round(b.w)}px`;
      tile.style.height = `${Math.round(b.h)}px`;
    };
    let height = sized ? Math.max(MIN_TILE_H, box.clientHeight - 2 * PAD) : 0;
    if (pinned) {
      const others = tiles.filter((tile) => tile !== pinned);
      if (!sized) height = Math.min(maxH, Math.round((width * 0.75) / TILE_RATIO));
      const side = width >= height * 1.2;
      // The big picture's share, the strip gets the rest (a gap between).
      const mainW = side ? Math.round((width - TILE_GAP) * 0.75) : width;
      const mainH = side ? height : Math.round((height - TILE_GAP) * 0.75);
      const stripW = side ? width - mainW - TILE_GAP : width;
      const stripH = side ? height : height - mainH - TILE_GAP;
      const main = camFill(1, mainW, mainH, fillOpts);
      const rest = camFill(others.length, stripW, stripH, side ? fillOpts : { ...fillOpts, rowCount: 1 });
      // Both parts side by side (or one above the other), the pair centred in the window.
      const pairW = side ? main.usedW + TILE_GAP + rest.usedW : Math.max(main.usedW, rest.usedW);
      const pairH = side ? Math.max(main.usedH, rest.usedH) : main.usedH + TILE_GAP + rest.usedH;
      const ox = (width - pairW) / 2;
      const oy = (height - pairH) / 2;
      const shift = (out: CamFill, w: number, h: number, x: number, y: number) =>
        out.boxes.map((b) => ({ ...b, x: b.x - (w - out.usedW) / 2 + x, y: b.y - (h - out.usedH) / 2 + y }));
      put(pinned, shift(main, mainW, mainH, side ? ox : (width - main.usedW) / 2, side ? (height - main.usedH) / 2 : oy)[0]!);
      shift(rest, stripW, stripH, side ? ox + main.usedW + TILE_GAP : (width - rest.usedW) / 2, side ? (height - rest.usedH) / 2 : oy + main.usedH + TILE_GAP).forEach((b, i) => put(others[i]!, b));
      grid.style.height = `${Math.round(height)}px`;
      usedNow = { w: pairW, h: pairH };
      rowsNow = [1, ...rest.rows];
      return;
    }
    const rowCount = stripRows(tiles.length, width, sized ? height : 0);
    // A row of cameras only while each is at least ~9 % of the page wide (else they stack: 4 = 2 × 2).
    if (!sized) height = camNaturalHeight(tiles.length, width, maxH, { ...fillOpts, rowCount, minTileW: Math.max(120, c.w * 0.09) });
    const out = camFill(tiles.length, width, height, { ...fillOpts, rowCount });
    out.boxes.forEach((b, i) => put(tiles[i]!, b));
    grid.style.height = `${Math.round(height)}px`;
    usedNow = { w: out.usedW, h: out.usedH };
    rowsNow = out.rows;
  }

  /**
   * CAM4: the window hugs its cameras (no band of background left): it shrinks to the space the tiles use. `anchor`
   * says which edges stay put: the ones opposite the pulled handle, or (a camera came or went) the ones nearer the
   * container's edges.
   */
  function hug(anchor: { right: boolean; bottom: boolean }): void {
    if (!box.classList.contains('sized') || !usedNow.w) return;
    const w = Math.round(usedNow.w + frameW());
    const h = Math.round(usedNow.h + frameH());
    const dw = box.offsetWidth - w;
    const dh = box.offsetHeight - h;
    if (dw < 2 && dh < 2) return;
    const left = box.offsetLeft + (anchor.right ? Math.max(0, dw) : 0);
    const top = box.offsetTop + (anchor.bottom ? Math.max(0, dh) : 0);
    if (dw >= 2) box.style.width = `${w}px`;
    if (dh >= 2) box.style.height = `${h}px`;
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
    layoutGrid();
  }

  /** Places the box (and in the free layout every tile) by the saved shares, inside the container. */
  function apply(): void {
    // A redraw while a window or tile is being pulled (a voice level, a new tile) must not put it back (CAM3).
    if (drag) return;
    const m = mode();
    if (m === 'card' || isFree()) {
      box.style.left = box.style.top = box.style.width = box.style.height = '';
      box.classList.remove('sized');
      if (isFree()) applyFree();
      else clearTiles();
      return;
    }
    clearTiles();
    const c = container();
    const saved = m === 'fs' ? spots.fs : spots.normal;
    const spot = saved ?? (m === 'fs' ? FS_DEFAULT : NORMAL_DEFAULT);
    // The default window is wide enough for its cameras side by side; a size the person pulled is kept as it is
    // (CAM3: the grid picks the rows for any shape).
    const n = tilesNow().length;
    // CAM4: a fresh window's width grows with its cameras (1: a fifth of the page, 2 side by side, 3 in a row, 4 as
    // 2 × 2 …), so the first layout is already big cameras with no background.
    const row = saved || !n ? 0 : Math.min(DEFAULT_SHARE[Math.min(n, DEFAULT_SHARE.length) - 1]! * (m === 'fs' ? FS_DEFAULT.w / NORMAL_DEFAULT.w : 1) * c.w, c.w * ROW_MAX_SHARE);
    // CAM4 strip: a fresh strip is as wide as its cameras at their strip size.
    const stripW = strip && !saved?.h ? Math.min(n * STRIP_TILE_W + (n - 1) * TILE_GAP + 2 * PAD + 2, c.w * MAX_SHARE) : 0;
    const width = Math.round(Math.min(stripW || Math.max(spot.w * c.w, MIN_WIDTH, row), c.w * MAX_SHARE));
    box.style.width = `${width}px`;
    // A set height: the tiles fill it (CSS .sized); folded shows only the title strip.
    const sized = spot.h !== undefined && !folded && !stripW;
    box.classList.toggle('sized', sized);
    box.style.height = sized ? `${Math.round(Math.min(Math.max(spot.h! * c.h, MIN_HEIGHT), c.h * MAX_SHARE))}px` : '';
    layoutGrid();
    // CAM4: a window with a set height hugs its cameras (a camera came or went, or the container changed).
    if (sized && saved) {
      box.style.left = `${Math.round(saved.x * c.w)}px`;
      box.style.top = `${Math.round(saved.y * c.h)}px`;
      hug({ right: saved.x * c.w + width / 2 > c.w / 2, bottom: saved.y * c.h + box.offsetHeight / 2 > c.h / 2 });
    }
    const height = box.offsetHeight;
    const shown = box.offsetWidth;
    let left = spot.x * c.w;
    let top = spot.y * c.h;
    if (!saved) {
      // Like Meet: the video's bottom-left corner, clear of the player's own bar.
      const video = area(c);
      left = video.left + EDGE;
      top = video.bottom - PLAYER_BAR - height;
      if (top < video.top + EDGE) top = video.bottom - height - EDGE;
    }
    if (sized && saved) {
      left = box.offsetLeft;
      top = box.offsetTop;
    }
    box.style.left = `${Math.round(Math.min(Math.max(0, left), Math.max(0, c.w - shown)))}px`;
    box.style.top = `${Math.round(Math.min(Math.max(0, top), Math.max(0, c.h - height)))}px`;
  }

  /** Grips and island marks on the tiles (they come and go with the people in voice). */
  function markTiles(): void {
    const free = isFree();
    const tiles = tilesNow();
    for (const tile of tiles) {
      if (!tile.querySelector('.cam-tile-resize')) tile.append(...handles('cam-tile-resize', 'cam-tile-edge'));
      tools(tile);
      tile.toggleAttribute('data-island', free);
    }
    // A pinned camera in the one-window layout (owner: pinning made the window look broken, the others spilled out):
    // it fills the left, the others share a strip on the right, everything inside the window.
    // CAM3: `layoutGrid` places it; the class only marks it (Test Lab, harness).
    grid.classList.toggle('spotlight', !free && tiles.length > 1 && tiles.some((tile) => tile.classList.contains('pinned')));
  }

  /** Moves the box between the card, the page and the video; moved videos pause, so they are played again. */
  function place(): void {
    const m = mode();
    const free = isFree();
    const parent = m === 'fs' ? wrap : m === 'float' ? document.body : home.parentNode;
    if (parent && box.parentNode !== parent) {
      if (m === 'card') home.after(box);
      else parent.appendChild(box);
      for (const video of box.querySelectorAll('video')) void video.play().catch(() => {});
    }
    // The same pieces in another order: the pill holds the bar in the free layout.
    if (free) {
      if (pill.parentNode !== box || bar.parentNode !== pill) {
        pill.replaceChildren(bar, pillGrip);
        box.replaceChildren(pill, grid);
      }
    } else if (bar.parentNode !== box) {
      box.replaceChildren(bar, grid, ...edges);
    }
    // Only while there is a camera (owner: the pill comes with the camera; mic and camera are on the dock).
    box.hidden = count === 0 && hiddenCount === 0;
    box.classList.toggle('floating', m !== 'card');
    box.classList.toggle('in-fs', m === 'fs');
    box.classList.toggle('free', free);
    box.classList.toggle('folded', folded && m !== 'card');
    box.classList.toggle('strip', strip && !free);
    // In the shell a floating window may lie over the hole (inside the video it is an island anyway). In the free
    // layout the box covers the whole page and lets clicks through; the tiles and the pill are the islands.
    box.toggleAttribute('data-island', m === 'float' && !free);
    pill.toggleAttribute('data-island', free);
    markTiles();
    labels();
    apply();
    opts.onMove();
  }

  function remember(target: HTMLElement, kind: 'move' | 'size' | 'scale'): void {
    const m = mode();
    if (m === 'card') return;
    const c = container();
    if (isFree()) {
      const at = where();
      if (target === pill && kind === 'scale') {
        save('camPill:scale', pillScale.toFixed(3));
        return;
      }
      if (target === pill) {
        const spot: Spot = { x: pill.offsetLeft / c.w, y: pill.offsetTop / c.h, w: 0 };
        pillSpots = { ...pillSpots, [at]: spot };
        save(at === 'fs' ? 'camPill:fsSpot' : 'camPill:spot', JSON.stringify(spot));
        return;
      }
      const person = personOf(target);
      // CAM3: a tile keeps the camera's shape, so only its width is kept.
      setTileSpot(person, { x: target.offsetLeft / c.w, y: target.offsetTop / c.h, w: target.offsetWidth / c.w });
      return;
    }
    const prev = (m === 'fs' ? spots.fs : spots.normal) ?? (m === 'fs' ? FS_DEFAULT : NORMAL_DEFAULT);
    // While folded only the place changes (the width comes back when opened).
    const spot: Spot = { x: box.offsetLeft / c.w, y: box.offsetTop / c.h, w: folded ? prev.w : box.offsetWidth / c.w };
    const h = folded ? prev.h : box.style.height ? box.offsetHeight / c.h : prev.h;
    if (h !== undefined) spot.h = h;
    if (m === 'fs') spots = { ...spots, fs: spot };
    else spots = { ...spots, normal: spot };
    save(m === 'fs' ? 'camFloat:fsSpot' : 'camFloat:spot', JSON.stringify(spot));
  }

  // Dragging (from anywhere but the buttons and the size corner) and resizing (bottom-right corner). In the free
  // layout each tile and the pill move on their own.
  let drag: {
    id: number;
    target: HTMLElement;
    kind: 'move' | 'size' | 'scale';
    /** Which handle resizes it (CAM3: any edge or corner). */
    edge: Edge;
    x: number;
    y: number;
    left: number;
    top: number;
    width: number;
    height: number;
    scale: number;
  } | null = null;
  /** The tile under a pointerdown and whether the pointer moved since: a still click opens the person menu. */
  let downTile: HTMLElement | null = null;
  let moved = false;
  box.addEventListener(
    'pointerdown',
    (event) => {
      downTile = (event.target as Element).closest<HTMLElement>('.cam-tile');
      moved = false;
    },
    true,
  );
  box.addEventListener('click', (event) => {
    const tool = (event.target as Element).closest<HTMLElement>('.cam-tile-tools button');
    if (tool) {
      const tile = tool.closest<HTMLElement>('.cam-tile');
      if (tile) tileTool(tile, tool.dataset.tool === 'pin' ? 'pin' : 'hide');
      return;
    }
    if ((event.target as Element).closest('button') || !downTile || moved) return;
    opts.onTileClick?.(downTile);
  });
  /** A tile's 📌 / 🙈: the Test Lab's drawn cameras are handled here, real ones by voice.ts. */
  function tileTool(tile: HTMLElement, tool: 'pin' | 'hide'): void {
    if (!tile.classList.contains('lab')) {
      opts.onTileTool?.(tile, tool);
      return;
    }
    if (tool === 'pin') {
      const on = !tile.classList.contains('pinned');
      for (const other of labTiles) other.classList.toggle('pinned', on && other === tile);
      labTiles.sort((a, b) => Number(b.classList.contains('pinned')) - Number(a.classList.contains('pinned')));
      grid.append(...labTiles);
    } else {
      tile.dataset.labHidden = '1';
      tile.classList.remove('pinned');
      tile.remove();
    }
    labAgain?.();
  }
  /** The Test Lab's re-render (voice.ts `renderCams`), so a drawn camera's 📌 / 🙈 redraws like a real one's. */
  let labAgain: (() => void) | null = null;
  const labShown = () => labTiles.filter((tile) => !tile.dataset.labHidden);
  let frame = 0;
  box.addEventListener('pointerdown', (event) => {
    if (mode() === 'card' || event.button !== 0) return;
    const element = event.target as Element;
    if (element.closest('button')) return;
    let target: HTMLElement = box;
    const edge = (element as HTMLElement).dataset?.edge as Edge | undefined;
    let kind: 'move' | 'size' | 'scale' = edge && element.classList.contains('cam-edge') ? 'size' : 'move';
    if (isFree()) {
      const tile = element.closest<HTMLElement>('.cam-tile');
      if (tile) {
        target = tile;
        kind = edge && element.classList.contains('cam-tile-edge') ? 'size' : 'move';
        // The one I touch comes to the front.
        tile.style.zIndex = String(++front);
      } else if (element.closest('.cam-pill')) {
        target = pill;
        kind = element === pillGrip ? 'scale' : 'move';
      } else return;
    }
    drag = {
      id: event.pointerId,
      target,
      kind,
      edge: edge ?? 'se',
      x: event.clientX,
      y: event.clientY,
      left: target.offsetLeft,
      top: target.offsetTop,
      width: target.offsetWidth,
      height: target.offsetHeight,
      scale: pillScale,
    };
    box.setPointerCapture(event.pointerId);
    box.classList.add('dragging');
    target.classList.add('dragging');
    event.preventDefault();
  });
  box.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const c = container();
    const { target } = drag;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    if (drag.kind === 'scale') {
      // Pulling the corner right / down grows the pill, left / up shrinks it.
      setPillScale(drag.scale * (1 + (dx + dy) / Math.max(120, drag.width + drag.height)));
    } else if (drag.kind === 'move') {
      const k = target === pill ? pillScale : 1;
      const left = Math.round(Math.min(Math.max(0, drag.left + dx), Math.max(0, c.w - target.offsetWidth * k)));
      const top = Math.round(Math.min(Math.max(0, drag.top + dy), Math.max(0, c.h - target.offsetHeight * k)));
      target.style.left = `${left}px`;
      target.style.top = `${top}px`;
      // The cameras attached to the pill come along.
      if (target === pill) applyFree({ left, top });
    } else {
      const tile = target !== box;
      const r = resized(drag, dx, dy, c, tile);
      target.style.left = `${r.left}px`;
      target.style.top = `${r.top}px`;
      target.style.width = `${r.width}px`;
      // CAM4: every handle sets the one window's size (a side handle in proportion); the tiles fill it while the
      // pointer moves and the window hugs them when it lets go. A tile always keeps the camera's shape.
      target.style.height = `${r.height}px`;
      if (!tile) {
        box.classList.add('sized');
        layoutGrid();
      }
    }
    // In the shell the hole and islands are reported once per frame.
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        opts.onMove();
      });
    }
  });
  /**
   * CAM3: the new box while a handle is pulled. The opposite edge stays put; the size stays between its minimum and
   * what the container allows. A tile keeps 4:3: its larger pull (across or down) decides, the other side follows.
   */
  function resized(
    d: { edge: Edge; left: number; top: number; width: number; height: number },
    dx: number,
    dy: number,
    c: { w: number; h: number },
    tile: boolean,
  ): { left: number; top: number; width: number; height: number } {
    const { edge } = d;
    const west = edge.includes('w');
    const north = edge.includes('n');
    const across = edge.includes('e') || west;
    const down = north || edge.includes('s');
    const minW = tile ? MIN_TILE_W : MIN_WIDTH;
    const minH = tile ? MIN_TILE_H : MIN_HEIGHT;
    const maxW = Math.min(c.w * MAX_SHARE, west ? d.left + d.width : c.w - d.left);
    const maxH = Math.min(c.h * MAX_SHARE, north ? d.top + d.height : c.h - d.top);
    let width = across ? d.width + (west ? -dx : dx) : d.width;
    let height = down ? d.height + (north ? -dy : dy) : d.height;
    if (tile) {
      // Pulled more across than down (in the tile's own shape): the width leads.
      const byWidth = across && (!down || Math.abs(dx) >= Math.abs(dy) * TILE_RATIO);
      if (byWidth) height = width / TILE_RATIO;
      else width = height * TILE_RATIO;
      width = Math.min(Math.max(width, minW), maxW, maxH * TILE_RATIO);
      height = width / TILE_RATIO;
    } else if (across !== down) {
      // CAM4: a side handle resizes the window in proportion (like every free window on the site): the pulled side
      // leads, the other follows, both within their limits.
      const shape = d.width / Math.max(1, d.height);
      if (across) height = width / shape;
      else width = height * shape;
      const k = Math.min(1, maxW / width, maxH / height);
      const g = Math.max(1, minW / (width * k), minH / (height * k));
      width = Math.min(width * k * g, maxW);
      height = Math.min(height * k * g, maxH);
    } else {
      width = Math.min(Math.max(width, minW), maxW);
      height = Math.min(Math.max(height, minH), maxH);
    }
    width = Math.round(width);
    height = Math.round(height);
    // A tile (or, CAM4, the window) pulled from its top or bottom only grows sideways from its middle.
    const left = west ? d.left + d.width - width : !across ? d.left + (d.width - width) / 2 : d.left;
    const top = north ? d.top + d.height - height : d.top;
    return { left: Math.round(Math.min(Math.max(0, left), Math.max(0, c.w - width))), top: Math.round(Math.max(0, top)), width, height };
  }

  const stop = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { target, kind, edge } = drag;
    drag = null;
    box.classList.remove('dragging');
    target.classList.remove('dragging');
    // CAM4: the window hugs its cameras; the side opposite the pulled handle stays put (as it did while pulling).
    if (moved && target === box && kind === 'size') hug({ right: edge.includes('w'), bottom: edge.includes('n') });
    // A still click on a tile is not a move (the person menu opens; the tile keeps its automatic place).
    if (moved) remember(target, kind);
    apply();
    opts.onMove();
  };
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
  // Double click: back to the default place and size (free layout: that tile goes back in line).
  box.addEventListener('dblclick', (event) => {
    if (mode() === 'card') return;
    const element = event.target as Element;
    if (element.closest('button')) return;
    if (isFree()) {
      const tile = element.closest<HTMLElement>('.cam-tile');
      if (tile) {
        tileSpots[where()].delete(personOf(tile));
        saveTiles(where());
      } else if (element.closest('.cam-pill')) resetAll();
      apply();
      opts.onMove();
      return;
    }
    if (!element.closest('.cam-bar')) return;
    const fs = mode() === 'fs';
    spots = fs ? { ...spots, fs: null } : { ...spots, normal: null };
    save(fs ? 'camFloat:fsSpot' : 'camFloat:spot', 'null');
    apply();
    opts.onMove();
  });

  /** "↺": every tile and the pill back to their default place and size (this view only). */
  function resetAll(): void {
    const at = where();
    tileSpots[at].clear();
    saveTiles(at);
    pillSpots = { ...pillSpots, [at]: null };
    save(at === 'fs' ? 'camPill:fsSpot' : 'camPill:spot', '');
    setPillScale(1);
    save('camPill:scale', '');
  }

  function setFolded(on: boolean): void {
    folded = on;
    save('opt:camFolded', on ? '1' : '0');
    place();
  }
  foldButton.addEventListener('click', () => setFolded(!folded));
  hiddenButton.addEventListener('click', () => {
    for (const tile of labTiles) delete tile.dataset.labHidden;
    opts.onShowHidden?.();
  });
  // "⊞": line them up again (each keeps its width; places and set heights go).
  lineUpButton.addEventListener('click', () => {
    const at = where();
    for (const tile of tilesNow()) {
      const person = personOf(tile);
      const w = tileSpots[at].get(person)?.w;
      if (w === undefined) tileSpots[at].delete(person);
      else tileSpots[at].set(person, { w });
    }
    saveTiles(at);
    apply();
    opts.onMove();
  });
  resetButton.addEventListener('click', () => {
    resetAll();
    apply();
    opts.onMove();
  });
  stripButton.addEventListener('click', () => setStrip(!strip));
  /** CAM4: strip on / off; the window starts at the new layout's own size (its place stays). */
  function setStrip(on: boolean): void {
    strip = on;
    save('opt:camStrip', on ? '1' : '0');
    const at = where();
    const prev = spots[at];
    if (prev) {
      const spot: Spot = { x: prev.x, y: prev.y, w: on ? prev.w : Math.max(prev.w, NORMAL_DEFAULT.w) };
      spots = { ...spots, [at]: spot };
      save(at === 'fs' ? 'camFloat:fsSpot' : 'camFloat:spot', JSON.stringify(spot));
    }
    place();
  }
  layoutButton.addEventListener('click', () => {
    layout = layout === 'free' ? 'group' : 'free';
    save(LAYOUT_KEY, layout);
    place();
  });

  // Entering / leaving fullscreen (real or the shell's "fake-fs") and window size changes move the pieces.
  document.addEventListener('fullscreenchange', place);
  new MutationObserver(place).observe(theater, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', apply);
  addEventListener('langchange', labels);
  place();

  return {
    /** Where the tiles go. */
    grid,
    /** The tiles changed: the count and the hidden count are written, places kept inside the container. */
    update(n: number, hidden = 0): void {
      const wasHidden = box.hidden;
      const lab = labShown();
      if (lab.length) grid.append(...lab);
      count = n + lab.length;
      hiddenCount = hidden + labTiles.length - lab.length;
      markTiles();
      labels();
      box.hidden = count === 0 && hiddenCount === 0;
      // CAM2 (owner: "the camera doesn't show on my laptop"): "−" was remembered for good, so every later camera came
      // as a bare "📷 1" strip with no picture. The window opens again whenever cameras come back after none.
      if (wasHidden && !box.hidden && folded) setFolded(false);
      else if (wasHidden !== box.hidden) opts.onMove();
      if (mode() !== 'card') requestAnimationFrame(apply);
    },
    /** CAM2: my own camera was just turned on: open the window if it was folded, so I see my picture. */
    reveal(): void {
      if (folded) setFolded(false);
    },
    /**
     * Test Lab `camera.grid` (CAM3): `n` drawn cameras join the real ones (0 takes them away); returns the rows and
     * each tile's size, so the grid rule can be read.
     */
    labGrid(n: number, again: () => void): { rows: number[]; tiles: string[]; layout: string } {
      labAgain = again;
      labTiles.splice(0).forEach((tile) => tile.remove());
      for (let i = 1; i <= n; i++) {
        const tile = el('div', { class: 'cam-tile lab', 'data-person': `lab|${i}` }, el('span', { class: 'cam-name' }, `Lab ${i}`));
        tile.style.background = `linear-gradient(160deg, hsl(${(i * 47) % 360} 55% 42%), hsl(${(i * 47 + 40) % 360} 50% 22%))`;
        labTiles.push(tile);
      }
      again();
      apply();
      return { rows: rowsNow, tiles: tilesNow().map((tile) => `${tile.offsetWidth}×${tile.offsetHeight}`), layout: isFree() ? 'free' : 'group' };
    },
    /**
     * Test Lab `cam.layout` (CAM4): `n` drawn cameras as a grid, a strip or with the first one pinned, the window
     * optionally pulled to `size` (as if from its corner, then hugging its cameras); returns how much of the window is
     * camera.
     */
    labLayout(
      n: number,
      how: 'grid' | 'strip' | 'pin',
      size: { w: number; h: number } | null,
      again: () => void,
    ): { fill: number; rows: number[]; window: string; layout: string } {
      if (layout === 'free') {
        layout = 'group';
        save(LAYOUT_KEY, layout);
      }
      if (folded) setFolded(false);
      if (strip !== (how === 'strip')) setStrip(how === 'strip');
      this.labGrid(n, again);
      if (how === 'pin' && labTiles[0]) tileTool(labTiles[0], 'pin');
      if (size && mode() !== 'card') {
        const c = container();
        box.classList.add('sized');
        box.style.width = `${Math.round(Math.min(Math.max(size.w, MIN_WIDTH), c.w * MAX_SHARE))}px`;
        box.style.height = `${Math.round(Math.min(Math.max(size.h, MIN_HEIGHT), c.h * MAX_SHARE))}px`;
        layoutGrid();
        hug({ right: false, bottom: false });
        remember(box, 'size');
        apply();
      }
      return { ...this.labFill(), layout: isFree() ? 'free' : strip ? 'strip' : how === 'pin' ? 'pin' : 'grid' };
    },
    /** How much of the one window is camera right now (Test Lab, harness). */
    labFill(): { fill: number; rows: number[]; window: string } {
      const area = tilesNow().reduce((sum, tile) => sum + tile.offsetWidth * tile.offsetHeight, 0);
      const fill = box.offsetWidth * box.offsetHeight ? area / (box.offsetWidth * box.offsetHeight) : 0;
      return { fill: Math.round(fill * 1000) / 1000, rows: rowsNow, window: `${box.offsetWidth}×${box.offsetHeight}` };
    },
    /** Test Lab: fold the window to its title strip, as "−" does. */
    fold: () => setFolded(true),
    /** Is the window folded to its title strip (Test Lab)? */
    isFolded: () => folded && mode() !== 'card',
    /** Does every camera have its own window right now (person menu: size presets instead of "show big")? */
    isFree,
    /** Person menu: small / medium / large for that person's tile (its place stays). */
    setSize(person: string, size: CamSize): void {
      const at = where();
      const prev = tileSpots[at].get(person) ?? {};
      const spot: TileSpot = { w: SIZES[size][at] };
      if (prev.x !== undefined && prev.y !== undefined) {
        spot.x = prev.x;
        spot.y = prev.y;
      }
      setTileSpot(person, spot);
      apply();
      opts.onMove();
    },
    /** The size preset closest to that person's tile (to mark it in the menu). */
    sizeOf(person: string): CamSize {
      const at = where();
      const w = tileSpots[at].get(person)?.w ?? TILE_W[at];
      let best: CamSize = 'medium';
      for (const size of ['small', 'medium', 'large'] as const) {
        if (Math.abs(SIZES[size][at] - w) < Math.abs(SIZES[best][at] - w)) best = size;
      }
      return best;
    },
  };
}
