import { describe, expect, it } from 'vitest';
import { inviteLink, readLink, readRoom, tidyLink, youtubePage } from './links.ts';

const ORIGIN = 'https://rooms.example.com';

describe('readRoom', () => {
  it('reads our links however they were copied, and a bare code', () => {
    for (const text of [
      'https://rooms.example.com/r/abc123',
      '  https://rooms.example.com/r/abc123?from=mail#x ',
      'rooms.example.com/r/abc123',
      'http://ROOMS.example.com/r/abc123/',
      'Come and watch: https://rooms.example.com/r/abc123 🍿',
      'abc123',
    ]) expect(readRoom(text, ORIGIN), text).toBe('abc123');
  });

  it('refuses links that only look like ours', () => {
    for (const text of [
      'https://www.reddit.com/r/friends',
      'https://rooms.example.com.evil.net/r/abc123',
      'https://evil.net/https://rooms.example.com/r/abc123',
      'https://evil.net/?u=rooms.example.com/r/abc123',
      'https://rooms.example.com@evil.net/r/abc123',
      'https://rooms.example.com:8443/r/abc123',
      'https://rooms.example.com/help',
      'https://rooms.example.com/r/ab',
      'https://rooms.example.com/r/%2e%2e%2fadmin',
      'ftp://rooms.example.com/r/abc123',
      'javascript:alert(1)//rooms.example.com/r/abc123',
      'come over', '', '   ', 'a'.repeat(5000),
    ]) expect(readRoom(text, ORIGIN), text.slice(0, 80)).toBeNull();
  });

  it('writes a link it can read', () => {
    expect(inviteLink(ORIGIN, 'abc123')).toBe('https://rooms.example.com/r/abc123');
    expect(readRoom(inviteLink(ORIGIN, 'a_B-9'), ORIGIN)).toBe('a_B-9');
  });
});

describe('readLink', () => {
  it('knows videos, Shorts, our rooms, other pages and plain words apart', () => {
    expect(readLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1', ORIGIN)).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', short: false });
    expect(readLink('https://youtu.be/dQw4w9WgXcQ?t=4', ORIGIN)).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', short: false });
    expect(readLink('https://youtube.com/shorts/dQw4w9WgXcQ?feature=share', ORIGIN)).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', short: true });
    expect(readLink('Look at this https://youtube.com/shorts/dQw4w9WgXcQ', ORIGIN)).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', short: true });
    expect(readLink('https://rooms.example.com/r/abc123', ORIGIN)).toEqual({ kind: 'room', id: 'abc123' });
    expect(readLink('https://www.reddit.com/r/friends', ORIGIN)).toEqual({ kind: 'other' });
    expect(readLink('https://vimeo.com/76979871', ORIGIN)).toEqual({ kind: 'other' });
    expect(readLink('  ice   cream ', ORIGIN)).toEqual({ kind: 'words', text: 'ice cream' });
  });

  it('knows a playlist or an album; a video out of one stays that video, and a private list nobody can read', () => {
    expect(readLink('Our list: https://www.youtube.com/playlist?list=PLabcdefghijklmnop&si=x', ORIGIN)).toEqual({ kind: 'list', id: 'PLabcdefghijklmnop' });
    expect(readLink('music.youtube.com/playlist?list=OLAK5uy_kAbCdEfGhIjKlMnOp', ORIGIN)).toEqual({ kind: 'list', id: 'OLAK5uy_kAbCdEfGhIjKlMnOp' });
    expect(readLink('https://www.youtube.com/playlist?list=WL', ORIGIN)).toEqual({ kind: 'other' });
  });

  it('knows several links in one go: each video once, and how many of them the app cannot play', () => {
    const text = 'https://youtu.be/dQw4w9WgXcQ\nhttps://youtube.com/shorts/aqz-KE-bpKQ, https://vimeo.com/76979871 https://youtu.be/dQw4w9WgXcQ https://example.com/film';
    expect(readLink(text, ORIGIN)).toEqual({ kind: 'many', videos: [{ id: 'dQw4w9WgXcQ', short: false }, { id: 'aqz-KE-bpKQ', short: true }], skipped: 2 });
    expect(readLink('https://youtu.be/dQw4w9WgXcQ https://vimeo.com/76979871', ORIGIN)).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', short: false });
    expect(readLink('https://vimeo.com/76979871 https://vimeo.com/76979872', ORIGIN)).toEqual({ kind: 'other' });
    // An invitation with a video beside it is still the invitation.
    expect(readLink('https://rooms.example.com/r/abc123 https://youtu.be/dQw4w9WgXcQ', ORIGIN)).toEqual({ kind: 'room', id: 'abc123' });
  });

  it('searches for words that happen to look like a code or an address', () => {
    // Eleven letters are a video's id on the site; here they are far more often a word.
    expect(readLink('documentary', ORIGIN)).toEqual({ kind: 'words', text: 'documentary' });
    expect(readLink('St. Vincent', ORIGIN)).toEqual({ kind: 'words', text: 'St. Vincent' });
    expect(readLink('mr.beast', ORIGIN)).toEqual({ kind: 'words', text: 'mr.beast' });
  });

  it('has nothing to say to an empty box', () => {
    for (const text of ['', '   ', '\u200b\n']) expect(readLink(text, ORIGIN)).toBeNull();
  });
});

describe('where somebody begins to look around on YouTube', () => {
  it('its first page, or what they had typed already', () => {
    expect(youtubePage('')).toBe('https://m.youtube.com/');
    expect(youtubePage('  cats & dogs ', ORIGIN)).toBe('https://m.youtube.com/results?search_query=cats%20%26%20dogs');
  });

  it('a link in the field is not searched for', () => {
    for (const text of ['https://youtu.be/aqz-KE-bpKQ', 'https://example.com/film', `${ORIGIN}/r/bp985er44q`]) expect(youtubePage(text, ORIGIN)).toBe('https://m.youtube.com/');
  });
});

describe('what the field shows of a link', () => {
  const tidy = (text: string) => { const found = readLink(text, 'https://example.org'); return found && tidyLink(text, found); };
  it('a video is its short address, without the marks YouTube hangs on it', () => {
    expect(tidy(' https://www.youtube.com/watch?v=aqz-KE-bpKQ&pp=ygUSYmxlbmRlciBvcGVuIG1vdmll ')).toBe('https://youtu.be/aqz-KE-bpKQ');
    expect(tidy('https://www.youtube.com/shorts/_cMxraX_5RE?si=abc')).toBe('https://youtube.com/shorts/_cMxraX_5RE');
  });
  it('anything else stays as it was typed', () => expect(tidy(' a quiet film ')).toBe('a quiet film'));
});
