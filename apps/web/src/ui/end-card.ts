import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { loadChunk } from './lazy.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

const AUTO_CLOSE_MS = 60_000;
/** Another dialog the person is in (Settings, the invite, feedback, a question, the recap). */
const OTHER_DIALOG = '.dialog-backdrop:not([hidden]), .recap-backdrop, dialog[open]';
const LOOK_AGAIN_MS = 300;

/** What is showing now (the Test Lab reads it). */
let shown: { kind: 'dialog' | 'last' | 'shorts'; title: string; close: () => void } | null = null;

/** The dialog is due, but waits for another one to close (the Test Lab reads it). */
let waiting = false;

/** The card closes itself when the room moves on (someone else started the next video). */
export function closeNextCard(): void {
  opening++;
  waiting = false;
  shown?.close();
}

/**
 * The video ended and "play the next one automatically" is off: "Video ended", "Up next:" + the next video's title (card
 * QA27b; it used to show the ended one's) and "▶ Start next".
 *
 * Card EC1 (owner, 15 Nov 2026): a centered dialog over the room view, the same kind as Settings (`.dialog-backdrop`,
 * a light dim, focus on "▶ Start next"; Esc, Close or a click outside close it; it closes itself after a minute). The
 * title is plain text (two lines at most), the link only a small ↗ beside it. It only ever appears after the video
 * ended, as a page dialog, never as a layer on the YouTube player. The Shorts view keeps its own small card in its
 * notes corner (card BH12), placed by room.ts `placeNotices` (`.end-card`).
 *
 * Card EC2: it never opens over another dialog. A video that ended while someone was in Settings (or writing feedback)
 * covered it, took the focus to "▶ Start next" (the next key press started a video) and one Esc closed both. It waits
 * until that dialog is closed, and does not come at all if the room moved on meanwhile.
 */
export function showNextCard(container: HTMLElement, title: string, url: string | null, startNext: () => void, last = false): void {
  closeNextCard();
  if (document.documentElement.classList.contains('shorts-view')) {
    if (!last) shortsCard(container, title, url, startNext);
    return;
  }
  // The dialog and its styles come with a small chunk (the room page's JS and CSS budget): it opens once that is in.
  // A newer card or the next video in between cancels it (`opening`).
  const mine = ++opening;
  void styles().then(async (chunk) => {
    while (chunk && mine === opening && document.querySelector(OTHER_DIALOG)) {
      waiting = true;
      await new Promise((done) => setTimeout(done, LOOK_AGAIN_MS));
    }
    if (mine !== opening || !chunk) return;
    closeNextCard();
    const close = chunk.openDialog(title, url, startNext, () => {
      if (shown?.close === close) shown = null;
    }, last);
    shown = { kind: last ? 'last' : 'dialog', title, close };
  });
}

let opening = 0;
let styled: Promise<typeof import('./end-card-css.ts') | null> | null = null;
const styles = () => (styled ??= loadChunk(() => import('./end-card-css.ts')));

/** The Shorts view's small card, as before EC1: it waits in the notes corner beside the upright video. */
function shortsCard(container: HTMLElement, title: string, url: string | null, startNext: () => void): void {
  const close = el('button', { type: 'button', class: 'btn small-btn' }, t('close'));
  const next = el('button', { type: 'button', class: 'btn small-btn primary' }, t('startNext'));
  const card = el(
    'div',
    { class: 'end-card next-card', role: 'dialog', 'aria-label': t('videoEnded') },
    el('h3', {}, t('videoEnded')),
    el('p', { class: 'end-name' }, el('span', { class: 'end-upnext' }, t('endUpNext')), ' ', url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', title: t('endOpenLink') }, title) : title),
    el('div', { class: 'end-actions' }, next, close),
  );
  const timer = setTimeout(() => done(), AUTO_CLOSE_MS);
  function done(): void {
    clearTimeout(timer);
    card.remove();
    if (shown?.close === done) shown = null;
  }
  close.addEventListener('click', done);
  next.addEventListener('click', () => {
    done();
    startNext();
  });
  container.append(card);
  shown = { kind: 'shorts', title, close: done };
}

/** Test Lab `endcard.show` (registered by room.ts, which loads this chunk on the command's first run); arg "last". */
export function labShow(arg = ''): string {
  if (waiting) return JSON.stringify({ waiting: true });
  if (shown) return JSON.stringify({ open: shown.kind, title: shown.title, focus: document.activeElement?.className ?? null });
  const wrap = document.querySelector<HTMLElement>('.player-wrap') ?? document.body;
  // QA6 (1): "last" opens the end-of-queue card ("Nothing else in the queue", "↻ Watch again").
  const last = arg.trim() === 'last';
  showNextCard(wrap, 'A walk through the old harbour at night, filmed in one long take from the pier to the lighthouse', last ? null : 'https://example.com/video', () => {}, last);
  return JSON.stringify({ opening: true });
}
