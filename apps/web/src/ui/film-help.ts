import { debugHooks } from '../debug-lab.ts';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/**
 * Card EXT9-2 (owner's evening, 23 Nov 2026: a betting banner filled the film's place; friends only got out through
 * 👁 / 🎯 in the top bar, which nobody noticed). Design: docs/internal/design/film-ads.md (option A). On the film page a
 * small card in the film's top-left corner asks "Not the film?" with the two ways out, right where the wrong picture
 * is: since card ALT3 as two first steps (below): "Start the video" while no video is found, then "Is this your film?"
 * for FILM_HELP_MS once one is. Using either way out
 * (here or in the top bar) or ✕ keeps it away for that film. A child of `.player-wrap`, so it is an island of the
 * overlay (seen and clicked through the hole). Only the film page loads this chunk.
 * Card QA7 (4): hidden while the film page is in full screen (EXT-FS: the page root with our layer, the room's
 * `.fake-fs`), where it sat over the film's corner; back after it, while still within its time.
 */
export const FILM_HELP_MS = 20_000;

export interface FilmHelpHost {
  pick: () => void;
  page: () => void;
  /** The top bar's 🎯 / 👁: using them counts too. */
  topButtons: HTMLElement[];
  itemId: () => string | null;
  /** The page or the pick is open. */
  busy: () => boolean;
  film: () => boolean;
  /** Since when the film is open (ms, 0 = not open). */
  since: () => number;
  videoFound: () => boolean;
  /** Card NIGHT1: the film page's own HTTP error (404, 500 …), 0 when none. */
  pageStatus: () => number;
  layout: () => void;
}

/** Builds the card; returns the tick the room calls twice a second. */
export function createFilmHelp(wrap: HTMLElement, host: FilmHelpHost): () => void {
  const pick = el('button', { type: 'button', class: 'btn small-btn primary' });
  const peek = el('button', { type: 'button', class: 'btn small-btn' });
  const close = el('button', { type: 'button', class: 'icon-btn film-help-close' }, '✕');
  const step = el('span', { class: 'film-help-step', 'aria-hidden': 'true' });
  const text = el('span', {});
  const help = el('div', { id: 'film-help', class: 'film-help', role: 'note' }, el('div', { class: 'film-help-text' }, step, text), pick, peek, close);
  /**
   * Card ALT3 (first steps on the film page, every build): step 1 while no video is found ("Start the video": press
   * play on the site's player; 👁 to close what covers it), step 2 once one is ("Is this your film?" with 🎯 right
   * there) for FILM_HELP_MS after it was found.
   */
  let stepNow: 1 | 2 = 1;
  /** Card NIGHT1: step 1 says the page answered with an error (a wrong or removed link) instead of "press play". */
  let statusNow = 0;
  let foundAt = 0;
  help.hidden = true;
  wrap.append(help);
  const label = () => {
    pick.textContent = `🎯 ${t('pick')}`;
    peek.textContent = `👁 ${t('peek')}`;
    pick.title = t('pickTitle');
    peek.title = t('peekTitle');
    step.textContent = stepNow === 1 ? '1' : '2';
    text.textContent = stepNow === 2 ? t('filmHelp') : statusNow ? t('filmStepError', { code: String(statusNow) }) : t('filmStepStart');
    pick.hidden = stepNow === 1;
    help.dataset.step = String(stepNow);
    close.title = t('close');
    close.setAttribute('aria-label', t('close'));
  };
  label();
  window.addEventListener('langchange', label);
  let closedFor: string | null = null;
  const fullscreen = () => !!wrap.closest('.theater')?.matches(':fullscreen, .fake-fs');
  const show = (on: boolean) => {
    if (help.hidden === !on) return;
    help.hidden = !on;
    host.layout();
  };
  for (const button of [pick, peek, close, ...host.topButtons]) {
    button.addEventListener('click', () => {
      closedFor = host.itemId();
      show(false);
      if (button === pick) host.pick();
      else if (button === peek) host.page();
    });
  }
  // 🐞 Test Lab (card EXT9-2).
  debugHooks.register('film-help', () => ({
    commands: [
      {
        id: 'ext.filmHelp',
        tab: 'status',
        run: () => JSON.stringify({ shown: !help.hidden, step: stepNow, status: statusNow, text: text.textContent, closedFor, fullscreen: fullscreen(), since: host.since(), videoFound: host.videoFound() }),
      },
    ],
  }));
  return () => {
    if (!host.film()) {
      foundAt = 0;
      return show(false);
    }
    const found = host.videoFound();
    if (!found) foundAt = 0;
    else foundAt ||= Date.now();
    const next = found ? 2 : 1;
    const status = host.pageStatus() >= 400 ? host.pageStatus() : 0;
    if (next !== stepNow || status !== statusNow) {
      stepNow = next;
      statusNow = status;
      label();
      if (!help.hidden) host.layout();
    }
    show(!host.busy() && !fullscreen() && closedFor !== host.itemId() && (!found || Date.now() - foundAt < FILM_HELP_MS));
  };
}
