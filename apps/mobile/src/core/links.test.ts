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
    expect(readLink('  ice   cream ', ORIGIN)).toEqual({ kind: 'words', text: 'ice cream' });
  });

  it('knows Vimeo and a video file, and shows their address without what hangs on it', () => {
    const vimeo = readLink('Watch this: https://vimeo.com/channels/staffpicks/76979871?share=copy', ORIGIN)!;
    expect(vimeo).toEqual({ kind: 'film', media: { kind: 'vimeo', id: '76979871' }, title: null });
    expect(tidyLink('x', vimeo)).toBe('https://vimeo.com/76979871');
    expect(tidyLink('x', readLink('https://vimeo.com/76979871/abcdef12', ORIGIN)!)).toBe('https://vimeo.com/76979871/abcdef12');
    const file = readLink('https://films.example/a/Night%20Train.mp4', ORIGIN)!;
    expect(file).toEqual({ kind: 'film', media: { kind: 'html5', url: 'https://films.example/a/Night%20Train.mp4' }, title: 'Night Train.mp4' });
    expect(tidyLink('x', file)).toBe('https://films.example/a/Night%20Train.mp4');
    expect(readLink('https://films.example/a/%E0%A4%A.m3u8', ORIGIN)).toMatchObject({ kind: 'film', title: '%E0%A4%A.m3u8' });
    // Not over an open line, not a whole channel, not a service whose player the app does not have.
    for (const other of ['http://films.example/a.mp4', 'https://vimeo.com/staff', 'https://www.tiktok.com/@sam/video/7000000000000000000', 'https://www.twitch.tv/videos/123456']) expect(readLink(other, ORIGIN), other).toEqual({ kind: 'other' });
  });

  it('knows a list of songs by its lines; one line is words, and lines with links are links', () => {
    expect(readLink('1. Queen - One\n2. Abba – Two 3:20\r\n', ORIGIN)).toEqual({ kind: 'songs', songs: [{ q: 'Queen – One' }, { q: 'Abba – Two', len: 200 }] });
    expect(readLink('Queen - One', ORIGIN)).toEqual({ kind: 'words', text: 'Queen - One' });
    expect(readLink('Queen - One\nhttps://youtu.be/dQw4w9WgXcQ', ORIGIN)).toEqual({ kind: 'video', id: 'dQw4w9WgXcQ', short: false });
    expect(tidyLink('Queen - One\nAbba – Two', readLink('Queen - One\nAbba – Two', ORIGIN)!)).toBe('');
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
    // Several at once only YouTube's can be; of others the first, and the field shows which.
    expect(readLink('https://vimeo.com/76979871 https://vimeo.com/76979872', ORIGIN)).toMatchObject({ kind: 'film', media: { id: '76979871' } });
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
