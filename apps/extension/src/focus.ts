// Sadece video: film sayfasındaki asıl oynatıcı ekranı (ya da verilen boşluğu) kaplar, sayfanın
// geri kalanı gizlenir, oturmayan kısımlar siyah kalır (YouTube'daki gibi). Oynatıcı film
// sayfasının içindeki başka bir çerçevedeyse, üstteki sayfa o çerçeveyi büyütür.
// Film sayfasının üstüne açılan oda katmanında (kabuk) video, sitenin bıraktığı deliğe yerleşir:
// üst çerçevede deliğin kenarlarına kadar boşluk bırakılır, iç çerçeveler kendi alanını kaplar.
// Some players' boxes (or a wrapper inside them) can scroll: grown to the hole, they showed a scrollbar on the right
// edge of the film. Nothing in the box draws a scrollbar (menus still scroll with the wheel). The box's overflow is
// left alone: clipping it cut off some players' subtitles.

import { findVideos } from '@swm/shared/video-element';

const MARK = 'data-swm-focus';
const STYLE_ID = 'swm-focus-style';
const CSS = `
html.swm-focus, html.swm-focus body { overflow: hidden !important; background: var(--swm-bg, #000) !important; }
html.swm-focus body { visibility: hidden !important; }
html.swm-focus [${MARK}], html.swm-focus [${MARK}] * { visibility: visible !important; }
html.swm-focus [${MARK}] { position: fixed !important;
  inset: var(--swm-top, 0px) var(--swm-right, 0px) var(--swm-bottom, 0px) var(--swm-left, 0px) !important;
  width: calc(100vw - var(--swm-left, 0px) - var(--swm-right, 0px)) !important;
  height: calc(100vh - var(--swm-top, 0px) - var(--swm-bottom, 0px)) !important;
  max-width: none !important; max-height: none !important; min-width: 0 !important; min-height: 0 !important; margin: 0 !important;
  padding: 0 !important; border: 0 !important; border-radius: var(--swm-radius, 0px) !important;
  transform: none !important; z-index: 2147483646 !important; background: #000 !important; }
html.swm-focus [${MARK}], html.swm-focus [${MARK}] * { scrollbar-width: none !important; }
html.swm-focus [${MARK}] video { object-fit: contain !important; }
html.swm-focus video[${MARK}] { object-fit: contain !important; }
`;

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Oda görünümünde boşlukların zemini: sitenin "Gece" teması. */
export const ROOM_BG =
  'radial-gradient(ellipse 70% 45% at 50% -5%, rgb(139 108 255 / .24), transparent 70%), linear-gradient(#171c40, #0c0e1e 60%)';

/** One step up, across a shadow root to its host (card NIGHT1: players built as web components keep the video there). */
function up(el: Element): HTMLElement | null {
  if (el.parentElement) return el.parentElement;
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
}

/** `box` holds `el`, also when `el` is inside one of its shadow roots (`contains` stops at them). */
function holds(box: Element, el: Element): boolean {
  for (let at: Element | null = el; at; at = up(at)) if (at === box) return true;
  return false;
}

/**
 * Videonun oynatıcı kutusu: video ile aşağı yukarı aynı büyüklükteki en dıştaki ata (kendi
 * kontrolleri onun içinde olur). Kutu yoksa videonun kendisi. Card NIGHT1: a video inside a shadow root (archive.org's
 * player, other web-component players) is boxed by its host or an element around it, never by an element inside the
 * shadow root: the page's focus rules can't reach in there, so the film stayed hidden in the room view.
 */
function playerBox(video: HTMLVideoElement): HTMLElement {
  const v = video.getBoundingClientRect();
  let box: HTMLElement = video;
  for (let el = up(video); el && el !== document.body && el !== document.documentElement; el = up(el)) {
    const r = el.getBoundingClientRect();
    // Kontrol çubuğu kadar büyük olabilir; başlık/açıklama gibi başka içeriği de saran kutu oynatıcı değildir.
    if (r.width < v.width - 2 || r.height > v.height + 72 || r.width > v.width + 24) break;
    box = el;
  }
  for (let root = box.getRootNode(); root instanceof ShadowRoot; root = box.getRootNode()) box = root.host as HTMLElement;
  return box;
}

/**
 * Bu çerçevede video yoksa büyütülecek iç çerçeve: videonun olduğu çerçeve kendini bildirdiyse
 * (`preferred`, postMessage zinciriyle) o; yoksa en büyük görünür çerçeve (oynatıcı genelde odur).
 */
export function biggestFrame(preferred: HTMLElement | null = null): HTMLElement | null {
  if (preferred?.isConnected) return preferred;
  let best: HTMLElement | null = null;
  let bestArea = 200 * 120;
  // Odanın katmanı (data-swm-shell) en büyük çerçevedir ama oynatıcı değildir.
  for (const frame of document.querySelectorAll<HTMLElement>('iframe:not([data-swm-shell]), frame')) {
    const r = frame.getBoundingClientRect();
    const area = r.width * r.height;
    if (area > bestArea && getComputedStyle(frame).visibility !== 'hidden') {
      best = frame;
      bestArea = area;
    }
  }
  return best;
}

/**
 * Video henüz bulunmadan oynatıcının olası yeri (oda görünümü hemen gelsin, kullanıcı ▶'a deliğin içinden
 * bassın): videolu çerçeve kendini bildirdiyse o; yoksa en büyük video, en büyük çerçeve, o da yoksa
 * oynatıcıya benzeyen kutu (çoğu sitede oynat'a basmadan önce kapak resmi + ▶ olan, 16:9'a yakın büyük alan).
 */
export function likelyPlayer(preferred: HTMLElement | null = null): HTMLElement | null {
  if (preferred?.isConnected) return preferred;
  let video: HTMLVideoElement | null = null;
  let bestArea = 160 * 90;
  for (const candidate of findVideos(document)) {
    const r = candidate.getBoundingClientRect();
    if (r.width * r.height > bestArea) {
      video = candidate;
      bestArea = r.width * r.height;
    }
  }
  if (video) return playerBox(video);
  const frame = biggestFrame();
  if (frame) return frame;
  const screen = innerWidth * innerHeight;
  let best: HTMLElement | null = null;
  bestArea = 320 * 180;
  // Bağlantılar (a) aday değil: oynatıcıya benzeyen büyük reklam görselleri çoğu zaman bağlantıdır.
  for (const box of document.querySelectorAll<HTMLElement>('div, section, figure, button, img, picture, canvas')) {
    const r = box.getBoundingClientRect();
    const area = r.width * r.height;
    const ratio = r.width / Math.max(1, r.height);
    // Eşitlikte içteki (sonra gelen) kutu kazanır: oynatıcının kendisi, sarmalayıcısı değil.
    if (area >= bestArea && area < screen * 0.9 && ratio > 1.2 && ratio < 2.4 && r.height >= 180) {
      best = box;
      bestArea = area;
    }
  }
  return best;
}

let current: HTMLElement | null = null;
/** The video `current` was measured for (null: a guess made before the video was there). */
let currentVideo: HTMLVideoElement | null = null;
let lastInset = '';

/**
 * Odaklanılacak öğeyi işaretler. `video`: bu çerçevenin senkronlanan videosu (yoksa null →
 * içteki oynatıcı çerçevesi). `on`: odak açık mı. `inset`: videonun etrafında bırakılacak boşluk.
 */
export function applyFocus(on: boolean, video: HTMLVideoElement | null, inset: Insets = NO_INSETS, preferredFrame: HTMLElement | null = null): void {
  const root = document.documentElement;
  for (const side of ['top', 'right', 'bottom', 'left'] as const) root.style.setProperty(`--swm-${side}`, `${inset[side]}px`);
  // Boşluk varsa (oda görünümü) zemin sitenin teması, video köşeleri yuvarlak; yoksa simsiyah.
  const roomy = inset.top > 0;
  if (roomy) {
    root.style.setProperty('--swm-bg', ROOM_BG);
    root.style.setProperty('--swm-radius', '12px');
  } else {
    root.style.removeProperty('--swm-bg');
    root.style.removeProperty('--swm-radius');
  }
  // Zaten büyütülmüş kutu hâlâ doğruysa yeniden ölçme (büyütülmüşken ölçülen kutu yanlış olur). Card NIGHT1: a box
  // guessed before the video came (`likelyPlayer`: archive.org's page row around its player) is not kept just because it
  // holds the video: the video gets its own player box, measured with the guess put back to its place for that moment.
  const keep =
    on &&
    current?.isConnected &&
    (video ? current === video || (currentVideo === video && holds(current, video)) : !preferredFrame || current === preferredFrame);
  const target = on ? (keep ? current : video ? unfocused(() => playerBox(video)) : likelyPlayer(preferredFrame)) : null;
  if (!keep) currentVideo = target && video ? video : null;
  // Oynatıcının boyutu değişti: kendi yerleşimini (altyazı, kontroller) yeniden hesaplasın. Çoğu oynatıcı
  // pencerenin "resize" olayını dinler; bizim kutuyu büyütmemizi kendiliğinden görmez.
  const insetKey = `${target ? 'on' : 'off'}:${inset.top},${inset.right},${inset.bottom},${inset.left}`;
  if (insetKey !== lastInset || target !== current) {
    lastInset = insetKey;
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }
  // Oda görünümünde (üst çerçeve) henüz oynatıcıya benzer bir şey yoksa (sayfa daha yükleniyor) sayfa yine gizli
  // kalır: yoksa deliğin içinden film sitesi bir an görünüyordu. Oynatıcı belirince ona odaklanılır.
  const blank = on && !target && roomy;
  if (target === current && root.classList.contains('swm-focus') === (!!target || blank)) return;
  current?.removeAttribute(MARK);
  current = target;
  if (blank) {
    ensureStyle();
    root.classList.add('swm-focus');
    return;
  }
  if (!target) {
    root.classList.remove('swm-focus');
    for (const name of ['top', 'right', 'bottom', 'left', 'bg', 'radius']) root.style.removeProperty(`--swm-${name}`);
    return;
  }
  ensureStyle();
  target.setAttribute(MARK, '');
  root.classList.add('swm-focus');
}

/**
 * Card EXT-ARCH: runs `measure` on the page as it shows itself, while the room view holds only a guess (a box picked
 * before any video was there, or the blank page). Our focus rule hides everything outside the guessed box, so a player
 * that builds its <video> later somewhere else (archive.org's JW Player inside its web component) looked hidden, scored 0
 * and was never picked: the hole kept showing the page row. Once a video is in the hole this does nothing.
 */
export function asPageShows<T>(measure: () => T): T {
  const root = document.documentElement;
  // A video that was in the hole and left the page (a player swapping an ad for the film, the next episode) is no video
  // in the hole any more: the new one, built outside the old box, must be measured as the page shows it (page /rebuild).
  if (currentVideo?.isConnected || !root.classList.contains('swm-focus')) return measure();
  const box = current;
  box?.removeAttribute(MARK);
  root.classList.remove('swm-focus');
  try {
    return measure();
  } finally {
    root.classList.add('swm-focus');
    box?.setAttribute(MARK, '');
  }
}

/** Runs `measure` with the current box back in the page's own layout (no reflow is painted in between). */
function unfocused<T>(measure: () => T): T {
  const root = document.documentElement;
  const box = current;
  const on = root.classList.contains('swm-focus');
  if (!box || !on) return measure();
  box.removeAttribute(MARK);
  root.classList.remove('swm-focus');
  try {
    return measure();
  } finally {
    root.classList.add('swm-focus');
    box.setAttribute(MARK, '');
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  (document.head ?? document.documentElement).append(style);
}
