import { describe, expect, it } from 'vitest';
import { TITLE_MAX_AGE_MS } from './room-logic.ts';
import { freshSongMemory, rankSongResults, SONG_MAX_AGE_MS, songCacheAt, songFromLine, songKey, songLinesFrom, songMemoryDue, SONG_LIST_MAX } from './song-list.ts';
import type { SearchResult } from './youtube-search.ts';

describe('songFromLine (card MUS3)', () => {
  it('keeps "Artist – Title" with any dash', () => {
    expect(songFromLine('Queen - Bohemian Rhapsody')).toEqual({ q: 'Queen – Bohemian Rhapsody' });
    expect(songFromLine('Queen — Bohemian Rhapsody')).toEqual({ q: 'Queen – Bohemian Rhapsody' });
  });
  it('turns "Title by Artist" around', () => {
    expect(songFromLine('Yellow by Coldplay')).toEqual({ q: 'Coldplay – Yellow' });
  });
  it('drops numbering and bullets', () => {
    expect(songFromLine('1. Queen - Bohemian Rhapsody')?.q).toBe('Queen – Bohemian Rhapsody');
    expect(songFromLine('03 - Daft Punk - One More Time')?.q).toBe('Daft Punk – One More Time');
    expect(songFromLine('• Adele - Hello')?.q).toBe('Adele – Hello');
    expect(songFromLine('#12 Adele - Hello')?.q).toBe('Adele – Hello');
  });
  it('reads a length at the end', () => {
    expect(songFromLine('Adele - Hello 4:55')).toEqual({ q: 'Adele – Hello', len: 295 });
    expect(songFromLine('Adele - Hello (4:55)')).toEqual({ q: 'Adele – Hello', len: 295 });
  });
  it('reads a table copied from a music app', () => {
    expect(songFromLine('1\tHello\tAdele\t25\t4:55')).toEqual({ q: 'Hello – Adele', len: 295 });
  });
  it('refuses links, headers, bare numbers and empty lines', () => {
    expect(songFromLine('https://example.com/x')).toBeNull();
    expect(songFromLine('Title')).toBeNull();
    expect(songFromLine('12')).toBeNull();
    expect(songFromLine('   ')).toBeNull();
  });
  it('a long run of spaces or a huge line finishes fast (no slow patterns)', () => {
    const start = performance.now();
    songFromLine('a' + ' '.repeat(100_000) + 'x');
    songFromLine('a by ' + '  '.repeat(50_000) + 'b');
    songFromLine('1' + ' '.repeat(100_000) + '3:45');
    songLinesFrom(Array.from({ length: 2000 }, () => 'a' + ' '.repeat(500) + '- b').join('\n'));
    expect(performance.now() - start).toBeLessThan(500);
  });
  it('keeps "Stand by Me" whole when the artist comes after the last "by"', () => {
    expect(songFromLine('Stand by Me by Ben E. King')).toEqual({ q: 'Ben E. King – Stand by Me' });
  });
  it('cuts a very long line', () => {
    expect(songFromLine('a'.repeat(500))!.q.length).toBe(120);
  });
});

describe('songLinesFrom', () => {
  it('reads a pasted list', () => {
    const list = songLinesFrom('1. Queen - Bohemian Rhapsody\n2. Adele - Hello\n\n3. Yellow by Coldplay\n');
    expect(list).toEqual([{ q: 'Queen – Bohemian Rhapsody' }, { q: 'Adele – Hello' }, { q: 'Coldplay – Yellow' }]);
  });
  it('needs two songs', () => {
    expect(songLinesFrom('Queen - Bohemian Rhapsody')).toBeNull();
    expect(songLinesFrom('Queen - Bohemian Rhapsody\n\n')).toBeNull();
  });
  it('is never a list when a line is a link (the link paths handle those)', () => {
    expect(songLinesFrom('Adele - Hello\nhttps://youtu.be/dQw4w9WgXcQ')).toBeNull();
  });
  it('refuses long prose without song shapes', () => {
    const prose = 'This is a long sentence about the film we watched last night and how much we liked it.\nAnother long sentence follows here with many many words in it to make it long enough.';
    expect(songLinesFrom(prose)).toBeNull();
  });
  it('takes short plain lines (titles only)', () => {
    expect(songLinesFrom('Bohemian Rhapsody\nHello\nYellow')).toHaveLength(3);
  });
  it('keeps one of the same song and at most 50', () => {
    expect(songLinesFrom('Adele - Hello\nadele – hello\nQueen - Bohemian Rhapsody')).toHaveLength(2);
    const many = Array.from({ length: 80 }, (_, i) => `Artist ${i} - Song ${i}`).join('\n');
    expect(songLinesFrom(many)).toHaveLength(SONG_LIST_MAX);
  });
});

describe('songKey', () => {
  it('is one key for one song', () => {
    expect(songKey('Queen - Bohemian Rhapsody (Remastered 2011)')).toBe(songKey('queen – bohemian rhapsody'));
    expect(songKey('Adele - Hello [Official Video]')).toBe(songKey('Adele – Hello'));
    expect(songKey('Tarkan - Şımarık')).toBe(songKey('tarkan simarik'));
    expect(songKey('Calvin Harris - Summer feat. Someone')).toBe(songKey('Calvin Harris - Summer'));
  });
  it('keeps a live version apart', () => {
    expect(songKey('Queen - Love of My Life (Live)')).not.toBe(songKey('Queen - Love of My Life'));
  });
});

describe('rankSongResults', () => {
  const r = (id: string, title: string, channel: string, duration: number | null = 200, live = false): SearchResult => ({ id: id.padEnd(11, 'x'), title, channel, duration, live });
  it('puts the art track first, live versions and covers last', () => {
    const ranked = rankSongResults(
      [r('a', 'Hello (Live at the BBC)', 'BBC Music'), r('b', 'Hello cover', 'Someone'), r('c', 'Hello', 'Adele - Topic'), r('d', 'Adele - Hello', 'AdeleVEVO')],
      'Adele – Hello',
    );
    expect(ranked.map((x) => x.id[0])).toEqual(['c', 'd', 'a', 'b'].slice(0, 4));
  });
  it('a known length pushes a far-off video down', () => {
    const ranked = rankSongResults([r('a', 'Hello', 'X', 600), r('b', 'Hello', 'Y', 296)], 'Adele – Hello', 295);
    expect(ranked[0]!.id[0]).toBe('b');
  });
  it('keeps at most five, in YouTube order on ties', () => {
    const ranked = rankSongResults(Array.from({ length: 8 }, (_, i) => r(String(i), 'Song', 'Ch')), 'A – Song');
    expect(ranked.map((x) => x.id[0])).toEqual(['0', '1', '2', '3', '4']);
  });
});

it('the song memory keeps YouTube data as long as a title (30 days)', () => {
  expect(SONG_MAX_AGE_MS).toBe(TITLE_MAX_AGE_MS);
});

describe('songCacheAt (card YT-SONG30, gap 1: a copy keeps the time YouTube answered)', () => {
  const now = Date.UTC(2026, 11, 6);
  const day = 86_400_000;
  const hits = [{ id: 'abcdefghijk', title: 'Song' }];
  it('reads the time of the search from the cached body, not the time of the copy', () => {
    expect(songCacheAt({ at: now - 20 * day, hits }, now)).toBe(now - 20 * day);
  });
  it('a body 20 days old leaves 10 days, so the title stays at most 30 days from the search', () => {
    const at = songCacheAt({ at: now - 20 * day, hits }, now)!;
    expect(now + 10 * day - at).toBe(TITLE_MAX_AGE_MS);
  });
  it('an old bare list, a missing or future time, or one past 30 days is searched again', () => {
    expect(songCacheAt(hits, now)).toBeNull();
    expect(songCacheAt({ hits }, now)).toBeNull();
    expect(songCacheAt({ at: 'x', hits }, now)).toBeNull();
    expect(songCacheAt({ at: now + day, hits }, now)).toBeNull();
    expect(songCacheAt({ at: now - TITLE_MAX_AGE_MS - 1, hits }, now)).toBeNull();
    expect(songCacheAt(null, now)).toBeNull();
  });
});

describe('freshSongMemory (card YT-SONG30, gap 2: the alarm forgets old song lookups)', () => {
  const now = Date.UTC(2026, 11, 6);
  const day = 86_400_000;
  const hits = [{ id: 'abcdefghijk', title: 'Song' }];
  it('drops entries YouTube answered more than 30 days ago and keeps the rest', () => {
    const memory = { old: { at: now - 31 * day, hits }, edge: { at: now - TITLE_MAX_AGE_MS, hits }, fresh: { at: now - day, hits } };
    expect(Object.keys(freshSongMemory(memory, now))).toEqual(['edge', 'fresh']);
  });
  it('is the same object when nothing goes (no storage write)', () => {
    const memory = { fresh: { at: now - day, hits } };
    expect(freshSongMemory(memory, now)).toBe(memory);
  });
  it('drops an entry of unknown age', () => {
    expect(freshSongMemory({ bad: { at: Number.NaN, hits } }, now)).toEqual({});
  });
  it('wakes the room when the oldest entry turns 30 days old', () => {
    expect(songMemoryDue({ a: { at: now - day }, b: { at: now - 5 * day } })).toBe(now - 5 * day + TITLE_MAX_AGE_MS);
    expect(songMemoryDue({})).toBeNull();
  });
});
