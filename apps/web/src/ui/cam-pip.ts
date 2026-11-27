import { camFill } from '@swm/shared/cam-grid';

/**
 * CAM5 bug c (owner, 23 Nov 2026: "when I switch tabs the floating camera view shows only one person"): Chrome's own
 * picture-in-picture takes one `<video>`. Like Meet, the cameras get a Document Picture-in-Picture window with every
 * camera in a grid: opened by Chrome itself when I switch to another tab during a call (`enterpictureinpicture`, the
 * automatic picture-in-picture for video calls) or by "Pop out the cameras" in the ⋯ menu. The tiles' own videos have
 * `disablePictureInPicture`, so the browser never offers its one-person window.
 */
interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  window: Window | null;
}
export const pipApi = (): PipApi | null => (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture ?? null;

const CSS = `
html, body { margin: 0; height: 100%; background: #0b0d18; overflow: hidden; font: 13px system-ui, sans-serif; }
.pip-grid { position: absolute; inset: 4px; }
.pip-tile { position: absolute; overflow: hidden; border-radius: 8px; background: #000; }
.pip-tile video { width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; display: block; }
.pip-name { position: absolute; left: 6px; bottom: 5px; max-width: calc(100% - 12px); overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; padding: 1px 6px; border-radius: 6px; background: rgb(0 0 0 / 0.55); color: #fff; }
.pip-tile.speaking { box-shadow: inset 0 0 0 2px #3ddc84; }
.pip-tile.corner { z-index: 1; box-shadow: 0 2px 10px rgb(0 0 0 / 0.6); }
.pip-tile.corner.speaking { box-shadow: inset 0 0 0 2px #3ddc84, 0 2px 10px rgb(0 0 0 / 0.6); }
`;

/** Card ALT4 (like CAM10 in the frame): with two cameras the friend fills the window and mine sits small in a corner. */
const SELF_SHARE = 0.3;
const SELF_MARGIN = 6;

export interface CamPip {
  /** Is the picture-in-picture window possible in this browser? */
  readonly supported: boolean;
  /** Open it (needs a click, or Chrome's own automatic call). */
  open(): Promise<boolean>;
  close(): void;
  /** The tiles changed (people, speaking rings): redraw the window if it is open. */
  refresh(): void;
  isOpen(): boolean;
  /** How many cameras the window shows (Test Lab, harness). */
  count(): number;
  /** The tiles' layout now (Test Lab, harness): `corner` = mine small over the friend. */
  layout(): 'corner' | 'grid' | 'none';
}

/** `changed` (card ALT4): the window opened or closed (the room tab's note and the film tab's button follow). */
export function camPip(source: () => HTMLElement[], changed: () => void = () => {}): CamPip {
  let win: Window | null = null;
  let grid: HTMLElement | null = null;
  const made = new Map<string, HTMLElement>();
  let layoutNow: 'corner' | 'grid' | 'none' = 'none';

  const keyOf = (tile: HTMLElement) => tile.dataset.person ?? tile.dataset.voiceId ?? '';

  function draw(): void {
    if (!win || !grid) return;
    const doc = win.document;
    const tiles = source();
    const keep = new Set<string>();
    const boxes: HTMLElement[] = [];
    for (const tile of tiles) {
      const key = keyOf(tile);
      keep.add(key);
      let box = made.get(key);
      if (!box) {
        box = doc.createElement('div');
        box.className = 'pip-tile';
        const name = doc.createElement('span');
        name.className = 'pip-name';
        box.append(name);
        made.set(key, box);
      }
      const stream = tile.querySelector('video')?.srcObject ?? null;
      let video = box.querySelector('video');
      if (stream instanceof MediaStream) {
        if (!video) {
          video = doc.createElement('video');
          video.muted = true;
          video.autoplay = true;
          video.playsInline = true;
          box.prepend(video);
        }
        if (video.srcObject !== stream) {
          video.srcObject = stream;
          void video.play().catch(() => {});
        }
      } else {
        // A Test Lab drawn camera: its colours.
        video?.remove();
        box.style.background = tile.style.background;
      }
      box.querySelector('.pip-name')!.textContent = tile.querySelector('.cam-name')?.textContent ?? '';
      box.classList.toggle('speaking', tile.classList.contains('speaking'));
      box.classList.toggle('mine', tile.classList.contains('mine'));
      box.classList.remove('corner');
      boxes.push(box);
    }
    for (const [key, box] of [...made]) {
      if (keep.has(key)) continue;
      box.remove();
      made.delete(key);
    }
    const put = (box: HTMLElement, b: { x: number; y: number; w: number; h: number }) => {
      box.style.left = `${Math.round(b.x)}px`;
      box.style.top = `${Math.round(b.y)}px`;
      box.style.width = `${Math.round(b.w)}px`;
      box.style.height = `${Math.round(b.h)}px`;
    };
    const width = Math.max(1, win.innerWidth - 8);
    const height = Math.max(1, win.innerHeight - 8);
    const mine = boxes.length === 2 ? boxes.find((box) => box.classList.contains('mine')) : undefined;
    const big = mine ? boxes.filter((box) => box !== mine) : boxes;
    const fill = camFill(big.length, width, height, { gap: 4, ratio: 4 / 3, minRatio: 1, maxRatio: 16 / 9 });
    big.forEach((box, i) => {
      const b = fill.boxes[i];
      if (b) put(box, b);
    });
    if (mine) {
      // Like Meet: the friend fills the window, my own picture small in the bottom-right corner, over them.
      const w = Math.round(Math.max(64, width * SELF_SHARE));
      const h = Math.round((w * 3) / 4);
      mine.classList.add('corner');
      put(mine, { x: width - w - SELF_MARGIN, y: height - h - SELF_MARGIN, w, h });
    }
    layoutNow = !boxes.length ? 'none' : mine ? 'corner' : 'grid';
    grid.replaceChildren(...big, ...(mine ? [mine] : []));
  }

  async function open(): Promise<boolean> {
    const api = pipApi();
    if (!api) return false;
    if (win) return true;
    const n = Math.max(1, source().length);
    let w: Window;
    try {
      // Wide enough for two side by side; Chrome keeps the size the person last gave it.
      w = await api.requestWindow({ width: n > 1 ? 480 : 320, height: n > 2 ? 360 : 240 });
    } catch {
      return false;
    }
    win = w;
    const doc = w.document;
    doc.documentElement.lang = document.documentElement.lang;
    doc.title = document.title;
    const style = doc.createElement('style');
    style.textContent = CSS;
    doc.head.append(style);
    grid = doc.createElement('div');
    grid.className = 'pip-grid';
    doc.body.append(grid);
    w.addEventListener('resize', draw);
    w.addEventListener('pagehide', () => {
      if (win !== w) return;
      win = null;
      grid = null;
      made.clear();
      layoutNow = 'none';
      changed();
    });
    draw();
    changed();
    return true;
  }

  return {
    supported: !!pipApi(),
    open,
    close() {
      win?.close();
    },
    refresh: draw,
    isOpen: () => !!win,
    count: () => made.size,
    layout: () => layoutNow,
  };
}
