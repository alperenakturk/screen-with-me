// Card CAM-FILM, the owner's pick A1 (design/film-cameras.md): on the film page (the extension's overlay) the cameras
// the room tab forwards (ui/film-cams.ts) take the Together card's place in the side panel: a 2-column grid of 4:3
// tiles in the room's look (green glow on the speaker, name chip, red badge for a muted mic), covering nothing of the
// film. People without a camera stay as faces under the tiles. ▣ pops them out into the room's free camera window
// (cam-float, as the room page draws it), ⌄ folds them back to faces; remembered per browser (`opt:filmCams`).
// In full screen (EXT-FS) they are one column left of the rail, above the film's own controls (the keep-out band:
// the bottom 120 px of the hole), fading while the mouse rests over them; my own tile is left out there.

import { lang } from '../i18n.ts';
import { el } from '../dom.ts';
import { load, save } from '../storage.ts';
import { setIcon } from './icons.ts';
import './film-cams.css';

/** One forwarded camera. */
export interface FilmCam {
  member: string;
  stream: MediaStream;
  me: boolean;
  talk: boolean;
}

type Mode = 'panel' | 'float' | 'folded';

const TEXT = {
  en: {
    cams: (n: number) => (n === 1 ? '1 camera' : `${n} cameras`),
    popOut: 'Pop out the cameras',
    fold: 'Fold the cameras',
    unfold: 'Show the cameras',
    inWindow: 'Cameras in a window',
    toPanel: 'Back to the side panel',
    you: 'You',
    muted: 'Mic off',
    hideCol: 'Hide the cameras',
    showCol: 'Show the cameras',
  },
  tr: {
    cams: (n: number) => `${n} kamera`,
    popOut: 'Kameraları pencereye al',
    fold: 'Kameraları küçült',
    unfold: 'Kameraları göster',
    inWindow: 'Kameralar pencerede',
    toPanel: 'Yan panele geri al',
    you: 'Sen',
    muted: 'Mikrofon kapalı',
    hideCol: 'Kameraları gizle',
    showCol: 'Kameraları göster',
  },
};
const tx = () => TEXT[lang() === 'tr' ? 'tr' : 'en'];

/** The film's own controls: nothing of ours in the hole's bottom band (design: 96 px, 120 px in full screen). */
export const KEEP_OUT_FS = 120;

export interface FilmCamsView {
  set(list: FilmCam[]): void;
  /** For the Test Lab: where the cameras are and how many tiles. */
  state(): { place: 'panel' | 'float' | 'folded' | 'column' | 'none'; tiles: number; keepOut: boolean };
  end(): void;
}

/** `film`: the room's own camera window on this page (voice.ts `faces.film`), used when the cameras are popped out. */
export function filmCamsView(film: (member: string, stream: MediaStream | null) => void): FilmCamsView {
  let mode: Mode = (['panel', 'float', 'folded'] as const).find((m) => m === load('opt:filmCams')) ?? 'panel';
  let colOn = load('opt:filmCamsFs') !== '0';
  let list: FilmCam[] = [];
  /** The names and muted mics last drawn (the faces row changes on its own). */
  let facts = '';
  /** Given to the room's camera window (popped out): member → stream. */
  const floated = new Map<string, MediaStream>();
  /** One <video> per member, kept across draws (no flicker, no restart). */
  const videos = new Map<string, HTMLVideoElement>();

  const section = el('section', { class: 'fc', id: 'film-cams' });
  const head = el('div', { class: 'fc-head' });
  const title = el('span', { class: 'fc-title' });
  const popBtn = el('button', { type: 'button', class: 'fc-btn fc-pop' });
  const foldBtn = el('button', { type: 'button', class: 'fc-btn fc-fold' });
  const grid = el('div', { class: 'fc-grid' });
  head.append(title, popBtn, foldBtn);
  section.append(head, grid);
  setIcon(popBtn, 'place-float');
  // Faces of people shown as tiles leave the faces row (re-drawn by voice.ts at any time, so a rule, not a class).
  const hideFaces = el('style', { id: 'fc-faces' });
  // Full screen: a column left of the rail (an island of the hole: the room page counts `[data-island]`).
  const column = el('div', { class: 'fc-col', 'data-island': '' });
  const colGrid = el('div', { class: 'fc-col-grid' });
  const colBtn = el('button', { type: 'button', class: 'fc-btn fc-col-btn' });
  column.append(colBtn, colGrid);
  setIcon(colBtn, 'cam');

  const setMode = (next: Mode) => {
    mode = next;
    save('opt:filmCams', next);
    draw();
  };
  popBtn.addEventListener('click', () => setMode(mode === 'float' ? 'panel' : 'float'));
  foldBtn.addEventListener('click', () => setMode(mode === 'folded' ? 'panel' : 'folded'));
  colBtn.addEventListener('click', () => {
    colOn = !colOn;
    save('opt:filmCamsFs', colOn ? '1' : '0');
    draw();
  });

  const fullScreen = () => document.getElementById('theater')?.classList.contains('fake-fs') ?? false;
  const faceOf = (member: string) => document.querySelector<HTMLElement>(`#voice-people .voice-face[data-voice-id="${CSS.escape(member)}"]`);
  const nameOf = (cam: FilmCam) => (cam.me ? tx().you : (faceOf(cam.member)?.closest('.together-person')?.querySelector('.together-name')?.textContent ?? ''));

  function tile(cam: FilmCam): HTMLElement {
    let video = videos.get(cam.member);
    if (!video) {
      video = el('video', { autoplay: '', playsinline: '' }) as HTMLVideoElement;
      video.muted = true;
      videos.set(cam.member, video);
    }
    if (video.srcObject !== cam.stream) video.srcObject = cam.stream;
    // A video taken out of the page (folded, full screen) pauses; back in, it plays again.
    if (video.paused) queueMicrotask(() => void video?.play().catch(() => {}));
    const name = nameOf(cam);
    const box = el('div', { class: `fc-tile${cam.me ? ' mine' : ''}${cam.talk ? ' talk' : ''}`, 'data-member': cam.member }, video, el('span', { class: 'fc-name' }, name));
    box.title = name;
    if (faceOf(cam.member)?.querySelector('.voice-muted')) {
      const badge = el('span', { class: 'fc-muted', title: tx().muted, 'aria-label': tx().muted });
      setIcon(badge, 'mic-off');
      box.append(badge);
    }
    return box;
  }

  /** The keep-out band and the rail: the column's place (left of the rail, top 16 px, above the band). */
  function placeColumn(): boolean {
    const rail = document.getElementById('fs-dock')?.getBoundingClientRect();
    const hole = document.getElementById('player')?.getBoundingClientRect();
    if (!rail || !hole) return false;
    const width = Math.round(Math.min(240, Math.max(160, innerWidth * 0.15)));
    const right = (rail.width > 0 ? rail.left : hole.right) - 8;
    column.style.left = `${Math.round(right - width)}px`;
    column.style.width = `${width}px`;
    column.style.maxHeight = `${Math.max(0, Math.round(hole.bottom - KEEP_OUT_FS - 16))}px`;
    return true;
  }

  function draw(): void {
    facts = list.map((c) => `${nameOf(c)}|${!!faceOf(c.member)?.querySelector('.voice-muted')}`).join();
    const t = tx();
    const n = list.length;
    const together = document.getElementById('together');
    const fs = fullScreen();
    // Popped out: the room's own camera window draws them (my own as "my other tab": not drawn, as in the room).
    const float = n > 0 && mode === 'float';
    for (const [member, stream] of [...floated]) {
      const cam = float ? list.find((c) => c.member === member) : undefined;
      if (cam?.stream === stream) continue;
      floated.delete(member);
      film(member, null);
    }
    if (float) for (const cam of list) if (!floated.has(cam.member)) floated.set(cam.member, cam.stream), film(cam.member, cam.stream);
    // The side panel.
    if (n === 0 || !together) section.remove();
    else if (section.parentElement !== together) together.prepend(section);
    section.dataset.mode = mode;
    title.replaceChildren(el('span', { class: 'fc-icon', 'aria-hidden': 'true' }), mode === 'float' ? t.inWindow : t.cams(n));
    setIcon(title.firstElementChild!, 'cam');
    popBtn.title = mode === 'float' ? t.toPanel : t.popOut;
    popBtn.setAttribute('aria-label', popBtn.title);
    popBtn.setAttribute('aria-pressed', String(mode === 'float'));
    foldBtn.hidden = mode === 'float';
    foldBtn.textContent = mode === 'folded' ? '⌃' : '⌄';
    foldBtn.title = mode === 'folded' ? t.unfold : t.fold;
    foldBtn.setAttribute('aria-label', foldBtn.title);
    foldBtn.setAttribute('aria-expanded', String(mode !== 'folded'));
    const inPanel = mode === 'panel' && !fs;
    grid.hidden = !inPanel;
    grid.replaceChildren(...(inPanel ? list.map(tile) : []));
    // Two columns; the chat keeps at least 160 px: the tiles get smaller (3 columns) rather than anything scrolling.
    // Not smaller than that (≈ 88 px wide; on a short screen the chat gets what is left). Measured as laid out: the
    // chat list is the side panel's flexible part.
    const chat = document.getElementById('chat-list');
    for (let cols = 2; cols <= 3; cols++) {
      grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      if (!inPanel || !chat?.clientHeight || chat.clientHeight >= 160) break;
    }
    hideFaces.textContent = mode === 'panel' ? list.map((c) => `#voice-people .together-person:has(> .voice-face[data-voice-id="${CSS.escape(c.member)}"])`).join(',') + (n ? '{display:none}' : '') : '';
    if (!hideFaces.isConnected) document.head.append(hideFaces);
    // Full screen: the column (not with the cameras popped out; my own tile left out: I know my face).
    const others = list.filter((c) => !c.me);
    const colShown = fs && mode !== 'float' && others.length > 0 && placeColumn();
    if (colShown && column.parentElement !== document.body) document.body.append(column);
    else if (!colShown) column.remove();
    column.classList.toggle('off', !colOn);
    colBtn.title = colOn ? t.hideCol : t.showCol;
    colBtn.setAttribute('aria-label', colBtn.title);
    colBtn.setAttribute('aria-pressed', String(colOn));
    colGrid.replaceChildren(...(colShown && colOn ? others.map(tile) : []));
    for (const [member, video] of [...videos]) {
      if (list.some((c) => c.member === member)) continue;
      video.srcObject = null;
      videos.delete(member);
    }
    dispatchEvent(new Event('swm-layout'));
  }

  // Full screen comes and goes, the rail moves, the window resizes: placed again (cheap; only while cameras come).
  const theater = document.getElementById('theater');
  const watcher = new MutationObserver(() => list.length && draw());
  if (theater) watcher.observe(theater, { attributes: true, attributeFilter: ['class'] });
  const onResize = () => list.length && draw();
  addEventListener('resize', onResize);
  // Names and muted mics come from the faces row, which voice.ts redraws on its own: looked at again now and then,
  // drawn again only when one changed.
  const refresh = setInterval(() => {
    if (!list.length) return;
    const now = list.map((c) => `${nameOf(c)}|${!!faceOf(c.member)?.querySelector('.voice-muted')}`).join();
    if (now !== facts) draw();
  }, 2000);

  return {
    set(next) {
      const base = (l: FilmCam[]) => l.map((c) => `${c.member}:${c.stream.id}:${c.me}`).join();
      const same = base(next) === base(list);
      list = next;
      if (!same) return draw();
      // Who speaks changes often: only the glow.
      for (const c of list) for (const t of document.querySelectorAll(`.fc-tile[data-member="${CSS.escape(c.member)}"]`)) t.classList.toggle('talk', c.talk);
    },
    state() {
      const fs = fullScreen();
      const place = !list.length ? 'none' : mode === 'float' ? 'float' : fs ? (column.isConnected && !column.classList.contains('off') ? 'column' : 'none') : mode;
      const tiles = document.querySelectorAll('.fc-tile').length;
      const hole = document.getElementById('player')?.getBoundingClientRect();
      const band = hole ? hole.bottom - (fs ? KEEP_OUT_FS : 96) : Infinity;
      const keepOut = [...document.querySelectorAll('.fc-tile')].every((t) => {
        const r = t.getBoundingClientRect();
        // Outside the hole (the side panel) or above its bottom band.
        return !hole || r.left >= hole.right || r.right <= hole.left || r.bottom <= band;
      });
      return { place, tiles, keepOut };
    },
    end() {
      list = [];
      draw();
      watcher.disconnect();
      removeEventListener('resize', onResize);
      clearInterval(refresh);
      hideFaces.remove();
    },
  };
}
