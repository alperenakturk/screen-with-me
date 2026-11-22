// Card FILM1: the shared part of film details: the texts, our Worker's answers (kept in memory; the Test Lab's fake
// switch), and the film strip that FR1's results card, the recap and the finder show. Imported statically by
// film-rate.ts, recap.ts and film-details.ts (the finder), never loaded on its own, so it never sits in the room page.

import { cleanFilmTitle, fakeFilmDetails, fakeFilmSearch, posterUrl, readFilmDetails, readFilmSearch, tmdbPage, type FilmDetails, type FilmHit, type FilmSearchAnswer } from '@swm/shared/film-data';
import { wordsRequest } from '@swm/shared/youtube-search';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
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
export type Key = keyof (typeof TEXT)['en'];
export const tx = (key: Key, params: Record<string, string | number> = {}) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

/** Test Lab `film.details`: answers come from the made-up films, no request leaves the page. */
let fake = false;
export function setFakeFilms(on: boolean): void {
  fake ||= on;
}
/** How many lookups this page sent to our Worker (Test Lab state; the e2e checks it stays 0 before the host's press). */
let requests = 0;
/** Test Lab state: whether answers are fake, and how many lookups this page sent. */
export const lookups = (): { requests: number; fake: boolean } => ({ requests, fake });

export async function search(words: string): Promise<FilmSearchAnswer> {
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

export function poster(hit: FilmHit, size: 'w92' | 'w185'): HTMLElement {
  if (!hit.poster) return el('span', { class: 'fd-poster fd-blank', 'aria-hidden': 'true' }, '🎬');
  return el('img', { class: 'fd-poster', src: posterUrl(hit.poster, size), alt: tx('poster', { title: hit.title }), loading: 'lazy', referrerpolicy: 'no-referrer' });
}
export const yearText = (hit: FilmHit) => (hit.year ? ` (${hit.year})` : '');
export function credit(): HTMLElement {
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

