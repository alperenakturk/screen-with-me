import { camFill, camNaturalHeight, type CamFill } from '@swm/shared/cam-grid';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import type { CamFrame } from './cam-frame.ts';
import type { CallPerson, CallControls, CamPip } from './cam-pip.ts';
import { loadChunk } from './lazy.ts';
import { setIcon } from './icons.ts';
import { menuKeys } from './menu-keys.ts';

/** A saved place and size, as a share of the container (window or video), so it survives size changes. */
interface Spot {
  x: number;
  y: number;
  w: number;
  /** Height as a share of the container, once the person has resized it (0.9.85: both directions). */
  h?: number;
}

/**
 * Default sizes (shares of the container's width). The default place is worked out from the video (card NP1, owner's
 * C2, like Meet): its bottom-left corner, above the video's own controls (`PLAYER_BAR`), until the person moves it.
 */
const NORMAL_DEFAULT: Spot = { x: 0, y: 0, w: 0.2 };
const FS_DEFAULT: Spot = { x: 0, y: 0, w: 0.26 };
/** Room left free under a default camera window for the player's own bar (YouTube's is ≈ 48 px plus its seek line). */
const PLAYER_BAR = 72;
/**
 * The window keeps its cameras side by side (owner, 0.9.93.2: in fullscreen it was narrow and stacked them), but a
 * fresh one is never more than this share of its container.
 */
const ROW_MAX_SHARE = 0.5;
/** CAM4: a fresh window's width for 1, 2, 3 … cameras (share of the page's width; fullscreen a bit more). */
const DEFAULT_SHARE = [0.2, 0.3, 0.36, 0.3, 0.36, 0.36, 0.4, 0.4];
const MIN_WIDTH = 140;
const MIN_HEIGHT = 110;
/** A window may grow to at most this share of its container (it must not cover the whole video). */
const MAX_SHARE = 0.7;
const MIN_TILE_H = 72;
/** Space between tiles (CAM4: 4 px, like Meet's thin gaps). */
const TILE_GAP = 4;
/** CAM4: the window's frame around its cameras (its padding); the title strip lies over the picture. */
const PAD = 3;
/** CAM4 strip: each camera's width in a fresh strip. */
const STRIP_TILE_W = 128;
/**
 * CAM4: a tile may be any shape from square to 16:9 and the picture is cropped to fill it (like Meet, Discord, Zoom);
 * our cameras are 4:3, so at most a quarter of the picture's edge is cut, the face kept (room.css `object-position`).
 */
const MIN_RATIO = 1;
const MAX_RATIO = 16 / 9;
/** A tile's natural shape: a webcam picture. */
const TILE_RATIO = 4 / 3;
/** CAM5: my own picture in the frame's corner (like Meet's self view): a share of the frame's width, within limits. */
const SELF_SHARE = 0.2;
const SELF_MIN_W = 140;
const SELF_MAX_W = 300;
const SELF_MARGIN = 10;
/** The eight resize handles (CAM3, owner: "resize from any edge"); "se" keeps the old corner grip's class. */
const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
type Edge = (typeof EDGES)[number];
const handles = (): HTMLElement[] =>
  EDGES.map((e) => el('span', { class: e === 'se' ? 'cam-resize cam-edge' : 'cam-edge', 'data-edge': e, 'aria-hidden': 'true' }));
const EDGE = 12;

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

/**
 * The cameras (video chat) on a computer, in exactly three ways (card CAM5, owner 23 Nov 2026, "like Google Meet"):
 * 1. **In the frame** (the video's place): the others big in a grid, me small in a corner (⤢ makes me big). My video
 *    stops and unloads for me only while the cameras hold the frame (the frame slot model, `cam-frame.ts`). It is the
 *    default when cameras come on and no video is playing.
 * 2. **Fullscreen**: the same, filling the screen (the camera bar's ⛶; leaving fullscreen keeps them in the frame).
 * 3. **In a window**: one framed window over the page (or over the fullscreen video), dragged and resized from any edge.
 * The bar shows only: 📷 my camera, put in / take out of the frame, ⛶ fullscreen and ⋯ (the grid / strip, minimize,
 * reset, me big or small, pop out, hidden cameras). CAM9c: a click on a camera (or its own ⋯ beside its name) opens
 * that camera's menu: 📌 pin, ⤢ me big, 🔇 mute for me, 🙈 hide for me; 👁 N brings hidden ones back. The
 * tiles are always the same elements: moving them never rebuilds the picture; moved videos are played again. In the
 * room view on the film page (shell) the window is an island (`data-island`): visible over the hole; there is no frame
 * there (the film page's video is the frame).
 */
export function createCamWindow(opts: {
  box: HTMLElement;
  theater: HTMLElement;
  wrap: HTMLElement;
  onMove: () => void;
  /** CAM9c: "Hide for me" in a camera's own menu (CAM5's click-to-hide moved there). */
  onTileHide?: (tile: HTMLElement) => void;
  /** CAM9c: "Mute for me" in a camera's own menu: null = not offered (me, or someone not heard here). */
  tileSound?: { muted: (tile: HTMLElement) => boolean | null; toggle: (tile: HTMLElement) => void };
  /** "👁 N": show the cameras I hid again. */
  onShowHidden?: () => void;
  /** A tile's own 📌 (pin for me) was pressed. */
  onTileTool?: (tile: HTMLElement, tool: 'pin') => void;
  /** CAM5: my camera on / off from the bar (presses the card's 📷). */
  camera?: { on: () => boolean; press: () => void; shown: () => boolean };
  /** CAM5: the frame (the video's place), through the frame slot model. */
  frame?: CamFrame;
  /** Can the cameras go into the frame here (not on the film page, not on a phone)? */
  canFrame?: () => boolean;
  /** CAM9f: the film page (a computer): 🖼 stays on the bar there and explains that the frame is the room view's only. */
  filmPage?: () => boolean;
  /** CAM8: does my frame hold a video, a game or a stream (cameras then open in a free window beside it)? */
  frameBusy?: () => boolean;
  /** CAM6: what the window must not cover when it leaves the frame (the "Join in" button), if it shows. */
  avoid?: () => HTMLElement | null;
  /** CAM12: the call window's people and my mic (voice.ts); `active` = I am in voice. */
  call?: { active: () => boolean; people: () => CallPerson[]; mic: () => { shown: boolean; on: boolean }; pressMic: () => void; fullscreen: () => void };
}) {
  const { box, theater, wrap } = opts;

  const grid = el('div', { class: 'cam-grid' });
  const title = el('span', { class: 'cam-bar-title' });
  const foldButton = el('button', { type: 'button', class: 'cam-btn cam-fold' }, '＋');
  const hiddenButton = el('button', { type: 'button', class: 'cam-btn cam-hidden-btn' });
  const camButton = el('button', { type: 'button', class: 'cam-btn cam-mine' });
  // CAM13 (owner, 30 Nov 2026: "people can't find them"): the place buttons are bigger and show their name beside the
  // icon on hover / keyboard focus (`.cam-btn-label`).
  const frameLabel = el('span', { class: 'cam-btn-label', 'aria-hidden': 'true' });
  const fsLabel = el('span', { class: 'cam-btn-label', 'aria-hidden': 'true' });
  const frameButton = el('button', { type: 'button', class: 'cam-btn cam-frame-btn' }, frameLabel);
  const fsButton = el('button', { type: 'button', class: 'cam-btn cam-fs-btn' }, fsLabel);
  const moreButton = el('button', { type: 'button', class: 'cam-btn cam-more', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, '⋯');
  const menu = el('div', { class: 'cam-menu', role: 'menu', hidden: '' });
  /** CAM9f: a short plain notice under the bar (e.g. 🖼 pressed on the film page). */
  const notice = el('div', { class: 'cam-notice', role: 'status', hidden: '' });
  /** CAM9c: one camera's own menu (pin, me big, mute for me, hide for me), opened from that tile. */
  const tileMenu = el('div', { class: 'cam-menu cam-tile-menu', role: 'menu', hidden: '' });
  const bar = el(
    'div',
    { class: 'cam-bar' },
    el('span', { class: 'cam-grip', 'aria-hidden': 'true' }, '⠿'),
    title,
    hiddenButton,
    camButton,
    frameButton,
    fsButton,
    moreButton,
    foldButton,
  );
  /** The window's eight resize handles (the "se" one is the old `.cam-resize` corner grip). */
  const edges = handles();
  box.replaceChildren(bar, grid, menu, tileMenu, notice, ...edges);
  /** Test Lab: drawn cameras that fill the grid with no one in voice. */
  const labTiles: HTMLElement[] = [];

  let folded = load('opt:camFolded') === '1';
  /** CAM4: the window as a strip (one row, or a column when it stands up). */
  let strip = load('opt:camStrip') === '1';
  /** CAM5: in the frame, my own picture is as big as the others instead of in the corner. */
  let selfBig = load('opt:camSelfBig') === '1';
  /** CAM5: the cameras hold the frame (the video's place). */
  let inFrame = false;
  /** A saved place, or null: the default place (bottom left of the video). A reset saves 'null'. */
  const savedSpot = (key: string, fallback: Spot): Spot | null => (load(key) && load(key) !== 'null' ? readSpot(key, fallback) : null);
  let spots = { normal: savedSpot('camFloat:spot', NORMAL_DEFAULT), fs: savedSpot('camFloat:fsSpot', FS_DEFAULT) };
  let count = 0;
  let hiddenCount = 0;

  const isFs = () => theater.matches(':fullscreen, .fake-fs');
  const mode = (): 'frame' | 'fs' | 'float' => (inFrame ? 'frame' : isFs() ? 'fs' : 'float');
  /** Size of what the window lives in: the page, or the video box in fullscreen. */
  const container = () => (mode() === 'float' ? { w: innerWidth, h: innerHeight } : { w: wrap.clientWidth, h: wrap.clientHeight });
  const tilesNow = () => [...grid.children] as HTMLElement[];
  const frameAllowed = () => !!opts.frame && (opts.canFrame?.() ?? true);
  /** CAM9f: 🖼 shows on the film page too, where pressing it only explains (Test Lab: `filmTry` acts as the film page). */
  let filmTry = false;
  const onFilmPage = () => filmTry || (!frameAllowed() && (opts.filmPage?.() ?? false));
  let noticeTimer: ReturnType<typeof setTimeout> | null = null;
  function showNotice(text: string): void {
    notice.textContent = text;
    notice.hidden = false;
    if (noticeTimer !== null) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      noticeTimer = null;
      notice.hidden = true;
      opts.onMove();
    }, 4000);
    opts.onMove();
  }
  // CAM5 bug c → CAM12: the call window (Document Picture-in-Picture), a lazy chunk (`cam-pip.ts`) loaded on first use.
  let pipNow: CamPip | null = null;
  const pipSupported = 'documentPictureInPicture' in window;
  /** Card ALT4: told when the window opens or closes, or the friends' cameras change (room note, film tab button). */
  let pipListener: () => void = () => {};
  const inCall = () => opts.call?.active() ?? false;
  /** CAM12: everyone in voice (voice.ts), plus the Test Lab's drawn cameras. */
  const pipPeople = (): CallPerson[] => [
    ...(opts.call?.people() ?? []),
    ...tilesNow()
      .filter((tile) => tile.classList.contains('lab'))
      .map((tile) => ({ key: tile.dataset.person ?? '', name: tile.querySelector('.cam-name')?.textContent ?? '', me: tile.classList.contains('mine'), speaking: tile.classList.contains('speaking'), mic: true, stream: null, paint: tile.style.background })),
  ];
  const pipControls: CallControls = {
    mic: () => opts.call?.mic() ?? { shown: false, on: false },
    pressMic: () => opts.call?.pressMic(),
    cam: () => ({ shown: (opts.camera?.shown() ?? false) && inCall(), on: opts.camera?.on() ?? false }),
    pressCam: () => opts.camera?.press(),
    place: () => (count > 0 && frameAllowed() ? (inFrame ? 'frame' : 'free') : null),
    toFrame: () => setFrame(true),
    toFree: () => setFrame(false),
    fullscreen: () => (count > 0 && frameAllowed() ? camsFullscreen() : opts.call?.fullscreen()),
  };
  const makePip = (mod: typeof import('./cam-pip.ts') | null) => (pipNow ??= mod?.camPip(pipPeople, pipControls, () => pipListener()) ?? null);
  const pip = {
    supported: pipSupported,
    async open(): Promise<boolean> {
      // The lazy chunk must not cost the click its user activation: it is preloaded (`warm`) while I am in voice.
      makePip(pipNow ? null : await loadChunk(() => import('./cam-pip.ts')));
      return (await pipNow?.open()) ?? false;
    },
    /** Load the chunk ahead, so a click (or Chrome's automatic call) opens the window at once. */
    warm(): void {
      if (pipSupported && !pipNow) void loadChunk(() => import('./cam-pip.ts')).then(makePip);
    },
    lab: (click?: string) => pipNow?.lab(click) ?? null,
    /** CAM12: Chrome opens the window by itself when I switch tabs (in voice, and the setting allows it). */
    auto: () => pipAuto,
    refresh: () => pipNow?.refresh(),
    isOpen: () => pipNow?.isOpen() ?? false,
    count: () => pipNow?.count() ?? 0,
    layout: () => pipNow?.layout() ?? 'none',
    close: () => pipNow?.close(),
    /** Card ALT4: the friends' cameras I see now (my own tile not counted). */
    friends: () => tilesNow().filter((tile) => !tile.classList.contains('mine')).length,
    onChange(listener: () => void): void {
      pipListener = listener;
    },
  };
  /**
   * Chrome 120+ opens it by itself when I switch tabs during a call (automatic picture-in-picture for video calls).
   * CAM12 (owner, 30 Nov 2026): whenever I am in voice, cameras or not, unless Settings → "Open the call window when I
   * switch tabs" (`opt:callPip`) is off.
   */
  let pipAuto = false;
  function syncCall(): void {
    const on = inCall() || count > 0;
    autoPip(on && load('opt:callPip') !== '0');
    // Card ALT4 → CAM12: the window lives as long as the call (it closes when I leave voice).
    if (on) pip.warm();
    else if (pip.isOpen()) pip.close();
    pip.refresh();
    pipListener();
  }
  addEventListener('swm-callpip', syncCall);
  function autoPip(on: boolean): void {
    if (on === pipAuto || !pipSupported || !('mediaSession' in navigator)) return;
    pipAuto = on;
    try {
      // Not in TypeScript's list of actions yet.
      navigator.mediaSession.setActionHandler('enterpictureinpicture' as MediaSessionAction, on ? () => void pip.open() : null);
    } catch {
      // An older browser doesn't know the action: the ⋯ menu's "Pop out" still works.
    }
  }

  const set = (button: HTMLElement, text: string) => {
    button.title = text;
    button.setAttribute('aria-label', text);
  };
  function labels(): void {
    title.textContent = String(count);
    setIcon(title, 'cam');
    title.title = t('cam.title');
    foldButton.hidden = !folded || inFrame;
    set(foldButton, t('cam.expand'));
    hiddenButton.hidden = hiddenCount === 0;
    hiddenButton.textContent = `👁 ${hiddenCount}`;
    set(hiddenButton, t('cam.showHidden', { n: hiddenCount }));
    const camOn = opts.camera?.on() ?? false;
    camButton.hidden = !(opts.camera?.shown() ?? false);
    setIcon(camButton, camOn ? 'cam' : 'cam-off');
    camButton.classList.toggle('off', !camOn);
    set(camButton, t(camOn ? 'voice.camOff' : 'voice.camOn'));
    frameButton.hidden = !frameAllowed() && !onFilmPage();
    setIcon(frameButton, inFrame ? 'place-float' : 'place-stage');
    set(frameButton, t(inFrame ? 'cam.outFrame' : 'cam.inFrame'));
    frameButton.setAttribute('aria-pressed', String(inFrame));
    frameLabel.textContent = t(inFrame ? 'cam.placeFree' : 'cam.placeFrame');
    fsButton.hidden = !frameAllowed();
    const fsOn = inFrame && isFs();
    setIcon(fsButton, fsOn ? 'fs-exit' : 'fs-enter');
    set(fsButton, t(fsOn ? 'cam.exitFullscreen' : 'cam.fullscreen'));
    fsLabel.textContent = t(fsOn ? 'cam.placeFsExit' : 'cam.placeFs');
    set(moreButton, t('cam.more'));
    for (const tile of tilesNow()) toolLabels(tile);
  }

  /**
   * CAM9c + CAM9d (owner, 23 Nov 2026): a tile's only control is its own ⋮ (vertical, unlike the bar's ⋯ for all cameras), at its bottom left beside the name (my
   * corner tile in the frame lies over the others' bottom right, where their 📌 used to be, so the icons clashed). It
   * opens the tile's menu; a pinned tile also shows a 📌 mark there.
   */
  function tools(tile: HTMLElement): void {
    if (tile.querySelector(':scope > .cam-tile-tools')) return;
    const more = el('button', { type: 'button', class: 'cam-btn cam-tile-more', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, '⋮');
    const mark = el('span', { class: 'cam-tile-pinmark', 'aria-hidden': 'true' }, '📌');
    tile.append(el('span', { class: 'cam-tile-tools' }, more, mark));
    toolLabels(tile);
  }
  function toolLabels(tile: HTMLElement): void {
    const more = tile.querySelector<HTMLElement>(':scope > .cam-tile-tools .cam-tile-more');
    if (!more) return;
    const name = tile.querySelector('.cam-name')?.textContent?.trim() ?? '';
    set(more, name ? t('cam.tileOptionsFor', { name }) : t('cam.tileOptions'));
    more.setAttribute('aria-expanded', String(!tileMenu.hidden && menuTile === tile));
    tile.title = t('cam.tileOptions');
  }

  /** Where the video sits on the page (the default window goes to its bottom-left corner). */
  function area(c: { w: number; h: number }): { top: number; right: number; bottom: number; left: number } {
    // With the rail on the right the default place stays left of it.
    const docked = theater.classList.contains('dock-mode') ? theater.querySelector<HTMLElement>('#fs-dock')?.getBoundingClientRect() : undefined;
    const dock = docked && docked.width > 0 ? docked : undefined;
    if (mode() !== 'float') {
      const right = dock ? dock.left - wrap.getBoundingClientRect().left - 8 : c.w;
      return { top: 0, right: Math.min(c.w, right), bottom: c.h, left: 0 };
    }
    const r = wrap.getBoundingClientRect();
    return r.width > 200 && r.height > 120
      ? { top: Math.max(0, r.top), right: Math.min(c.w, dock ? dock.left - 8 : r.right), bottom: Math.min(c.h, r.bottom), left: Math.max(0, r.left) }
      : { top: 0, right: c.w, bottom: c.h, left: 0 };
  }

  /** The tiles' rows right now (Test Lab, harness). */
  let rowsNow: number[] = [];
  /** CAM4: the space the tiles really use inside the grid (the window hugs it). */
  let usedNow = { w: 0, h: 0 };
  /** CAM5: my picture in the frame's corner right now (Test Lab, harness). */
  let cornerNow: HTMLElement | null = null;
  /** CAM4: the window's frame (padding + border) on each axis. */
  const frameW = () => box.offsetWidth - grid.clientWidth;
  const frameH = () => box.offsetHeight - grid.offsetHeight;
  /** A strip that stands up (the window is taller than wide) is one column. */
  const stripRows = (n: number, w: number, h: number) => (strip && !inFrame ? (h > w * 1.2 ? n : 1) : undefined);
  const put = (tile: HTMLElement, b: { x: number; y: number; w: number; h: number }) => {
    tile.style.left = `${Math.round(b.x)}px`;
    tile.style.top = `${Math.round(b.y)}px`;
    tile.style.width = `${Math.round(b.w)}px`;
    tile.style.height = `${Math.round(b.h)}px`;
  };
  /**
   * CAM3 + CAM4 + CAM5 + CAM10: the tiles. Every tile has the same size (CAM10, like Meet / Zoom: a shorter last row
   * is centred); tiles flex from square to 16:9 and the picture is cropped to fill them (`camFill`). With no set height the window is as tall as its rows of 4:3 tiles
   * (`camNaturalHeight`). A pinned camera takes ¾ (the others share the rest). In a strip they are one row (a column
   * when the window stands up). In the frame with two cameras the friend fills it and my own picture sits small in the
   * bottom-right corner, over them (unless ⤢ made me big, or I'm pinned); from three cameras I'm a tile like everyone.
   */
  function layoutGrid(): void {
    let tiles = tilesNow();
    const width = grid.clientWidth;
    cornerNow = null;
    for (const tile of tiles) tile.classList.remove('corner');
    if (!tiles.length || width <= 0 || (folded && !inFrame)) {
      rowsNow = [];
      usedNow = { w: 0, h: 0 };
      if (!inFrame) grid.style.height = '';
      return;
    }
    const sized = inFrame || box.classList.contains('sized');
    const c = container();
    const maxH = Math.max(MIN_TILE_H, c.h * MAX_SHARE - 2 * PAD);
    let height = inFrame ? grid.clientHeight : sized ? Math.max(MIN_TILE_H, box.clientHeight - 2 * PAD) : 0;
    const mine = tiles.find((tile) => tile.classList.contains('mine'));
    if (inFrame && mine && !selfBig && tiles.length === 2 && !mine.classList.contains('pinned')) {
      // Like Meet: me small in the corner, over the others.
      cornerNow = mine;
      tiles = tiles.filter((tile) => tile !== mine);
      const w = Math.round(Math.min(Math.max(width * SELF_SHARE, SELF_MIN_W), SELF_MAX_W, width / 2));
      const h = Math.round(w / TILE_RATIO);
      mine.classList.add('corner');
      put(mine, { x: width - w - SELF_MARGIN, y: height - h - SELF_MARGIN, w, h });
    }
    const pinned = tiles.length > 1 && !(strip && !inFrame) ? tiles.find((tile) => tile.classList.contains('pinned')) : undefined;
    const fillOpts = { gap: TILE_GAP, ratio: TILE_RATIO, minRatio: MIN_RATIO, maxRatio: MAX_RATIO };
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
      // Both parts side by side (or one above the other), the pair centred.
      const pairW = side ? main.usedW + TILE_GAP + rest.usedW : Math.max(main.usedW, rest.usedW);
      const pairH = side ? Math.max(main.usedH, rest.usedH) : main.usedH + TILE_GAP + rest.usedH;
      const ox = (width - pairW) / 2;
      const oy = (height - pairH) / 2;
      const shift = (out: CamFill, w: number, h: number, x: number, y: number) =>
        out.boxes.map((b) => ({ ...b, x: b.x - (w - out.usedW) / 2 + x, y: b.y - (h - out.usedH) / 2 + y }));
      put(pinned, shift(main, mainW, mainH, side ? ox : (width - main.usedW) / 2, side ? (height - main.usedH) / 2 : oy)[0]!);
      shift(rest, stripW, stripH, side ? ox + main.usedW + TILE_GAP : (width - rest.usedW) / 2, side ? (height - rest.usedH) / 2 : oy + main.usedH + TILE_GAP).forEach((b, i) => put(others[i]!, b));
      if (!inFrame) grid.style.height = `${Math.round(height)}px`;
      usedNow = { w: pairW, h: pairH };
      rowsNow = [1, ...rest.rows];
      return;
    }
    const rowCount = stripRows(tiles.length, width, sized ? height : 0);
    // A row of cameras only while each is at least ~9 % of the page wide (else they stack: 4 = 2 × 2).
    if (!sized) height = camNaturalHeight(tiles.length, width, maxH, { ...fillOpts, rowCount, minTileW: Math.max(120, c.w * 0.09) });
    const out = camFill(tiles.length, width, height, { ...fillOpts, rowCount });
    out.boxes.forEach((b, i) => put(tiles[i]!, b));
    if (!inFrame) grid.style.height = `${Math.round(height)}px`;
    usedNow = { w: out.usedW, h: out.usedH };
    rowsNow = out.rows;
  }

  /**
   * CAM4: the window hugs its cameras (no band of background left): it shrinks to the space the tiles use. `anchor`
   * says which edges stay put: the ones opposite the pulled handle, or (a camera came or went) the ones nearer the
   * container's edges.
   */
  function hug(anchor: { right: boolean; bottom: boolean }): void {
    if (inFrame || !box.classList.contains('sized') || !usedNow.w) return;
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

  /** Places the window by its saved shares inside the container (in the frame: the tiles in the video's place). */
  function apply(): void {
    // A redraw while the window is being pulled (a voice level, a new tile) must not put it back (CAM3).
    if (drag) return;
    const m = mode();
    if (m === 'frame') {
      box.style.left = box.style.top = box.style.width = box.style.height = '';
      // The rail beside the video stays usable (mic, camera, chat, games): the cameras end left of it.
      const dock = theater.classList.contains('dock-mode') ? theater.querySelector<HTMLElement>('#fs-dock')?.getBoundingClientRect() : undefined;
      const w = wrap.getBoundingClientRect();
      box.style.right = dock && dock.width > 0 && dock.left < w.right && dock.left > w.left ? `${Math.round(w.right - dock.left)}px` : '';
      box.classList.remove('sized');
      grid.style.height = '';
      layoutGrid();
      pip.refresh();
      return;
    }
    box.style.right = '';
    const c = container();
    const saved = m === 'fs' ? spots.fs : spots.normal;
    const spot = saved ?? (m === 'fs' ? FS_DEFAULT : NORMAL_DEFAULT);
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
    pip.refresh();
  }

  /** Tools and marks on the tiles (they come and go with the people in voice). */
  function markTiles(): void {
    const tiles = tilesNow();
    for (const tile of tiles) {
      tools(tile);
      // CAM5 bug c: the browser's own picture-in-picture would take this one camera only; ours shows them all.
      const video = tile.querySelector('video');
      if (video) video.disablePictureInPicture = true;
    }
    // A pinned camera (the class marks it for the Test Lab and the harness; `layoutGrid` places it).
    grid.classList.toggle('spotlight', tiles.length > 1 && tiles.some((tile) => tile.classList.contains('pinned')));
  }

  /** Moves the box between the page, the video and the frame; moved videos pause, so they are played again. */
  function place(): void {
    const m = mode();
    const parent = m === 'float' ? document.body : wrap;
    if (box.parentNode !== parent) {
      parent.appendChild(box);
      for (const video of box.querySelectorAll('video')) void video.play().catch(() => {});
    }
    box.hidden = count === 0 && hiddenCount === 0;
    box.classList.add('floating');
    box.classList.toggle('in-fs', m === 'fs');
    box.classList.toggle('in-frame', m === 'frame');
    box.classList.toggle('folded', folded && m !== 'frame');
    box.classList.toggle('strip', strip && m !== 'frame');
    // In the shell the window may lie over the hole (inside the video it is an island anyway).
    box.toggleAttribute('data-island', m === 'float');
    markTiles();
    labels();
    apply();
    opts.onMove();
  }

  function remember(): void {
    const m = mode();
    if (m === 'frame') return;
    const c = container();
    const prev = (m === 'fs' ? spots.fs : spots.normal) ?? (m === 'fs' ? FS_DEFAULT : NORMAL_DEFAULT);
    // While folded only the place changes (the width comes back when opened).
    const spot: Spot = { x: box.offsetLeft / c.w, y: box.offsetTop / c.h, w: folded ? prev.w : box.offsetWidth / c.w };
    const h = folded ? prev.h : box.style.height ? box.offsetHeight / c.h : prev.h;
    if (h !== undefined) spot.h = h;
    if (m === 'fs') spots = { ...spots, fs: spot };
    else spots = { ...spots, normal: spot };
    save(m === 'fs' ? 'camFloat:fsSpot' : 'camFloat:spot', JSON.stringify(spot));
  }

  // ---- CAM5: in and out of the frame ----
  /** Put the cameras in the frame (the frame slot model stops my video for me) or take them out into the window. */
  function setFrame(on: boolean): void {
    if (on === inFrame) return;
    if (on) {
      if (!frameAllowed() || !opts.frame!.claim()) return;
      inFrame = true;
    } else {
      inFrame = false;
      opts.frame?.release();
      // Cameras out of the frame while it is fullscreen: the fullscreen was theirs, leave it.
      if (document.fullscreenElement === theater) void document.exitFullscreen().catch(() => {});
    }
    closeMenu();
    place();
    if (!on) keepClear(opts.avoid?.());
  }
  /**
   * CAM6: the window just left the frame, whose "Join in?" now shows: the window must not cover that button (its saved
   * spot often lies over the video's middle). It moves above the button, or below it when there is no room above.
   */
  function keepClear(target: HTMLElement | null | undefined): void {
    if (!target || box.hidden || mode() !== 'float') return;
    const b = box.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    if (!t.width || b.right <= t.left || b.left >= t.right || b.bottom <= t.top || b.top >= t.bottom) return;
    const gap = 8;
    const above = t.top - gap - b.height;
    const below = t.bottom + gap;
    const top = above >= gap ? above : below + b.height <= innerHeight - gap ? below : null;
    if (top === null) return;
    box.style.top = `${Math.round(top)}px`;
    remember();
    opts.onMove();
  }
  opts.frame?.onLost(() => {
    if (!inFrame) return;
    inFrame = false;
    place();
  });
  /**
   * Cameras came on with none before. CAM8 (owner, 23 Nov 2026): into the frame only when it is empty for me (no video,
   * game or stream; CAM9b: no game open in its free window either); otherwise a free window beside the video, off the picture and the rail, so my video keeps playing.
   */
  function arrive(): void {
    if (inFrame) return;
    if (frameAllowed() && !(opts.frameBusy?.() ?? false)) {
      setFrame(true);
      return;
    }
    if (mode() === 'float') requestAnimationFrame(offVideo);
  }
  /**
   * CAM8: the window over the video (its saved spot, or the default corner) moves beside it (CAM9b: off an open game's
   * free window too): the column right of the
   * video and its rail (over the side panel), else the strip below, left or above it, shrunk to fit if it must. With no
   * room beside the video (cinema mode on a small screen) it keeps its place. The new place is remembered.
   */
  function offVideo(): void {
    if (box.hidden || mode() !== 'float' || drag) return;
    const v = wrap.getBoundingClientRect();
    if (v.width < 2 || v.height < 2) return;
    const dockRect = theater.querySelector<HTMLElement>('#fs-dock')?.getBoundingClientRect();
    const dock = dockRect && dockRect.width > 0 && dockRect.height > 0 ? dockRect : null;
    const video = { left: v.left, top: v.top, right: Math.max(v.right, dock?.right ?? 0), bottom: Math.max(v.bottom, dock?.bottom ?? 0) };
    const b = box.getBoundingClientRect();
    // CAM9b: an open game's free window is not covered either.
    const gameRect = document.querySelector<HTMLElement>('#game-stage:not([hidden])')?.getBoundingClientRect();
    const game = gameRect && gameRect.width > 1 && gameRect.height > 1 ? gameRect : null;
    const hits = (r: { left: number; top: number; right: number; bottom: number } | null, x: { left: number; top: number; right: number; bottom: number }) =>
      !!r && x.right > r.left && x.left < r.right && x.bottom > r.top && x.top < r.bottom;
    if (!hits(video, b) && !hits(game, b)) return;
    const top0 = Math.max(0, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
    const ratio = b.height / Math.max(1, b.width);
    const gap = 8;
    // The column right of the video: down at its foot, just above the chat's message box, so the Together card's buttons
    // (Join voice …) at its top stay free.
    const form = document.getElementById('chat-form')?.getBoundingClientRect();
    const foot = form && form.height > 1 && form.left >= video.right ? form.top - gap : innerHeight - gap;
    // Docked to the side panel's width when it is the column right of the video (no hanging past its edges).
    const panel = document.querySelector<HTMLElement>('.room .side')?.getBoundingClientRect();
    const docked = panel && panel.width > 1 && panel.left >= video.right - 1;
    const spaces = [
      { left: docked ? panel.left : video.right + gap, top: Math.max(top0, video.top), right: docked ? panel.right : innerWidth - gap, bottom: foot, foot: true },
      // Below the video (an upright tablet): at the chat's foot too, above its message box.
      form && form.height > 1 && form.top > video.bottom
        ? { left: Math.max(gap, form.left), top: video.bottom + gap, right: innerWidth - gap, bottom: form.top - gap, foot: true }
        : { left: Math.max(gap, v.left), top: video.bottom + gap, right: innerWidth - gap, bottom: innerHeight - gap },
      { left: gap, top: Math.max(top0, video.top), right: video.left - gap, bottom: innerHeight - gap },
      { left: gap, top: top0 + gap, right: innerWidth - gap, bottom: video.top - gap },
    ];
    for (const s of spaces) {
      const w = Math.min(b.width, s.right - s.left, (s.bottom - s.top) / ratio);
      if (w < MIN_WIDTH) continue;
      box.style.width = `${Math.floor(w)}px`;
      if (box.classList.contains('sized')) box.style.height = `${Math.floor(w * ratio)}px`;
      layoutGrid();
      if (box.offsetHeight > s.bottom - s.top + 1) continue;
      const left = Math.round(s.left);
      const top = Math.round('foot' in s ? s.bottom - box.offsetHeight : s.top);
      if (hits(game, { left, top, right: left + box.offsetWidth, bottom: top + box.offsetHeight })) continue;
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
      remember();
      opts.onMove();
      return;
    }
    // No room beside it: back to the size it had.
    box.style.width = `${b.width}px`;
    if (box.classList.contains('sized')) box.style.height = `${b.height}px`;
    layoutGrid();
  }
  frameButton.addEventListener('click', () => {
    // CAM9f (owner, 23 Nov 2026): on the film page the film is the frame; the cameras stay in their window.
    if (onFilmPage() && !inFrame) return showNotice(t('cam.frameRoomOnly'));
    setFrame(!inFrame);
  });
  // ⛶: the cameras fill the screen (in the frame, the room's fullscreen); again: back to the frame.
  function camsFullscreen(): void {
    if (inFrame && isFs()) {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      return;
    }
    setFrame(true);
    if (inFrame && !isFs()) void theater.requestFullscreen?.().catch(() => {});
  }
  fsButton.addEventListener('click', camsFullscreen);
  camButton.addEventListener('click', () => opts.camera?.press());

  // ---- ⋯: every other choice in one menu (like Meet / Discord) ----
  function closeMenu(): void {
    if (menu.hidden) return;
    menu.hidden = true;
    moreButton.setAttribute('aria-expanded', 'false');
    opts.onMove();
  }
  function openMenu(): void {
    const items: HTMLElement[] = [];
    const item = (text: string, run: () => void, cls: string) => {
      const b = el('button', { type: 'button', role: 'menuitem', class: `cam-menu-item ${cls}` }, text);
      b.addEventListener('click', () => {
        closeMenu();
        run();
      });
      items.push(b);
    };
    if (inFrame) {
      if (tilesNow().some((tile) => tile.classList.contains('mine')) && count === 2) item(`⤢ ${t(selfBig ? 'cam.selfSmall' : 'cam.selfBig')}`, () => setSelfBig(!selfBig), 'cam-menu-self');
    } else {
      item(strip ? `⊞ ${t('cam.unstrip')}` : `▭ ${t('cam.strip')}`, () => setStrip(!strip), 'cam-menu-strip');
      item(`− ${t('cam.collapse')}`, () => setFolded(true), 'cam-menu-fold');
      item(`↺ ${t('cam.reset')}`, resetSpot, 'cam-menu-reset');
    }
    if (pip.supported) item(`⧉ ${t('cam.pip')}`, () => void pip.open(), 'cam-menu-pip');
    if (hiddenCount) item(`👁 ${t('cam.showHidden', { n: hiddenCount })}`, showHidden, 'cam-menu-hidden');
    menu.replaceChildren(...items);
    menu.hidden = false;
    moreButton.setAttribute('aria-expanded', 'true');
    menu.querySelector<HTMLElement>('button')?.focus();
    opts.onMove();
  }
  moreButton.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  addEventListener('pointerdown', (event) => {
    if (!menu.hidden && !menu.contains(event.target as Node) && event.target !== moreButton) closeMenu();
    const target = event.target as Element;
    if (!tileMenu.hidden && !tileMenu.contains(target) && !target.closest?.('.cam-tile')) closeTileMenu();
  });

  // ---- CAM9c: a camera's own menu ----
  /** The tile whose menu is open. */
  let menuTile: HTMLElement | null = null;
  const tileMore = (tile: HTMLElement) => tile.querySelector<HTMLElement>(':scope > .cam-tile-tools .cam-tile-more');
  const tileKeys = menuKeys(tileMenu, moreButton, () => closeTileMenu());
  function closeTileMenu(focusBack = false): void {
    if (tileMenu.hidden) return;
    const tile = menuTile;
    tileMenu.hidden = true;
    menuTile = null;
    if (tile) {
      toolLabels(tile);
      if (focusBack) tileMore(tile)?.focus();
    }
    opts.onMove();
  }
  /** Opens `tile`'s menu beside its ⋯ (kept inside the screen). */
  function openTileMenu(tile: HTMLElement): void {
    if (menuTile === tile && !tileMenu.hidden) return closeTileMenu();
    closeMenu();
    const items: HTMLElement[] = [];
    const item = (text: string, run: () => void, cls: string) => {
      const b = el('button', { type: 'button', role: 'menuitem', class: `cam-menu-item ${cls}` }, text);
      b.addEventListener('click', () => {
        closeTileMenu(true);
        run();
      });
      items.push(b);
    };
    const mine = tile.classList.contains('mine');
    const pinned = tile.classList.contains('pinned');
    // Pinning makes sense with two cameras or more, not in a strip.
    if (count >= 2 && !(strip && !inFrame)) item(`📌 ${t(pinned ? 'voice.unpin' : 'voice.pin')}`, () => tileTool(tile, 'pin'), 'cam-tile-pin');
    if (mine && inFrame && count === 2) item(`⤢ ${t(selfBig ? 'cam.selfSmall' : 'cam.selfBig')}`, () => setSelfBig(!selfBig), 'cam-tile-big');
    const muted = tile.classList.contains('lab') ? null : (opts.tileSound?.muted(tile) ?? null);
    if (muted !== null) item(muted ? `🔊 ${t('voice.unmuteFor')}` : `🔇 ${t('voice.muteFor')}`, () => opts.tileSound?.toggle(tile), 'cam-tile-mute');
    item(`🙈 ${t(mine ? 'voice.hideSelf' : 'voice.hideCam')}`, () => hideTile(tile), 'cam-tile-hide');
    tileMenu.replaceChildren(...items);
    tileMenu.hidden = false;
    menuTile = tile;
    toolLabels(tile);
    // Beside the tile's ⋯ (bottom left), above it; below or shifted when there is no room.
    const anchor = (tileMore(tile) ?? tile).getBoundingClientRect();
    const b = box.getBoundingClientRect();
    tileMenu.style.right = 'auto';
    tileMenu.style.left = `${Math.round(anchor.left - b.left)}px`;
    tileMenu.style.top = `${Math.round(anchor.top - b.top - tileMenu.offsetHeight - 4)}px`;
    const m = tileMenu.getBoundingClientRect();
    if (m.top < 4) tileMenu.style.top = `${Math.round(anchor.bottom - b.top + 4)}px`;
    if (m.right > innerWidth - 4) tileMenu.style.left = `${Math.round(innerWidth - 4 - m.width - b.left)}px`;
    if (tileMenu.getBoundingClientRect().left < 4) tileMenu.style.left = `${Math.round(4 - b.left)}px`;
    tileKeys.focusFirst();
    opts.onMove();
  }
  // Esc / Tab from the tile's menu: the focus goes back to that tile's ⋯ (menuKeys focuses the bar's ⋯ first).
  tileMenu.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || tileMenu.hidden) return;
      event.preventDefault();
      event.stopPropagation();
      closeTileMenu(true);
    },
    true,
  );
  /** "Hide for me": the Test Lab's drawn cameras are hidden here, real ones by voice.ts. */
  function hideTile(tile: HTMLElement): void {
    if (tile.classList.contains('lab')) {
      tile.dataset.labHidden = '1';
      tile.classList.remove('pinned');
      tile.remove();
      labAgain?.();
    } else opts.onTileHide?.(tile);
  }
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      event.stopPropagation();
      closeMenu();
      moreButton.focus();
    }
  });

  // ---- Dragging (from anywhere but the buttons and the edges) and resizing (any edge) the window ----
  let drag: {
    id: number;
    kind: 'move' | 'size';
    /** Which handle resizes it (CAM3: any edge or corner). */
    edge: Edge;
    x: number;
    y: number;
    left: number;
    top: number;
    width: number;
    height: number;
  } | null = null;
  /** The tile under a pointerdown and whether the pointer moved since: a still click hides it. */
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
    const target = event.target as Element;
    // CAM9c (owner: "a click hid the camera at once, confusing"): a click on a camera, or its ⋯, opens its menu.
    const more = target.closest<HTMLElement>('.cam-tile-more');
    if (more) {
      const tile = more.closest<HTMLElement>('.cam-tile');
      if (tile) openTileMenu(tile);
      return;
    }
    if (target.closest('button, .cam-menu') || !downTile || moved) return;
    if (grid.contains(downTile)) openTileMenu(downTile);
  });
  /** A tile's 📌: the Test Lab's drawn cameras are pinned here, real ones by voice.ts. */
  function tileTool(tile: HTMLElement, tool: 'pin'): void {
    if (!tile.classList.contains('lab')) {
      opts.onTileTool?.(tile, tool);
      return;
    }
    const on = !tile.classList.contains('pinned');
    for (const other of labTiles) other.classList.toggle('pinned', on && other === tile);
    labTiles.sort((a, b) => Number(b.classList.contains('pinned')) - Number(a.classList.contains('pinned')));
    grid.append(...labTiles);
    labAgain?.();
  }
  /** The Test Lab's re-render (voice.ts `renderCams`), so a drawn camera's 📌 / hide redraws like a real one's. */
  let labAgain: (() => void) | null = null;
  const labShown = () => labTiles.filter((tile) => !tile.dataset.labHidden);
  let frame = 0;
  box.addEventListener('pointerdown', (event) => {
    if (inFrame || event.button !== 0) return;
    const element = event.target as Element;
    if (element.closest('button, .cam-menu')) return;
    const edge = (element as HTMLElement).dataset?.edge as Edge | undefined;
    drag = {
      id: event.pointerId,
      kind: edge && element.classList.contains('cam-edge') ? 'size' : 'move',
      edge: edge ?? 'se',
      x: event.clientX,
      y: event.clientY,
      left: box.offsetLeft,
      top: box.offsetTop,
      width: box.offsetWidth,
      height: box.offsetHeight,
    };
    box.setPointerCapture(event.pointerId);
    box.classList.add('dragging');
    event.preventDefault();
  });
  box.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    // CAM5 bug a (owner: "a friend's camera window grows and shrinks by itself when the mouse goes near its edges"):
    // the button was let go where we never heard it (over the YouTube frame, outside the browser, the capture lost on
    // a redraw), so the next plain hover still "pulled" the window. A move with no button down ends the pull.
    if (event.buttons === 0) {
      stop(event);
      return;
    }
    const c = container();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    if (drag.kind === 'move') {
      box.style.left = `${Math.round(Math.min(Math.max(0, drag.left + dx), Math.max(0, c.w - box.offsetWidth)))}px`;
      box.style.top = `${Math.round(Math.min(Math.max(0, drag.top + dy), Math.max(0, c.h - box.offsetHeight)))}px`;
    } else {
      const r = resized(drag, dx, dy, c);
      box.style.left = `${r.left}px`;
      box.style.top = `${r.top}px`;
      box.style.width = `${r.width}px`;
      // CAM4: every handle sets the window's size (a side handle in proportion); the tiles fill it while the pointer
      // moves and the window hugs them when it lets go.
      box.style.height = `${r.height}px`;
      box.classList.add('sized');
      layoutGrid();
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
   * what the container allows.
   */
  function resized(
    d: { edge: Edge; left: number; top: number; width: number; height: number },
    dx: number,
    dy: number,
    c: { w: number; h: number },
  ): { left: number; top: number; width: number; height: number } {
    const { edge } = d;
    const west = edge.includes('w');
    const north = edge.includes('n');
    const across = edge.includes('e') || west;
    const down = north || edge.includes('s');
    const maxW = Math.min(c.w * MAX_SHARE, west ? d.left + d.width : c.w - d.left);
    const maxH = Math.min(c.h * MAX_SHARE, north ? d.top + d.height : c.h - d.top);
    let width = across ? d.width + (west ? -dx : dx) : d.width;
    let height = down ? d.height + (north ? -dy : dy) : d.height;
    if (across !== down) {
      // CAM4: a side handle resizes the window in proportion: the pulled side leads, the other follows.
      const shape = d.width / Math.max(1, d.height);
      if (across) height = width / shape;
      else width = height * shape;
      const k = Math.min(1, maxW / width, maxH / height);
      const g = Math.max(1, MIN_WIDTH / (width * k), MIN_HEIGHT / (height * k));
      width = Math.min(width * k * g, maxW);
      height = Math.min(height * k * g, maxH);
    } else {
      width = Math.min(Math.max(width, MIN_WIDTH), maxW);
      height = Math.min(Math.max(height, MIN_HEIGHT), maxH);
    }
    width = Math.round(width);
    height = Math.round(height);
    // Pulled from its top or bottom it grows sideways from its middle.
    const left = west ? d.left + d.width - width : !across ? d.left + (d.width - width) / 2 : d.left;
    const top = north ? d.top + d.height - height : d.top;
    return { left: Math.round(Math.min(Math.max(0, left), Math.max(0, c.w - width))), top: Math.round(Math.max(0, top)), width, height };
  }

  function stop(event: PointerEvent): void {
    if (!drag || event.pointerId !== drag.id) return;
    const { kind, edge } = drag;
    drag = null;
    box.classList.remove('dragging');
    if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId);
    // CAM4: the window hugs its cameras; the side opposite the pulled handle stays put (as it did while pulling).
    if (moved && kind === 'size') hug({ right: edge.includes('w'), bottom: edge.includes('n') });
    // A still click on a tile is not a move (it hides that camera).
    if (moved) remember();
    apply();
    opts.onMove();
  }
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
  // CAM5 bug a: the capture can be lost without a pointerup (the box moved in the page, the tab lost focus).
  box.addEventListener('lostpointercapture', stop);
  // Double click on the bar: back to the default place and size.
  box.addEventListener('dblclick', (event) => {
    const element = event.target as Element;
    if (inFrame || element.closest('button') || !element.closest('.cam-bar')) return;
    resetSpot();
  });
  function resetSpot(): void {
    const fs = mode() === 'fs';
    spots = fs ? { ...spots, fs: null } : { ...spots, normal: null };
    save(fs ? 'camFloat:fsSpot' : 'camFloat:spot', 'null');
    apply();
    opts.onMove();
  }

  function setFolded(on: boolean): void {
    folded = on;
    save('opt:camFolded', on ? '1' : '0');
    place();
  }
  foldButton.addEventListener('click', () => setFolded(false));
  function showHidden(): void {
    for (const tile of labTiles) delete tile.dataset.labHidden;
    opts.onShowHidden?.();
    labAgain?.();
  }
  hiddenButton.addEventListener('click', showHidden);
  /** CAM4: strip on / off; the window starts at the new layout's own size (its place stays). */
  function setStrip(on: boolean): void {
    strip = on;
    save('opt:camStrip', on ? '1' : '0');
    const at = mode() === 'fs' ? 'fs' : 'normal';
    const prev = spots[at];
    if (prev) {
      const spot: Spot = { x: prev.x, y: prev.y, w: on ? prev.w : Math.max(prev.w, NORMAL_DEFAULT.w) };
      spots = { ...spots, [at]: spot };
      save(at === 'fs' ? 'camFloat:fsSpot' : 'camFloat:spot', JSON.stringify(spot));
    }
    place();
  }
  function setSelfBig(on: boolean): void {
    selfBig = on;
    save('opt:camSelfBig', on ? '1' : '0');
    labels();
    apply();
  }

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
      if (menuTile && !grid.contains(menuTile)) closeTileMenu();
      markTiles();
      labels();
      box.hidden = count === 0 && hiddenCount === 0;
      // Chrome opens the call window by itself when I switch tabs during a call (bug c, CAM12).
      syncCall();
      if (box.hidden && inFrame) {
        // No camera left: the frame goes back to the video.
        setFrame(false);
        return;
      }
      // CAM2 (owner: "the camera doesn't show on my laptop"): "−" was remembered for good, so every later camera came
      // as a bare "📷 1" strip with no picture. The window opens again whenever cameras come back after none.
      if (wasHidden && !box.hidden) {
        if (folded) setFolded(false);
        arrive();
      }
      if (wasHidden !== box.hidden) opts.onMove();
      requestAnimationFrame(apply);
    },
    /** CAM2: my own camera was just turned on: open the window if it was folded, so I see my picture. */
    reveal(): void {
      if (folded) setFolded(false);
      labels();
    },
    /** My camera or voice changed: the bar's 📷 follows. */
    labels,
    /** CAM12: I joined or left voice, someone's mic, speaking or avatar changed: the call window follows. */
    callChanged: syncCall,
    /** CAM5: put the cameras in the frame or take them out (Test Lab, harness). */
    setFrame,
    inFrame: () => inFrame,
    /** The all-cameras picture-in-picture window (Test Lab). */
    pip,
    /**
     * Test Lab `camera.grid` (CAM3): `n` drawn cameras join the real ones (0 takes them away); `withMe` makes the first
     * one "me" (CAM5: my corner in the frame). Returns the rows and each tile's size.
     */
    labGrid(n: number, again: () => void, withMe = false, frame = false): { rows: number[]; tiles: string[]; layout: string } {
      labAgain = again;
      labTiles.splice(0).forEach((tile) => tile.remove());
      for (let i = 1; i <= n; i++) {
        const me = withMe && i === 1;
        const tile = el('div', { class: me ? 'cam-tile lab mine' : 'cam-tile lab', 'data-person': `lab|${i}` }, el('span', { class: 'cam-name' }, me ? `Lab (${t('voice.me')})` : `Lab ${i}`));
        tile.style.background = `linear-gradient(160deg, hsl(${(i * 47) % 360} 55% 42%), hsl(${(i * 47 + 40) % 360} 50% 22%))`;
        labTiles.push(tile);
      }
      again();
      // Cameras that arrive go into the frame when no video plays; the window commands want them in the window.
      setFrame(frame);
      apply();
      return { rows: rowsNow, tiles: tilesNow().map((tile) => `${tile.offsetWidth}×${tile.offsetHeight}`), layout: inFrame ? 'frame' : 'window' };
    },
    /**
     * Test Lab `cam.arrive` (CAM8): `n` drawn cameras come on with none before, as when someone turns a camera on (no
     * forced place): into the frame when it is empty, else a free window beside the video. Resolves after the move with
     * where they went and whether the window covers the video or its rail.
     */
    async labArrive(n: number, again: () => void): Promise<{ at: 'frame' | 'free'; window: string; covers: boolean }> {
      labAgain = again;
      labTiles.splice(0).forEach((tile) => tile.remove());
      setFrame(false);
      again();
      for (let i = 1; i <= n; i++) {
        const tile = el('div', { class: 'cam-tile lab', 'data-person': `lab|${i}` }, el('span', { class: 'cam-name' }, `Lab ${i}`));
        tile.style.background = `linear-gradient(160deg, hsl(${(i * 47) % 360} 55% 42%), hsl(${(i * 47 + 40) % 360} 50% 22%))`;
        labTiles.push(tile);
      }
      again();
      for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
      const b = box.getBoundingClientRect();
      const v = wrap.getBoundingClientRect();
      const d = theater.querySelector<HTMLElement>('#fs-dock')?.getBoundingClientRect();
      const hits = (r: DOMRect | undefined) => !!r && r.width > 0 && r.height > 0 && b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom;
      return { at: inFrame ? 'frame' : 'free', window: `${Math.round(b.width)}×${Math.round(b.height)} at ${Math.round(b.left)},${Math.round(b.top)}`, covers: !inFrame && (hits(v) || hits(d)) };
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
      if (folded) setFolded(false);
      if (strip !== (how === 'strip')) setStrip(how === 'strip');
      this.labGrid(n, again);
      if (how === 'pin' && labTiles[0]) tileTool(labTiles[0], 'pin');
      if (size) {
        const c = container();
        box.classList.add('sized');
        box.style.width = `${Math.round(Math.min(Math.max(size.w, MIN_WIDTH), c.w * MAX_SHARE))}px`;
        box.style.height = `${Math.round(Math.min(Math.max(size.h, MIN_HEIGHT), c.h * MAX_SHARE))}px`;
        layoutGrid();
        hug({ right: false, bottom: false });
        remember();
        apply();
      }
      return { ...this.labFill(), layout: strip ? 'strip' : how === 'pin' ? 'pin' : 'grid' };
    },
    /**
     * Test Lab `cam.frame` (CAM5): `n` drawn cameras (the first one me) in the frame; reports the frame, how much of
     * it is camera, the rows and my corner.
     */
    labFrame(n: number, again: () => void): { inFrame: boolean; fill: number; rows: number[]; frame: string; corner: string } {
      this.labGrid(n, again, true, true);
      return { inFrame, ...this.labFill(), frame: `${grid.clientWidth}×${grid.clientHeight}`, corner: cornerNow ? `${cornerNow.offsetWidth}×${cornerNow.offsetHeight}` : '-' };
    },
    /**
     * Card CAM10 (Test Lab `camera.grid`, `cam.layout`, harness): are the tiles (my corner tile aside) one size (± 2 px),
     * is every row centred (± 2 px) and does no tile overlap another? `corner`: my picture is in the frame's corner.
     */
    labTiles(): { equal: boolean; centred: boolean; overlap: boolean; corner: boolean } {
      const boxes = tilesNow()
        .filter((tile) => tile !== cornerNow)
        .map((tile) => ({ x: tile.offsetLeft, y: tile.offsetTop, w: tile.offsetWidth, h: tile.offsetHeight }));
      const first = boxes[0];
      const equal = !!first && boxes.every((b) => Math.abs(b.w - first.w) <= 2 && Math.abs(b.h - first.h) <= 2);
      const mids: number[] = [];
      for (const top of [...new Set(boxes.map((b) => Math.round(b.y)))]) {
        const row = boxes.filter((b) => Math.abs(b.y - top) <= 2);
        mids.push((Math.min(...row.map((b) => b.x)) + Math.max(...row.map((b) => b.x + b.w))) / 2);
      }
      const centred = mids.every((m) => Math.abs(m - mids[0]!) <= 2);
      const overlap = boxes.some((a, i) => boxes.some((b, j) => j > i && a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1));
      return { equal, centred, overlap, corner: !!cornerNow };
    },
    /** How much of the window (or the frame) is camera right now (Test Lab, harness); my corner tile not counted twice. */
    labFill(): { fill: number; rows: number[]; window: string } {
      const area = tilesNow()
        .filter((tile) => tile !== cornerNow)
        .reduce((sum, tile) => sum + tile.offsetWidth * tile.offsetHeight, 0);
      const w = inFrame ? grid.clientWidth : box.offsetWidth;
      const h = inFrame ? grid.clientHeight : box.offsetHeight;
      const fill = w * h ? area / (w * h) : 0;
      return { fill: Math.round(fill * 1000) / 1000, rows: rowsNow, window: `${box.offsetWidth}×${box.offsetHeight}` };
    },
    /**
     * Test Lab `cam.tileMenu` (CAM9c + CAM9d): each shown tile's ⋯ lies inside its own tile, is not covered (by my corner
     * tile, a neighbour's control) and no two tiles' controls overlap; then opens the first other camera's menu and
     * returns its items (it stays open, like a click).
     */
    labTileMenu(): { tiles: number; bad: string[]; items: string[] } {
      const bad: string[] = [];
      const shown = tilesNow();
      const rects = shown.map((tile) => tileMore(tile)?.getBoundingClientRect());
      shown.forEach((tile, i) => {
        const r = rects[i];
        const name = tile.querySelector('.cam-name')?.textContent ?? `#${i + 1}`;
        if (!r || !r.width) return bad.push(`${name}: no ⋮`);
        const tr = tile.getBoundingClientRect();
        if (r.left < tr.left || r.right > tr.right || r.top < tr.top || r.bottom > tr.bottom) bad.push(`${name}: ⋮ outside its tile`);
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        // Only the cameras count (the Test Lab's own drawer may lie over them while this runs).
        if (hit && box.contains(hit) && !tileMore(tile)?.contains(hit)) bad.push(`${name}: ⋮ covered`);
        rects.forEach((o, j) => {
          if (j > i && o && r.right > o.left && r.left < o.right && r.bottom > o.top && r.top < o.bottom) bad.push(`${name}: ⋮ overlaps another tile's`);
        });
      });
      const target = shown.find((tile) => !tile.classList.contains('mine')) ?? shown[0];
      if (target) {
        closeTileMenu();
        openTileMenu(target);
      }
      return { tiles: shown.length, bad, items: [...tileMenu.querySelectorAll('.cam-menu-item')].map((b) => b.textContent ?? '') };
    },
    /**
     * Test Lab `cam.filmFrame` (CAM9f): 🖼 pressed as on the film page: the cameras stay in their window and the notice
     * shows. Returns the notice and whether they stayed out of the frame.
     */
    labFilmFrame(): { notice: string; stayedOut: boolean; button: boolean } {
      if (inFrame) setFrame(false);
      filmTry = true;
      labels();
      const button = !frameButton.hidden;
      frameButton.click();
      filmTry = false;
      labels();
      return { notice: notice.hidden ? '' : (notice.textContent ?? ''), stayedOut: !inFrame, button };
    },
    /** Test Lab: fold the window to its title strip. */
    fold: () => setFolded(true),
    /** Is the window folded to its title strip (Test Lab)? */
    isFolded: () => folded && !inFrame,
  };
}
