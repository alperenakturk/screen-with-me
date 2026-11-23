import { debugHooks } from '../debug-lab.ts';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';

/**
 * Card EXT9-2 (owner's evening, 23 Nov 2026: a betting banner filled the film's place; friends only got out through
 * 👁 / 🎯 in the top bar, which nobody noticed). Design: docs/internal/design/film-ads.md (option A). On the film page a
 * small card in the film's top-left corner asks "Not the film?" with the two ways out, right where the wrong picture
 * is: for the first FILM_HELP_MS of every film, and again while no video is found (after 10 s). Using either way out
 * (here or in the top bar) or ✕ keeps it away for that film. A child of `.player-wrap`, so it is an island of the
 * overlay (seen and clicked through the hole). Only the film page loads this chunk.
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
  layout: () => void;
}

/** Builds the card; returns the tick the room calls twice a second. */
export function createFilmHelp(wrap: HTMLElement, host: FilmHelpHost): () => void {
  const pick = el('button', { type: 'button', class: 'btn small-btn primary' });
  const peek = el('button', { type: 'button', class: 'btn small-btn' });
  const close = el('button', { type: 'button', class: 'icon-btn film-help-close' }, '✕');
  const text = el('span', { class: 'film-help-text' });
  const help = el('div', { id: 'film-help', class: 'film-help', role: 'note' }, text, pick, peek, close);
  help.hidden = true;
  wrap.append(help);
  const label = () => {
    pick.textContent = `🎯 ${t('pick')}`;
    peek.textContent = `👁 ${t('peek')}`;
    pick.title = t('pickTitle');
    peek.title = t('peekTitle');
    text.textContent = t('filmHelp');
    close.title = t('close');
    close.setAttribute('aria-label', t('close'));
  };
  label();
  window.addEventListener('langchange', label);
  let closedFor: string | null = null;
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
        run: () => JSON.stringify({ shown: !help.hidden, closedFor, since: host.since(), videoFound: host.videoFound() }),
      },
    ],
  }));
  return () => {
    if (!host.film()) return show(false);
    const age = Date.now() - host.since();
    show(!host.busy() && closedFor !== host.itemId() && (age < FILM_HELP_MS || (!host.videoFound() && age > 10_000)));
  };
}
