// Runs in the film page's own world (MAIN world). A film site's fullscreen button would put only its video (or its
// player box) in full screen, and the browser hides everything else, our room layer included. While the room layer is
// in room view (the extension sets `data-swm-room` on <html>) the site's request is redirected; with no room it changes
// nothing. It reads and sends no data.
// Card STORE3 / SEC6-3: not a manifest content script any more. The background injects it only into the frames of a
// tab that has a room layer (`guardFrame` in background.ts), so pages outside a room keep the browser's own
// `requestFullscreen`. Injected again on every page load of that tab, hence the marker below.
// Card EXT-FS (owner's pick A, 2 Dec 2026): in the top frame the wrapper that goes full screen instead is the page root
// itself. It already holds the overlay and the film (fitted into the room's hole), so nothing is moved or wrapped and
// leaving full screen leaves the page exactly as it was. The root is asked at once, inside the site's own click (the
// browser needs that click), and the site gets the real promise; the room follows the `fullscreenchange`. A frame inside
// the page can't put the top page in full screen: it tells the extension, which asks the room (the old path, also the
// fallback when the browser refuses).

const MARK = '__swmFullscreenGuard';

const active = () => document.documentElement.hasAttribute('data-swm-room');

function redirect(): Promise<void> {
  document.dispatchEvent(new CustomEvent('swm-fullscreen-request'));
  return Promise.resolve();
}

type Ask = (this: Element, ...args: unknown[]) => Promise<void> | void;
type Proto = Record<string, unknown>;
const element = Element.prototype as unknown as Proto;
const page = window as unknown as Record<string, unknown>;
if (!page[MARK]) {
  Object.defineProperty(page, MARK, { value: true });
  const isTop = window === window.top;
  const exit = Document.prototype.exitFullscreen;
  const standard = element.requestFullscreen;

  /**
   * The site asked for full screen while the room layer is up: the page root (with our layer) goes instead. Always the
   * standard request: Chrome tells a prefixed one only by `webkitfullscreenchange`, which the content script (and the
   * room) don't follow.
   */
  const toRoot = (): Promise<void> => {
    if (!isTop || typeof standard !== 'function') return redirect();
    const root = document.documentElement;
    // Already the room's full screen: the site's ⛶ pressed again means 'leave' (EXT1).
    if (document.fullscreenElement === root) return exit.call(document).catch(() => {});
    let asked: Promise<void> | void;
    try {
      asked = (standard as Ask).call(root);
    } catch {
      return redirect();
    }
    return Promise.resolve(asked).catch(() => redirect());
  };

  for (const name of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) {
    const original = element[name];
    if (typeof original !== 'function') continue;
    element[name] = function (this: Element, ...args: unknown[]) {
      return active() ? toRoot() : (original as Ask).apply(this, args);
    };
  }
  // Safari's video fullscreen (some players try it in Chrome too; Chrome has none).
  const video = HTMLVideoElement.prototype as unknown as Proto;
  const enter = video.webkitEnterFullscreen;
  if (typeof enter === 'function') {
    video.webkitEnterFullscreen = function (this: HTMLVideoElement) {
      if (!active()) return (enter as () => void).call(this);
      void toRoot();
    };
  }
}
