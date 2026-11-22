// Card FILM1 (Research LB1): "🔎 Find film details", the host's opt-in. Pressing it (and only that) sends the film
// page's title to our Worker (`POST /api/film/search`), which cleans it and asks TMDB; the host confirms the match
// ("✓ Yes, that's it") or picks another / types the name. The room then keeps only the TMDB id (`{t:'film'}`), and
// FR1's results card and RC2's recap ask our Worker for that film's poster, genres and "3 films like this"
// (`GET /api/film/movie`, cached there 30 days). Every card with TMDB data carries TMDB's credit. A lazy chunk that
// film-rate.ts and recap.ts import too (Vite puts it in one shared file, so its fake switch and memory are shared).

import { cleanFilmTitle, fakeFilmDetails, fakeFilmSearch, posterUrl, readFilmDetails, readFilmSearch, tmdbPage, type FilmDetails, type FilmHit, type FilmSearchAnswer } from '@swm/shared/film-data';
import { wordsRequest } from '@swm/shared/youtube-search';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import './film-rate.css';
import './film-details.css';

/** This chunk's own words (EN + TR; `check-game-text.mjs` checks the keys match). */
const TEXT = {
  en: {
    title: 'Find film details',
    intro: 'Our server looks the film up on TMDB by its name, to show its poster, genres and films like it. Nothing about you is sent.',
    searching: 'Looking it up…',
    isIt: 'Is this the film?',
    yes: '✓ Yes, that’s it',
    no: 'Not this one',
    others: 'Other matches',
    none: 'No film found for “{q}”. Type its name:',
    name: 'The film’s name',
    search: 'Search',
    off: 'Film details are not available yet.',
    busy: 'Too many lookups just now. Try again in a minute.',
    failed: 'The lookup didn’t work. Try again.',
    remove: 'Remove the film details',
    close: 'Close',
    credit: 'Film data: TMDB',
    attribution: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    likeThis: 'Next time? 3 films like this',
    minutes: '{n} min',
    poster: 'Poster of {title}',
  },
  tr: {
    title: 'Film bilgisini bul',
    intro: 'Sunucumuz filmi adıyla TMDB’de arar; afişini, türlerini ve benzer filmleri göstermek için. Senin hakkında hiçbir şey gönderilmez.',
    searching: 'Aranıyor…',
    isIt: 'Film bu mu?',
    yes: '✓ Evet, bu',
    no: 'Bu değil',
    others: 'Diğer sonuçlar',
    none: '“{q}” için film bulunamadı. Adını yaz:',
    name: 'Filmin adı',
    search: 'Ara',
    off: 'Film bilgisi henüz kullanılamıyor.',
    busy: 'Az önce çok arama yapıldı. Bir dakika sonra yine dene.',
    failed: 'Arama olmadı. Yine dene.',
    remove: 'Film bilgisini kaldır',
    close: 'Kapat',
    credit: 'Film verisi: TMDB',
    attribution: 'Bu ürün TMDB API’sini kullanır ama TMDB tarafından onaylanmış ya da sertifikalandırılmış değildir.',
    likeThis: 'Bir dahaki sefere? Buna benzer 3 film',
    minutes: '{n} dk',
    poster: '{title} afişi',
  },
};
type Key = keyof (typeof TEXT)['en'];
const tx = (key: Key, params: Record<string, string | number> = {}) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

/** Test Lab `film.details`: answers come from the made-up films, no request leaves the page. */
let fake = false;
export function setFakeFilms(on: boolean): void {
  fake = on;
}
/** How many lookups this page sent to our Worker (Test Lab state; the e2e checks it stays 0 before the host's press). */
let requests = 0;

async function search(words: string): Promise<FilmSearchAnswer> {
  if (fake) {
    const clean = cleanFilmTitle(words);
    return clean ? { query: clean.title, items: fakeFilmSearch(clean.title) } : { query: words, items: [] };
  }
  requests++;
  try {
    const response = await fetch(`/api/film/search?hl=${lang() === 'tr' ? 'tr' : 'en'}`, wordsRequest(words));
    if (response.status === 400) return { query: words, items: [] };
    return readFilmSearch(await response.json());
  } catch {
    return { error: 'failed' };
  }
}

/** One film's details (kept in memory per language; a failed lookup is asked again next time). */
const known = new Map<string, Promise<FilmDetails | null>>();
export function filmDetails(id: number): Promise<FilmDetails | null> {
  if (fake) return Promise.resolve(fakeFilmDetails(id) ?? null);
  const key = `${id}:${lang()}`;
  let entry = known.get(key);
  if (!entry) {
    requests++;
    entry = fetch(`/api/film/movie?id=${id}&hl=${lang() === 'tr' ? 'tr' : 'en'}`)
      .then((r) => r.json())
      .then((json) => {
        const answer = readFilmDetails(json);
        return 'film' in answer ? answer.film : null;
      })
      .catch(() => null);
    entry.then((film) => {
      if (!film) known.delete(key);
    });
    known.set(key, entry);
  }
  return entry;
}

function poster(hit: FilmHit, size: 'w92' | 'w185'): HTMLElement {
  if (!hit.poster) return el('span', { class: 'fd-poster fd-blank', 'aria-hidden': 'true' }, '🎬');
  return el('img', { class: 'fd-poster', src: posterUrl(hit.poster, size), alt: tx('poster', { title: hit.title }), loading: 'lazy', referrerpolicy: 'no-referrer' });
}
const yearText = (hit: FilmHit) => (hit.year ? ` (${hit.year})` : '');
function credit(): HTMLElement {
  return el('a', { class: 'fd-credit', href: 'https://www.themoviedb.org/', target: '_blank', rel: 'noopener noreferrer', title: tx('attribution') }, tx('credit'));
}

/**
 * The film's strip for FR1's results and RC2's recap: poster, title (year), genres · minutes, the TMDB credit, and with
 * `similar` the "3 films like this" (each a link to its TMDB page). Fills itself when the details arrive; stays empty
 * (hidden) when they don't.
 */
export function filmStrip(id: number, options: { similar?: boolean; light?: boolean } = {}): HTMLElement {
  const box = el('div', { class: `fd-strip${options.light ? ' fd-light' : ''}`, hidden: '' });
  void filmDetails(id).then((film) => {
    if (!film) return;
    const meta = [film.genres.join(', '), film.runtime ? tx('minutes', { n: film.runtime }) : ''].filter(Boolean).join(' · ');
    box.append(poster(film, 'w92'), el('div', { class: 'fd-info' }, el('a', { class: 'fd-name', href: tmdbPage(film.id), target: '_blank', rel: 'noopener noreferrer' }, `${film.title}${yearText(film)}`), meta ? el('span', { class: 'fd-meta' }, meta) : null, credit()));
    if (options.similar && film.similar.length) {
      box.append(
        el(
          'div',
          { class: 'fd-like' },
          el('span', { class: 'fd-meta' }, tx('likeThis')),
          el('div', { class: 'fd-like-row' }, ...film.similar.map((s) => el('a', { class: 'fd-like-one', href: tmdbPage(s.id), target: '_blank', rel: 'noopener noreferrer' }, poster(s, 'w92'), el('span', {}, `${s.title}${yearText(s)}`)))),
        ),
      );
    }
    box.hidden = false;
  });
  return box;
}

export interface FinderContext {
  /** The film page's title (or the file's name) the lookup starts from. */
  title: string;
  /** The item's confirmed film now (null: none). */
  current: number | null;
  /** Confirms (an id) or removes (`null`) the film for everyone. */
  send: (film: number | null) => void;
}

let backdrop: HTMLElement | null = null;
let phase: 'searching' | 'pick' | 'none' | 'error' | null = null;
let hits: FilmHit[] = [];
let shownHit = 0;

/** Test Lab `film.details.state`. */
export function finderState(): { open: boolean; phase: string | null; shown: FilmHit | null; hits: number; requests: number; fake: boolean } {
  return { open: !!backdrop, phase, shown: phase === 'pick' ? (hits[shownHit] ?? null) : null, hits: hits.length, requests, fake };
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
export function openFinder(ctx: FinderContext): void {
  closeFinder();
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
