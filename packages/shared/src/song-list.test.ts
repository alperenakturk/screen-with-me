import { describe, expect, it } from 'vitest';
import { rankSongResults, songFromLine, songKey, songLinesFrom, SONG_LIST_MAX } from './song-list.ts';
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
