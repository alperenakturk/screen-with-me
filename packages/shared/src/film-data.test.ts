import { describe, expect, it } from 'vitest';
import { cleanFilmTitle, fakeFilmDetails, fakeFilmSearch, FILM_SIMILAR, isPosterPath, parseFilmDetails, parseFilmSearch, posterUrl, readFilmDetails, readFilmSearch, tmdbSearchUrl } from './film-data.ts';
import { parseClientMessage } from './protocol.ts';
import { setItemFilm } from './room-logic.ts';
import { StatsTracker } from './recap.ts';

describe('cleanFilmTitle', () => {
  it('drops the site, "watch" and the year from a film page title', () => {
    expect(cleanFilmTitle('Watch The Lighthouse Keeper (2019) – Example Films')).toEqual({ title: 'The Lighthouse Keeper', year: 2019 });
    expect(cleanFilmTitle('Paper Moons | Example Stream')).toEqual({ title: 'Paper Moons' });
    expect(cleanFilmTitle('Night Train to Harbor 2017 Full Movie HD - example.net')).toEqual({ title: 'Night Train to Harbor', year: 2017 });
  });
  it('reads a file name', () => {
    expect(cleanFilmTitle('Salt.and.Static.2015.1080p.BluRay.x264.mkv')).toEqual({ title: 'Salt and Static', year: 2015 });
    expect(cleanFilmTitle('paper_moons.mp4')).toEqual({ title: 'paper moons' });
  });
  it('drops Turkish site words', () => {
    expect(cleanFilmTitle('Paper Moons izle Türkçe Dublaj')).toEqual({ title: 'Paper Moons' });
  });
  it('keeps a name that is a number and refuses an empty one', () => {
    expect(cleanFilmTitle('1917')?.title).toBe('1917');
    expect(cleanFilmTitle('   ')).toBeNull();
    expect(cleanFilmTitle('| - |')).toBeNull();
  });
  it('strips control characters and keeps it short', () => {
    expect(cleanFilmTitle('A\u0000B<script>')?.title).not.toMatch(/[<>\u0000]/);
    expect(cleanFilmTitle('x'.repeat(500))!.title.length).toBeLessThanOrEqual(100);
  });
});

describe('TMDB answers', () => {
  const movie = { id: 42, title: 'Paper Moons', release_date: '2021-03-01', poster_path: '/abcDEF123.jpg', adult: false, runtime: 95, genres: [{ id: 1, name: 'Comedy' }, { id: 2, name: 'Romance' }] };
  it('parses a search and drops adult and broken entries', () => {
    const hits = parseFilmSearch({ results: [movie, { id: 7, title: 'X', adult: true }, { id: 'no', title: 'Y' }, { id: 8, title: 'Z', poster_path: 'https://evil.example/a.jpg' }] });
    expect(hits).toEqual([{ id: 42, title: 'Paper Moons', year: 2021, poster: '/abcDEF123.jpg' }, { id: 8, title: 'Z' }]);
  });
  it('parses details with at most 3 films like it, never the film itself', () => {
    const recs = { results: [movie, ...[1, 2, 3, 4].map((i) => ({ id: 100 + i, title: `Film ${i}`, release_date: '2020-01-01' }))] };
    const film = parseFilmDetails(movie, recs)!;
    expect(film.genres).toEqual(['Comedy', 'Romance']);
    expect(film.runtime).toBe(95);
    expect(film.similar.map((s) => s.id)).toEqual([101, 102, 103]);
    expect(film.similar.length).toBe(FILM_SIMILAR);
    expect(parseFilmDetails({ id: 1, title: 'Adult', adult: true }, null)).toBeNull();
    expect(parseFilmDetails(movie, null)!.similar).toEqual([]);
  });
  it('poster paths only, on the TMDB image host', () => {
    expect(isPosterPath('/abc_DEF-123.jpg')).toBe(true);
    expect(isPosterPath('//evil.example/a.jpg')).toBe(false);
    expect(isPosterPath('/../a.jpg')).toBe(false);
    expect(posterUrl('/abc1.jpg')).toBe('https://image.tmdb.org/t/p/w185/abc1.jpg');
  });
  it('the search address carries no key and asks no adult titles', () => {
    const url = new URL(tmdbSearchUrl('Paper Moons', 'tr', 2021));
    expect(url.searchParams.get('include_adult')).toBe('false');
    expect(url.searchParams.get('language')).toBe('tr-TR');
    expect(url.searchParams.get('year')).toBe('2021');
    expect(url.searchParams.has('api_key')).toBe(false);
  });
  it('the client reads only known fields', () => {
    expect(readFilmSearch({ error: 'off' })).toEqual({ error: 'off' });
    expect(readFilmSearch({ query: 'q', items: [{ id: 1, title: 'A', poster: 'https://x/y.jpg', extra: 1 }] })).toEqual({ query: 'q', items: [{ id: 1, title: 'A' }] });
    expect(readFilmDetails({ film: { id: 2, title: 'B', genres: ['Drama', 3], similar: [{ id: 3, title: 'C' }] } })).toEqual({ film: { id: 2, title: 'B', genres: ['Drama'], similar: [{ id: 3, title: 'C' }] } });
    expect(readFilmDetails(null)).toEqual({ error: 'failed' });
  });
  it('the fake answers are made up and complete', () => {
    expect(fakeFilmSearch('lighthouse')[0]!.title).toBe('The Lighthouse Keeper');
    expect(fakeFilmDetails(900001)!.similar.length).toBe(FILM_SIMILAR);
  });
});

describe('the room keeps the film id', () => {
  it('validates the host message', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'film', itemId: 'abc', film: 42 }))).toEqual({ t: 'film', itemId: 'abc', film: 42 });
    expect(parseClientMessage(JSON.stringify({ t: 'film', itemId: 'abc', film: null }))).toEqual({ t: 'film', itemId: 'abc', film: null });
    expect(parseClientMessage(JSON.stringify({ t: 'film', itemId: 'abc', film: 1.5 }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'film', itemId: 'abc', film: '42' }))).toBeNull();
  });
  it('sets and removes it on the item', () => {
    const item = { id: 'i1', media: { kind: 'html5' as const, url: 'https://example.com/a.mp4' }, title: null, by: 'Alex' };
    const data = { state: { item, paused: true, position: 0, rate: 1, updatedAt: 0 }, queue: [] };
    const set = setItemFilm(data, 'i1', 42)!;
    expect(set.state.item!.film).toBe(42);
    expect('film' in setItemFilm(set, 'i1', null)!.state.item!).toBe(false);
    expect(setItemFilm(data, 'nope', 1)).toBeNull();
  });
  it('the recap carries the confirmed films', () => {
    const stats = new StatsTracker();
    stats.film(1);
    stats.film(2);
    stats.film(1);
    expect(stats.recap(Date.now(), 'r').films).toEqual([2, 1]);
    expect(new StatsTracker().recap(Date.now(), 'r').films).toBeUndefined();
  });
});
