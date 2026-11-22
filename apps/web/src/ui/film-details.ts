// Card FILM1 (Research LB1): "🔎 Find film details", the host's opt-in. Pressing it (and only that) sends the film
// page's title to our Worker (`POST /api/film/search`), which cleans it and asks TMDB; the host confirms the match
// ("✓ Yes, that's it") or picks another / types the name. The room then keeps only the TMDB id (`{t:'film'}`), and
// FR1's results card and RC2's recap ask our Worker for that film's poster, genres and "3 films like this"
// (`GET /api/film/movie`, cached there 30 days). Every card with TMDB data carries TMDB's credit. A lazy chunk loaded only
// by room.ts; the strip, the answers and the texts it shares with FR1 and the recap live in film-strip.ts.

import type { FilmHit } from '@swm/shared/film-data';
import type { QueueItem } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { credit, lookups, poster, search, tx, yearText } from './film-strip.ts';
import './film-rate.css';

export { setFakeFilms } from './film-strip.ts';
/** The words the lookup starts from: the item's title, or a video file's (or film page's) name. */
function guess(item: QueueItem): string {
  if (item.title) return item.title;
  if (item.media.kind !== 'html5' && item.media.kind !== 'page') return '';
  try {
    return decodeURIComponent(new URL(item.media.url).pathname.split('/').pop() ?? '');
  } catch {
    return '';
  }
}

let backdrop: HTMLElement | null = null;
let phase: 'searching' | 'pick' | 'none' | 'error' | null = null;
let hits: FilmHit[] = [];
let shownHit = 0;

/** Test Lab `film.details.state`. */
export function finderState(): { open: boolean; phase: string | null; shown: FilmHit | null; hits: number; requests: number; fake: boolean } {
  return { open: !!backdrop, phase, shown: phase === 'pick' ? (hits[shownHit] ?? null) : null, hits: hits.length, ...lookups() };
}

function onKey(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !backdrop) return;
  event.stopPropagation();
  closeFinder();
}

export function closeFinder(): void {
  backdrop?.remove();
  backdrop = null;
  phase = null;
  document.removeEventListener('keydown', onKey, true);
}

function button(text: string, cls: string, onClick: () => void, extra: Record<string, string> = {}): HTMLButtonElement {
  const b = el('button', { type: 'button', class: cls, ...extra }, text);
  b.addEventListener('click', onClick);
  return b;
}

/** The host pressed "🔎 Find film details": the one moment a film's name goes to our server and on to TMDB. */
export function openFinder(item: QueueItem, send: (film: number | null) => void): void {
  closeFinder();
  const ctx = { title: guess(item), current: item.film ?? null, send };
  const card = el('div', { class: 'fr-card card fd-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': tx('title') });
  const x = button('✕', 'icon-btn fr-x', closeFinder, { 'aria-label': tx('close'), title: tx('close') });
  const head = el('div', { class: 'fr-head' }, el('span', { class: 'fr-ticket', 'aria-hidden': 'true' }, '🔎'), el('div', {}, el('b', {}, tx('title')), el('span', { class: 'fr-by' }, tx('intro'))), x);
  const body = el('div', { class: 'fr-body fd-body', 'aria-live': 'polite' });
  const field = el('input', { type: 'text', class: 'fd-field', maxlength: '100', 'aria-label': tx('name'), placeholder: tx('name'), enterkeyhint: 'search' });
  const go = button(tx('search'), 'btn fd-go', () => run(field.value));
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      run(field.value);
    }
  });
  const form = el('div', { class: 'fd-form' }, field, go);
  const foot = el('div', { class: 'fr-nav fd-foot' }, ctx.current !== null ? button(tx('remove'), 'btn fd-remove', () => (ctx.send(null), closeFinder())) : el('span', {}), el('span', { class: 'fd-attr' }, credit(), el('small', {}, tx('attribution'))));
  card.append(head, body, form, foot);

  let query = '';
  function draw(): void {
    if (phase === 'searching') return body.replaceChildren(el('p', { class: 'fr-hint', role: 'status' }, tx('searching')));
    if (phase === 'error') return body.replaceChildren(el('p', { class: 'fr-hint', role: 'status' }, tx(errorKey)));
    if (phase === 'none') {
      body.replaceChildren(el('p', { class: 'fr-hint', role: 'status' }, tx('none', { q: query })));
      field.focus({ preventScroll: true });
      return;
    }
    const hit = hits[shownHit]!;
    const others = hits.filter((_, i) => i !== shownHit);
    body.replaceChildren(
      el('h3', { class: 'fr-q' }, tx('isIt')),
      el('div', { class: 'fd-match' }, poster(hit, 'w185'), el('div', { class: 'fd-info' }, el('b', { class: 'fd-name' }, hit.title), hit.year ? el('span', { class: 'fd-meta' }, String(hit.year)) : null)),
      el(
        'div',
        { class: 'fr-nav' },
        button(tx('no'), 'btn fd-no', () => {
          if (shownHit + 1 < hits.length) {
            shownHit++;
            draw();
          } else {
            phase = 'none';
            draw();
          }
        }),
        button(tx('yes'), 'btn primary fd-yes', () => {
          ctx.send(hit.id);
          closeFinder();
        }),
      ),
      others.length ? el('div', { class: 'fd-others' }, el('span', { class: 'fd-meta' }, tx('others')), ...others.slice(0, 3).map((o) => button(`${o.title}${yearText(o)}`, 'fr-chip fd-other', () => ((shownHit = hits.indexOf(o)), draw())))) : '',
    );
    body.querySelector<HTMLElement>('.fd-yes')?.focus({ preventScroll: true });
  }
  let errorKey: 'off' | 'busy' | 'failed' = 'failed';
  let run_ = 0;
  async function run(words: string): Promise<void> {
    words = words.trim();
    if (!words) return;
    const mine = ++run_;
    query = words;
    phase = 'searching';
    draw();
    const answer = await search(words);
    if (mine !== run_ || !backdrop) return;
    if ('error' in answer) {
      errorKey = answer.error;
      phase = 'error';
    } else {
      hits = answer.items;
      shownHit = Math.max(0, hits.findIndex((h) => h.id === ctx.current));
      query = answer.query || words;
      if (!field.value) field.value = query.replace(/ \(\d{4}\)$/, '');
      phase = hits.length ? 'pick' : 'none';
    }
    draw();
  }

  backdrop = el('div', { class: 'dialog-backdrop fr-backdrop' });
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeFinder();
  });
  document.addEventListener('keydown', onKey, true);
  backdrop.append(card);
  document.body.append(backdrop);
  hits = [];
  shownHit = 0;
  x.focus({ preventScroll: true });
  if (ctx.title.trim()) void run(ctx.title);
  else {
    phase = 'none';
    draw();
  }
}
