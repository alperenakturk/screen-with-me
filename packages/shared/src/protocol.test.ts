import { describe, expect, it } from 'vitest';
import { AVATAR_PAGES, PROTOCOL_VERSION, REMOVED_AVATARS, isAvatar, isDrawnAvatar, replaceRemovedAvatar, AVATAR_GRID, AVATARS, DRAWN_AVATARS, avatarPageOf, avatarText, cleanChatText, cleanName, cleanText, cleanTitle, expectedPosition, fitRate, PRESET_RATES, stepRateFor, isPublicMedia, isShortMedia, waitPausePosition, WAIT_REWIND_S, parseClientMessage, personOf, type PlaybackState } from './protocol.ts';

const playing: PlaybackState = {
  item: { id: 'a1', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' }, title: null, by: 'Ali' },
  paused: false,
  position: 10,
  rate: 1,
  updatedAt: 1_000_000,
};

describe('expectedPosition', () => {
  it('advances while playing, scaled by rate', () => {
    expect(expectedPosition(playing, 1_002_000)).toBe(12);
    expect(expectedPosition({ ...playing, rate: 2 }, 1_002_000)).toBe(14);
  });

  it('stays put while paused', () => {
    expect(expectedPosition({ ...playing, paused: true }, 1_009_000)).toBe(10);
  });
});

describe('parseClientMessage', () => {
  const parse = (m: unknown) => parseClientMessage(JSON.stringify(m));

  it('accepts valid messages and cleans names', () => {
    expect(parse({ t: 'hello', v: 2, name: '  Ali   Veli ' })).toEqual({ t: 'hello', v: 2, name: 'Ali Veli' });
    expect(parse({ t: 'seek', position: 3.5, at: 123 })).toEqual({ t: 'seek', position: 3.5, at: 123 });
    expect(parse({ t: 'enqueue', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } })).toEqual({
      t: 'enqueue',
      media: { kind: 'youtube', id: 'dQw4w9WgXcQ' },
    });
    expect(parse({ t: 'move', id: 'abc', to: 3 })).toEqual({ t: 'move', id: 'abc', to: 3 });
    expect(parse({ t: 'next', from: 'abc' })).toEqual({ t: 'next', from: 'abc' });
    // ROOM-IDLE: `past` is kept only as true; anything else is dropped.
    expect(parse({ t: 'next', from: 'abc', end: true, past: true })).toEqual({ t: 'next', from: 'abc', end: true, past: true });
    expect(parse({ t: 'next', from: 'abc', past: 'yes' })).toEqual({ t: 'next', from: 'abc' });
    expect(parse({ t: 'react', emoji: '🔥' })).toEqual({ t: 'react', emoji: '🔥' });
    expect(parse({ t: 'chat', text: ' selam\n\nnasılsın ' })).toEqual({ t: 'chat', text: 'selam nasılsın' });
  });

  it('lets large connection offers through for voice and live streams only', () => {
    const sdp = 'v=0\r\n' + 'a=x\r\n'.repeat(1500);
    for (const t of ['signal', 'live-signal']) {
      expect(parse({ t, to: 'abc12345', data: { sdp: { type: 'offer', sdp } } })).toEqual({ t, to: 'abc12345', data: { sdp: { type: 'offer', sdp } } });
    }
    expect(parse({ t: 'chat', text: 'x'.repeat(5000) })).toBeNull();
  });

  it('keeps the optional ad flag on ready messages', () => {
    expect(parse({ t: 'ready', ready: false, ad: true })).toEqual({ t: 'ready', ready: false, ad: true });
    expect(parse({ t: 'ready', ready: true })).toEqual({ t: 'ready', ready: true });
    expect(parse({ t: 'ready', ready: true, ad: 'evet' })).toEqual({ t: 'ready', ready: true });
    // Card SH1 (2): `primed` is an item id; anything else is dropped.
    expect(parse({ t: 'ready', ready: true, primed: 'abc123' })).toEqual({ t: 'ready', ready: true, primed: 'abc123' });
    expect(parse({ t: 'ready', ready: true, primed: { x: 1 } })).toEqual({ t: 'ready', ready: true });
  });

  it('accepts pages with a cleaned title, and drops titles for other media', () => {
    expect(parse({ t: 'load', media: { kind: 'page', url: 'https://film.example/izle' }, title: '  Film\n  İzle ' })).toEqual({
      t: 'load',
      media: { kind: 'page', url: 'https://film.example/izle' },
      title: 'Film İzle',
    });
    expect(parse({ t: 'load', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' }, title: 'fake' })).toEqual({
      t: 'load',
      media: { kind: 'youtube', id: 'dQw4w9WgXcQ' },
    });
    expect(parse({ t: 'load', media: { kind: 'page', url: 'chrome://settings' } })).toBeNull();
  });

  it('validates voice and rtc messages (only rtc may carry a big SDP)', () => {
    expect(parse({ t: 'voice', on: true, mic: true, track: 'a1b2' })).toEqual({ t: 'voice', on: true, mic: true, track: 'a1b2' });
    expect(parse({ t: 'voice', on: 'yes' })).toBeNull();
    expect(parse({ t: 'voice', on: false, track: '../x' })).toEqual({ t: 'voice', on: false });
    // CAM1: "camera changing…" only as a plain true; anything else is dropped.
    expect(parse({ t: 'voice', on: true, mic: true, cam: true, switching: true })).toEqual({ t: 'voice', on: true, mic: true, cam: true, switching: true });
    expect(parse({ t: 'voice', on: true, cam: true, switching: 'yes' })).toEqual({ t: 'voice', on: true, cam: true });
    // Card VC1: deafened is an optional flag; anything but `true` is dropped.
    expect(parse({ t: 'voice', on: true, mic: false, deaf: true })).toEqual({ t: 'voice', on: true, mic: false, deaf: true });
    expect(parse({ t: 'voice', on: true, deaf: 'yes' })).toEqual({ t: 'voice', on: true });
    const sdp = 'v=0\r\n' + 'a=x\r\n'.repeat(1500);
    expect(parse({ t: 'rtc', id: 1, op: 'publish', sdp, mid: '0', track: 'mic1' })).toMatchObject({ op: 'publish', mid: '0' });
    expect(parse({ t: 'rtc', id: 2, op: 'publish', sdp: 'hello', mid: '0', track: 'mic1' })).toBeNull();
    expect(parse({ t: 'rtc', id: 3, op: 'pull', from: 'abc12345' })).toEqual({ t: 'rtc', id: 3, op: 'pull', from: 'abc12345' });
    expect(parse({ t: 'rtc', id: 0, op: 'session' })).toBeNull();
    expect(parse({ t: 'rtc', id: 4, op: 'close', mids: ['1', 'x y'] })).toEqual({ t: 'rtc', id: 4, op: 'close', mids: ['1'] });
    expect(parse({ t: 'signal', to: 'abc12345', data: { sdp: { type: 'offer', sdp } } })).toMatchObject({ t: 'signal', to: 'abc12345' });
    expect(parse({ t: 'signal', to: 'abc12345', data: { candidate: { candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host', sdpMid: '0', sdpMLineIndex: 0, evil: 1 } } })).toEqual({
      t: 'signal',
      to: 'abc12345',
      data: { candidate: { candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host', sdpMid: '0', sdpMLineIndex: 0 } },
    });
    expect(parse({ t: 'signal', to: 'abc12345', data: { sdp: { type: 'pranswer', sdp } } })).toBeNull();
    // VC2: the optional connection id is kept when short letters / digits, dropped otherwise.
    expect(parse({ t: 'signal', to: 'abc12345', data: { sdp: { type: 'answer', sdp }, c: 'k3x9ab' } })).toEqual({ t: 'signal', to: 'abc12345', data: { sdp: { type: 'answer', sdp }, c: 'k3x9ab' } });
    expect(parse({ t: 'signal', to: 'abc12345', data: { candidate: { candidate: 'candidate:1' }, c: 'k3x9ab' } })).toEqual({ t: 'signal', to: 'abc12345', data: { candidate: { candidate: 'candidate:1' }, c: 'k3x9ab' } });
    expect(parse({ t: 'signal', to: 'abc12345', data: { sdp: { type: 'offer', sdp }, c: '<b>' } })).toEqual({ t: 'signal', to: 'abc12345', data: { sdp: { type: 'offer', sdp } } });
    expect(parse({ t: 'signal', to: 'abc12345', data: { html: '<b>' } })).toBeNull();
    // BH2: a viewer asks the streamer for a fresh offer; only the bare flag survives.
    expect(parse({ t: 'live-signal', to: 'abc12345', data: { ask: true, evil: 1 } })).toEqual({ t: 'live-signal', to: 'abc12345', data: { ask: true } });
    expect(parse({ t: 'live-signal', to: 'abc12345', data: { ask: 'yes' } })).toBeNull();
    // Büyük ama rtc olmayan mesaj hâlâ reddedilir.
    expect(parse({ t: 'chat', text: 'a'.repeat(6000) })).toBeNull();
  });

  it('accepts only the listed emoji gaps and the home message', () => {
    expect(parse({ t: 'settings', reactionGap: 3 })).toEqual({ t: 'settings', reactionGap: 3 });
    expect(parse({ t: 'settings', reactionGap: 7 })).toBeNull();
    expect(parse({ t: 'settings', reactionGap: '3' })).toBeNull();
    expect(parse({ t: 'home', extra: 'x' })).toEqual({ t: 'home' });
  });

  it('accepts a known avatar and silently drops an unknown one', () => {
    expect(parse({ t: 'hello', v: 3, name: 'Ali', avatar: 'elf' })).toEqual({ t: 'hello', v: 3, name: 'Ali', avatar: 'elf' });
    expect(parse({ t: 'hello', v: 3, name: 'Ali', avatar: '<img src=x>' })).toEqual({ t: 'hello', v: 3, name: 'Ali' });
  });

  it('accepts rename, kick and a valid client id', () => {
    expect(parse({ t: 'hello', v: 3, name: 'Ali', cid: 'abcd1234efgh' })).toEqual({ t: 'hello', v: 3, name: 'Ali', cid: 'abcd1234efgh' });
    expect(parse({ t: 'hello', v: 3, name: 'Ali', cid: 'x' })).toEqual({ t: 'hello', v: 3, name: 'Ali' });
    // APP3: a phone connecting again with its screen locked says so; anything but `true` is nothing.
    expect(parse({ t: 'hello', v: 3, name: 'Alex', away: true })).toEqual({ t: 'hello', v: 3, name: 'Alex', away: true });
    expect(parse({ t: 'hello', v: 3, name: 'Alex', away: 'yes' })).toEqual({ t: 'hello', v: 3, name: 'Alex' });
    expect(parse({ t: 'hello', v: 3, name: 'Alex', away: false })).toEqual({ t: 'hello', v: 3, name: 'Alex' });
    expect(parse({ t: 'away', on: true, until: 5 })).toEqual({ t: 'away', on: true });
    expect(parse({ t: 'away', on: false })).toEqual({ t: 'away', on: false });
    expect(parse({ t: 'away', on: 1 })).toBeNull();
    expect(parse({ t: 'away' })).toBeNull();
    // PARTY1: the party lights are on or off, nothing else gets through; not a room rule, so never in `settings`.
    expect(parse({ t: 'party', on: true, by: 'Alex', color: 'red' })).toEqual({ t: 'party', on: true });
    expect(parse({ t: 'party', on: false })).toEqual({ t: 'party', on: false });
    expect(parse({ t: 'party', on: 'yes' })).toBeNull();
    expect(parse({ t: 'party' })).toBeNull();
    expect(parse({ t: 'settings', party: true })).toBeNull();
    expect(parse({ t: 'lab', op: 'away-fast' })).toEqual({ t: 'lab', op: 'away-fast' });
    expect(parse({ t: 'rename', name: ' Veli ', avatar: 'dwarf' })).toEqual({ t: 'rename', name: 'Veli', avatar: 'dwarf' });
    expect(parse({ t: 'rename', name: '' })).toBeNull();
    expect(parse({ t: 'kick', id: 'abc12345' })).toEqual({ t: 'kick', id: 'abc12345' });
    expect(parse({ t: 'kick', id: '../x' })).toBeNull();
    expect(parse({ t: 'unban', id: 'abc12345' })).toEqual({ t: 'unban', id: 'abc12345' });
    expect(parse({ t: 'unban', id: 42 })).toBeNull();
  });

  it('accepts drawn avatars from every avatar page, and shows them as emoji in text', () => {
    expect(parse({ t: 'rename', name: 'Ali', avatar: 'wizard' })).toEqual({ t: 'rename', name: 'Ali', avatar: 'wizard' });
    expect(parse({ t: 'rename', name: 'Ali', avatar: 'armadillo' })).toEqual({ t: 'rename', name: 'Ali', avatar: 'armadillo' });
    expect(parse({ t: 'rename', name: 'Ali', avatar: 'speedster' })).toEqual({ t: 'rename', name: 'Ali' });
    expect(parse({ t: 'rename', name: 'Ali', avatar: 'toString' })).toEqual({ t: 'rename', name: 'Ali' });
    expect(avatarText('wizard')).toBe('🧙');
    expect(avatarText('🦊')).toBe('🦊');
    expect(avatarText(undefined)).toBe('');
  });

  it('R20: removed avatars are unknown and a saved one is replaced once with a themed one', () => {
    for (const id of REMOVED_AVATARS) {
      expect(isAvatar(id)).toBe(false);
      expect(isDrawnAvatar(id)).toBe(false);
      expect((parseClientMessage(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name: 'Sam', avatar: id })) as { avatar?: string } | null)?.avatar).toBeUndefined();
      const swap = replaceRemovedAvatar(id);
      expect(swap && (AVATAR_PAGES[0] as readonly string[]).includes(swap)).toBe(true);
    }
    // Anything else stays as it is; a fixed pick is used when given.
    expect(replaceRemovedAvatar('wizard')).toBeNull();
    expect(replaceRemovedAvatar(undefined)).toBeNull();
    expect(replaceRemovedAvatar('squid', () => 'elf')).toBe('elf');
    expect(REMOVED_AVATARS).toHaveLength(32);
  });

  it('puts every drawn avatar on exactly one page, and once in the picker grid', () => {
    const all = AVATAR_PAGES.flat() as readonly string[];
    for (const id of Object.keys(DRAWN_AVATARS)) expect(all.filter((a) => a === id)).toHaveLength(1);
    expect(new Set(all).size).toBe(all.length);
    // Card R27: the picker's one grid holds every avatar once, mixed (not the pages' order), and the order is fixed.
    expect([...AVATAR_GRID].sort()).toEqual([...AVATARS].sort());
    expect(new Set(AVATAR_GRID).size).toBe(AVATAR_GRID.length);
    expect(AVATAR_GRID).not.toEqual(AVATARS);
    const firstHalf = new Set(AVATAR_GRID.slice(0, Math.ceil(AVATAR_GRID.length / 2)));
    expect(AVATAR_PAGES.every((page) => page.some((id) => firstHalf.has(id)))).toBe(true);
    expect(AVATAR_GRID.slice(0, 5)).toMatchInlineSnapshot(`
      [
        "sorceress",
        "hero",
        "samurai",
        "horseman",
        "veiled",
      ]
    `);
    expect(avatarPageOf('armadillo')).toBe(1);
    expect(avatarPageOf('chemist')).toBe(0);
    expect(avatarPageOf('nope')).toBe(0);
  });

  it('accepts partial settings (host modes, schedule) and votes', () => {
    expect(parse({ t: 'settings', waitForAll: false })).toEqual({ t: 'settings', waitForAll: false });
    expect(parse({ t: 'settings', hostOnly: true, lockQueue: false })).toEqual({ t: 'settings', hostOnly: true, lockQueue: false });
    expect(parse({ t: 'settings', startsAt: 1_900_000_000_000 })).toEqual({ t: 'settings', startsAt: 1_900_000_000_000 });
    expect(parse({ t: 'settings', startsAt: null })).toEqual({ t: 'settings', startsAt: null });
    expect(parse({ t: 'settings', hostOnly: 'yes' })).toBeNull();
    expect(parse({ t: 'settings' })).toBeNull();
    expect(parse({ t: 'vote', id: 'abc123def456', up: true })).toEqual({ t: 'vote', id: 'abc123def456', up: true });
    expect(parse({ t: 'vote', id: 'abc123def456' })).toBeNull();
  });

  it('accepts starting a known in-room game or ending it, nothing else', () => {
    expect(parse({ t: 'game', kind: 'draw', id: 'x' })).toEqual({ t: 'game', kind: 'draw' });
    expect(parse({ t: 'game', end: true, kind: 'xox' })).toEqual({ t: 'game', end: true });
    expect(parse({ t: 'game', kind: 'chess' })).toBeNull();
    expect(parse({ t: 'game' })).toBeNull();
  });

  it('accepts the built-in sync test as media', () => {
    expect(parse({ t: 'load', media: { kind: 'test', url: 'ignored' } })).toEqual({ t: 'load', media: { kind: 'test' } });
  });

  it('accepts pins with an optional, cleaned and shortened note', () => {
    expect(parse({ t: 'pin' })).toEqual({ t: 'pin' });
    expect(parse({ t: 'pin', note: '  burayı	 anlamadım ' })).toEqual({ t: 'pin', note: 'burayı anlamadım' });
    expect(parse({ t: 'pin', note: 'x'.repeat(200) })).toEqual({ t: 'pin', note: 'x'.repeat(60) });
    expect(parse({ t: 'pin', note: 42 })).toEqual({ t: 'pin' });
    expect(parse({ t: 'unpin', id: 'abc123def456' })).toEqual({ t: 'unpin', id: 'abc123def456' });
    expect(parse({ t: 'unpin', id: '<script>' })).toBeNull();
  });

  it('accepts emojis from every reaction page, nothing else', () => {
    expect(parse({ t: 'react', emoji: '😂' })).toEqual({ t: 'react', emoji: '😂' });
    expect(parse({ t: 'react', emoji: '💩' })).toEqual({ t: 'react', emoji: '💩' });
    expect(parse({ t: 'react', emoji: '👻' })).toEqual({ t: 'react', emoji: '👻' });
    expect(parse({ t: 'react', emoji: '🍕' })).toBeNull();
  });

  it('accepts real-sized stickers but keeps other messages small', () => {
    // 160 px webp ya da küçük bir GIF birkaç on KB eder; genel 4 KB sınırına takılmamalı.
    const data = 'data:image/webp;base64,' + 'A'.repeat(50_000);
    expect(parse({ t: 'sticker-add', data })).toEqual({ t: 'sticker-add', data });
    expect(parse({ t: 'sticker-add', data: 'data:image/gif;base64,' + 'A'.repeat(300_000) })).toBeNull();
    expect(parse({ t: 'chat', text: 'x', pad: 'A'.repeat(50_000) })).toBeNull();
  });

  it('accepts an image in chat (with or without text), but only raster data URLs of sticker size', () => {
    const image = 'data:image/webp;base64,' + 'A'.repeat(150_000);
    expect(parse({ t: 'chat', text: '', image })).toEqual({ t: 'chat', text: '', image });
    expect(parse({ t: 'chat', text: '  look  ', image })).toEqual({ t: 'chat', text: 'look', image });
    expect(parse({ t: 'chat', text: 'x', image: 'data:image/svg+xml;base64,AAAA' })).toBeNull();
    expect(parse({ t: 'chat', text: 'x', image: 'https://example.com/a.png' })).toBeNull();
    expect(parse({ t: 'chat', text: '', image: 'data:image/png;base64,' + 'A'.repeat(300_000) })).toBeNull();
    // Without an image, a chat message still needs text and stays small.
    expect(parse({ t: 'chat', text: '' })).toBeNull();
  });

  it('strips unknown fields from media', () => {
    expect(parse({ t: 'load', media: { kind: 'youtube', id: 'dQw4w9WgXcQ', evil: '<script>' } })).toEqual({
      t: 'load',
      media: { kind: 'youtube', id: 'dQw4w9WgXcQ' },
    });
  });

  it.each([
    'not json',
    '[]',
    JSON.stringify({ t: 'hello', v: 1, name: '   ' }),
    JSON.stringify({ t: 'seek', position: -1, at: 1 }),
    JSON.stringify({ t: 'seek', position: Number.MAX_VALUE, at: 1 }),
    JSON.stringify({ t: 'rate', rate: 16, position: 1, at: 1 }),
    JSON.stringify({ t: 'load', media: { kind: 'youtube', id: '<script>' } }),
    JSON.stringify({ t: 'load', media: { kind: 'html5', url: 'javascript:alert(1)' } }),
    JSON.stringify({ t: 'move', id: 'abc', to: 1.5 }),
    JSON.stringify({ t: 'move', id: 'abc', to: -1 }),
    JSON.stringify({ t: 'dequeue', id: '../../etc' }),
    JSON.stringify({ t: 'react', emoji: '🍕' }),
    JSON.stringify({ t: 'chat', text: '   ' }),
    JSON.stringify({ t: 'nuke' }),
    JSON.stringify({ t: 'hello', v: 1, name: 'x'.repeat(5000) }),
  ])('rejects %s', (raw) => {
    expect(parseClientMessage(raw)).toBeNull();
  });

  it('truncates long names and chat messages', () => {
    expect(parse({ t: 'hello', v: 1, name: 'x'.repeat(100) })).toEqual({ t: 'hello', v: 1, name: 'x'.repeat(32) });
    expect(cleanChatText('ğ'.repeat(400))).toBe('ğ'.repeat(300));
  });
});

describe('One text cleaner (security L1)', () => {
  it('removes zero-width and direction characters, so names cannot look like someone else', () => {
    expect(cleanName('Al​ex')).toBe('Alex');
    expect(cleanName('‮Alex')).toBe('Alex');
    expect(cleanName('Alex⁦ (host)⁩')).toBe('Alex (host)');
    expect(cleanName('﻿Alex')).toBe('Alex');
    expect(cleanName('​​')).toBeNull();
  });

  it('a right-to-left override can no longer reverse a chat line', () => {
    expect(cleanChatText('see ‮gnp.exe')).toBe('see gnp.exe');
    expect(cleanChatText('tab\there\nand line')).toBe('tab here and line');
  });

  it('keeps emoji built with a zero-width joiner and flag tags', () => {
    expect(cleanText('👨‍👩‍👧 family', 40)).toBe('👨‍👩‍👧 family');
    const england = '🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
    expect(cleanText(england, 40)).toBe(england);
    // A joiner between letters is not an emoji: it goes.
    expect(cleanText('a‍b', 40)).toBe('ab');
  });

  it('drops a split surrogate pair and cuts by code point, never inside an emoji', () => {
    expect(cleanText('ok\ud83d', 40)).toBe('ok');
    expect(cleanText('\ude00ok', 40)).toBe('ok');
    expect(cleanText('😀😀😀', 2)).toBe('😀😀');
  });

  it('titles go through the same cleaner', () => {
    expect(cleanTitle('A‮ title​')).toBe('A title');
  });

  it('pin notes and guesses are cleaned too', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'pin', note: 'great‮ scene' }))).toEqual({ t: 'pin', note: 'great scene' });
  });
});

describe('Safer media links (security L4)', () => {
  const file = (url: string) => isPublicMedia({ kind: 'html5', url });
  const page = (url: string) => isPublicMedia({ kind: 'page', url });
  it('a video file must be a public https address', () => {
    expect(file('https://cdn.example.com/film.mp4')).toBe(true);
    expect(file('http://cdn.example.com/film.mp4')).toBe(false);
    expect(file('https://user:secret@cdn.example.com/film.mp4')).toBe(false);
  });
  it('no device on the viewer\'s own network', () => {
    for (const url of ['https://192.168.1.1/a.mp4', 'https://10.0.0.5/a.mp4', 'https://127.0.0.1/a.mp4', 'https://[::1]/a.mp4', 'https://localhost/a.mp4', 'https://printer.local/a.mp4', 'https://nas/a.mp4', 'https://router.home.arpa/a.mp4', 'https://0x7f.1/a.mp4']) {
      expect(file(url), url).toBe(false);
    }
  });
  it('film pages may be http but follow the same host rules; other kinds are not touched', () => {
    expect(page('http://films.example.org/watch/1')).toBe(true);
    expect(page('http://192.168.0.10/')).toBe(false);
    expect(page('https://admin:pw@films.example.org/')).toBe(false);
    expect(isPublicMedia({ kind: 'youtube', id: 'aqz-KE-bpKQ' })).toBe(true);
  });
});

describe('personOf (R11)', () => {
  it('tells people apart by the person key, falling back to name + avatar', () => {
    const a = { pk: '0123456789abcdef', name: 'Alex', avatar: 'wizard' };
    const b = { pk: 'fedcba9876543210', name: 'Alex', avatar: 'wizard' };
    expect(personOf(a)).not.toBe(personOf(b));
    expect(personOf({ ...a, name: 'Alex 2' })).toBe(personOf(a));
    expect(personOf({ name: 'Alex', avatar: 'wizard' })).toBe(personOf({ name: 'Alex', avatar: 'wizard' }));
    expect(personOf({ name: 'Alex' })).not.toBe(personOf(a));
  });
});

// Card SH1 (2): the "everyone ready" wait in a video's first seconds waits at 0:00, so nobody loses the start.
describe('waitPausePosition', () => {
  const started = { ...playing, position: 0 };
  it('holds a wait in the first seconds at 0:00', () => {
    expect(waitPausePosition(started, 1_001_500)).toBe(0);
    expect(waitPausePosition(started, 1_000_000 + (WAIT_REWIND_S * 1000 - 100))).toBe(0);
  });
  it('waits where the video is once it is past its start', () => {
    expect(waitPausePosition(started, 1_000_000 + WAIT_REWIND_S * 1000 + 500)).toBeCloseTo(WAIT_REWIND_S + 0.5);
    expect(waitPausePosition(playing, 1_002_000)).toBe(12);
  });
  it('a Short still held in its lead-in waits at 0:00', () => {
    expect(waitPausePosition({ ...started, updatedAt: 1_001_500 }, 1_000_200)).toBe(0);
  });
});

describe('isShortMedia', () => {
  it('is true for a YouTube Short and any TikTok, false for other videos', () => {
    expect(isShortMedia({ kind: 'youtube', id: 'dQw4w9WgXcQ', short: true })).toBe(true);
    expect(isShortMedia({ kind: 'tiktok', id: '6718335390845095173' })).toBe(true);
    expect(isShortMedia({ kind: 'youtube', id: 'dQw4w9WgXcQ' })).toBe(false);
  });
});

describe('speed picker (card UI2)', () => {
  const file = { kind: 'html5', url: 'https://example.com/a.mp4' } as const;
  const youtube = { kind: 'youtube', id: 'aqz-KE-bpKQ' } as const;
  it('keeps a custom speed on 0.05 steps between 0.25× and 3× for a file', () => {
    expect(fitRate(file, 1.3)).toBe(1.3);
    expect(fitRate(file, 1.33)).toBe(1.35);
    expect(fitRate(file, 0.1)).toBe(0.25);
    expect(fitRate(file, 4)).toBe(3);
    expect(fitRate(file, Number.NaN)).toBe(1);
  });
  it('snaps a custom speed to the nearest of YouTube\'s own', () => {
    expect(fitRate(youtube, 1.3)).toBe(1.25);
    expect(fitRate(youtube, 1.4)).toBe(1.5);
    expect(fitRate(youtube, 3)).toBe(2);
    expect(PRESET_RATES.every((r) => fitRate(youtube, r) === r)).toBe(true);
  });
  it('steps by 0.05 on a file and by YouTube\'s own speeds on YouTube, stopping at the ends', () => {
    expect(stepRateFor(file, 1, 1)).toBe(1.05);
    expect(stepRateFor(file, 1.05, -1)).toBe(1);
    expect(stepRateFor(file, 3, 1)).toBe(3);
    expect(stepRateFor(file, 0.25, -1)).toBe(0.25);
    expect(stepRateFor(youtube, 1, 1)).toBe(1.25);
    expect(stepRateFor(youtube, 1, -1)).toBe(0.75);
    expect(stepRateFor(youtube, 2, 1)).toBe(2);
    expect(stepRateFor(youtube, 0.25, -1)).toBe(0.25);
  });
  it('keeps TikTok and Vimeo at 1×', () => {
    expect(fitRate({ kind: 'tiktok', id: '1' } as never, 2)).toBe(1);
    expect(stepRateFor({ kind: 'vimeo', id: '1' } as never, 1, 1)).toBe(1);
  });
});

describe('chat-react (CHAT1)', () => {
  it('copies a valid reaction and drops the rest', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'chat-react', id: 'abc123', emoji: '😂', extra: 1 }))).toEqual({ t: 'chat-react', id: 'abc123', emoji: '😂' });
    expect(parseClientMessage(JSON.stringify({ t: 'chat-react', id: 'abc123', sticker: '0123456789ab' }))).toEqual({ t: 'chat-react', id: 'abc123', sticker: '0123456789ab' });
    expect(parseClientMessage(JSON.stringify({ t: 'chat-react', id: 'abc123', emoji: '❤️' }))).toEqual({ t: 'chat-react', id: 'abc123', emoji: '❤️' });
    expect(parseClientMessage(JSON.stringify({ t: 'chat-react', id: 'abc123', emoji: '<b>' }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'chat-react', id: 'a b', emoji: '😂' }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'chat-react', emoji: '😂' }))).toBeNull();
  });
});

describe('song list messages (card MUS3)', () => {
  const parse = (m: unknown) => parseClientMessage(JSON.stringify(m));
  it('takes 1 to 50 songs, cleaned, with sane lengths', () => {
    expect(parse({ t: 'songs', list: [{ q: ' Adele‮ – Hello ', len: 295 }, { q: 'x' }, { q: 'Queen – Yes', len: 99999 }] })).toEqual({ t: 'songs', list: [{ q: 'Adele – Hello', len: 295 }, { q: 'Queen – Yes' }] });
    expect(parse({ t: 'songs', list: [] })).toBeNull();
    expect(parse({ t: 'songs', list: Array.from({ length: 51 }, () => ({ q: 'A – B' })) })).toBeNull();
    expect(parse({ t: 'songs', list: [{ q: 5 }] })).toBeNull();
    expect(parse({ t: 'songs', list: [{ q: 'a'.repeat(500) }] })).toEqual({ t: 'songs', list: [{ q: 'a'.repeat(120) }] });
  });
  it('a 50-song list of long lines fits in one message', () => {
    const list = Array.from({ length: 50 }, () => ({ q: 'ş'.repeat(120), len: 300 }));
    expect(parse({ t: 'songs', list })).not.toBeNull();
  });
  it('a song op needs an item id and find / other', () => {
    expect(parse({ t: 'song', id: 'abc123def456', op: 'other' })).toEqual({ t: 'song', id: 'abc123def456', op: 'other' });
    expect(parse({ t: 'song', id: 'abc123def456', op: 'delete' })).toBeNull();
  });
  it('a client can never send a song still to find as media', () => {
    expect(parse({ t: 'enqueue', media: { kind: 'song' } })).toBeNull();
  });
});

describe('waiting for a friend and a pause with a reason (card APP16)', () => {
  it('takes only the known reasons and no extra fields', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'hold', why: 'tea', by: 'Sam' }))).toEqual({ t: 'hold', why: 'tea' });
    expect(parseClientMessage(JSON.stringify({ t: 'hold', why: 'door' }))).toEqual({ t: 'hold', why: 'door' });
    // Card APP20: a held hand is on or off, nothing else.
    expect(parseClientMessage(JSON.stringify({ t: 'touch', on: true, to: 'x' }))).toEqual({ t: 'touch', on: true });
    expect(parseClientMessage(JSON.stringify({ t: 'touch', on: 1 }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'hold', why: 'minute' }))).toEqual({ t: 'hold', why: 'minute' });
    // "friend" is the room's own: nobody can say it for the room.
    for (const why of ['friend', '', 'TEA', 3, null, undefined, '<b>']) expect(parseClientMessage(JSON.stringify({ t: 'hold', why }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ t: 'go', lead: 0 }))).toEqual({ t: 'go' });
    expect(parseClientMessage(JSON.stringify({ t: 'expect', at: 1 }))).toEqual({ t: 'expect' });
  });
});

describe('both say yes (card APP17)', () => {
  const parse = (m: unknown) => parseClientMessage(JSON.stringify(m));
  it('takes cards, and an answer to one of them, and nothing more', () => {
    const cards = [{ id: 'aaaaaaaaaaa', title: 'One' }, { id: 'bbbbbbbbbbb', title: 'Two' }];
    expect(parse({ t: 'both', op: 'open', cards: cards.map((c) => ({ ...c, url: 'x' })), by: 'Sam' })).toEqual({ t: 'both', op: 'open', cards });
    expect(parse({ t: 'both', op: 'open', cards: cards.slice(1) })).toBeNull();
    expect(parse({ t: 'both', op: 'say', id: 'r1abcdefghij', card: 3, yes: true, who: 'x' })).toEqual({ t: 'both', op: 'say', id: 'r1abcdefghij', card: 3, yes: true });
    for (const bad of [{ card: 20 }, { card: 1.5 }, { card: -1 }, { yes: 'no' }, { id: 7 }]) expect(parse({ t: 'both', op: 'say', id: 'r1abcdefghij', card: 3, yes: true, ...bad })).toBeNull();
    for (const op of ['join', 'leave', 'close']) expect(parse({ t: 'both', op, id: 'r1abcdefghij', x: 1 })).toEqual({ t: 'both', op, id: 'r1abcdefghij' });
    expect(parse({ t: 'both', op: 'peek', id: 'r1abcdefghij' })).toBeNull();
  });
});
