import type { Report } from '@swm/shared/feedback';
import { describe, expect, it, vi } from 'vitest';
import { createSiteApi } from './site-api.ts';

const ORIGIN = 'https://rooms.example.com';
const answer = (body: unknown, ok = true) => async () => ({ ok, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });
const INFO = { saved: true, name: 'Friday crew', online: 2, count: 2, people: ['Alex', 'Sam'], faces: ['chef', null], playing: 'A film' };

describe('info', () => {
  it('asks for this room and copies what it knows', async () => {
    const fetch = vi.fn(answer({ ...INFO, extra: 1 }));
    expect(await createSiteApi(ORIGIN, fetch).info('abc123')).toEqual({
      name: 'Friday crew', count: 2, people: [{ name: 'Alex', avatar: 'chef' }, { name: 'Sam', avatar: null }], playing: 'A film', waits: false,
    });
    expect((await createSiteApi(ORIGIN, answer({ ...INFO, waits: true })).info('abc123'))!.waits).toBe(true);
    expect((await createSiteApi(ORIGIN, answer({ ...INFO, waits: 'yes' })).info('abc123'))!.waits).toBe(false);
    expect(fetch.mock.calls[0]![0 as never]).toBe(`${ORIGIN}/api/rooms/abc123/info`);
  });

  it('shows only the count of a room with a door, and copes with a server that knows no faces', async () => {
    expect(await createSiteApi(ORIGIN, answer({ ...INFO, people: [], faces: [], playing: null })).info('abc123')).toMatchObject({ count: 2, people: [], playing: null });
    expect((await createSiteApi(ORIGIN, answer({ ...INFO, faces: undefined })).info('abc123'))!.people[0]).toEqual({ name: 'Alex', avatar: null });
  });

  it('is null for anything else', async () => {
    for (const body of ['<html>', 'null', '[]', { count: 'x' }, { ...INFO, count: -1 }]) expect(await createSiteApi(ORIGIN, answer(body)).info('abc123')).toBeNull();
    expect(await createSiteApi(ORIGIN, answer(INFO, false)).info('abc123')).toBeNull();
    expect(await createSiteApi(ORIGIN, async () => { throw new Error('offline'); }).info('abc123')).toBeNull();
    expect(await createSiteApi(ORIGIN, answer(INFO)).info('../admin')).toBeNull();
  });

  it('cuts names that are longer than a room allows, and never more than three', async () => {
    const long = { ...INFO, name: 'n'.repeat(500), people: ['a'.repeat(500), 'b', 'c', 'd'], faces: [] };
    const info = (await createSiteApi(ORIGIN, answer(long)).info('abc123'))!;
    expect(info.name).toHaveLength(40);
    expect(info.people).toHaveLength(3);
    expect(info.people[0]!.name).toHaveLength(32);
  });
});

describe('search', () => {
  const item = { id: 'dQw4w9WgXcQ', title: 'Ice cream', channel: 'Lab', duration: 30, live: false, short: true };

  it('sends the words in the body, never in the address', async () => {
    const fetch = vi.fn(answer({ items: [item], next: 'CAUQ' }));
    expect(await createSiteApi(ORIGIN, fetch).search('  Ice cream ', { short: true, language: 'en' })).toEqual({ items: [item], next: 'CAUQ' });
    const [address, init] = fetch.mock.calls[0] as unknown as [string, { method: string; body: unknown }];
    expect(address).toBe(`${ORIGIN}/api/youtube/search?hl=en&short=1`);
    expect(init.method).toBe('POST');
    expect(String(init.body)).toContain('Ice');
  });

  it('asks for the next page', async () => {
    const fetch = vi.fn(answer({ items: [] }));
    await createSiteApi(ORIGIN, fetch).search('ice', { short: false, language: 'tr', page: 'CAUQ' });
    expect((fetch.mock.calls[0] as unknown as [string])[0]).toBe(`${ORIGIN}/api/youtube/search?hl=tr&page=CAUQ`);
  });

  it('says why there is nothing', async () => {
    for (const error of ['quota', 'off', 'busy', 'failed']) expect(await createSiteApi(ORIGIN, answer({ error })).search('ice', { short: false, language: 'en' })).toEqual({ error });
    expect(await createSiteApi(ORIGIN, answer('<html>')).search('ice', { short: false, language: 'en' })).toEqual({ error: 'failed' });
    expect(await createSiteApi(ORIGIN, async () => { throw new Error('offline'); }).search('ice', { short: false, language: 'en' })).toEqual({ error: 'failed' });
  });

  it('gives up after eight seconds', async () => {
    vi.useFakeTimers();
    try {
      const asked = createSiteApi(ORIGIN, () => new Promise(() => {})).search('ice', { short: false, language: 'en' });
      await vi.advanceTimersByTimeAsync(8000);
      expect(await asked).toEqual({ error: 'failed' });
    } finally { vi.useRealTimers(); }
  });
});

describe('the next videos of a row', () => {
  const asked = async (source: Parameters<ReturnType<typeof createSiteApi>['feed']>[0], kind: 'shorts' | 'videos', page: string | null = null) => {
    const fetch = vi.fn(answer({ items: [], next: 'CDIQ' }));
    await createSiteApi(ORIGIN, fetch).feed(source, { kind, language: 'tr', page });
    const [address, init] = fetch.mock.calls[0] as unknown as [string, { method: string; body: string } | undefined];
    return [address.replace(`${ORIGIN}/api/youtube/`, ''), init?.body];
  };
  it('asks where the site asks, for every kind of row a friend may have started', async () => {
    expect(await asked({ kind: 'pool', pool: 'animals' }, 'shorts')).toEqual(['pool?kind=animals&region=auto&hl=tr', undefined]);
    expect(await asked({ kind: 'pool', pool: 'music', region: 'JP' }, 'videos', 'CDIQ')).toEqual(['chart?kind=music&region=JP&hl=tr&page=CDIQ', undefined]);
    expect(await asked({ kind: 'like', id: 'dQw4w9WgXcQ' }, 'videos')).toEqual(['like?id=dQw4w9WgXcQ&videos=1&hl=tr', undefined]);
    expect(await asked({ kind: 'channel', c: '@lab&x', order: 'popular' }, 'shorts')).toEqual(['channel?c=%40lab%26x&order=popular&hl=tr', undefined]);
    expect(await asked({ kind: 'chanOf', id: 'dQw4w9WgXcQ', order: 'random' }, 'shorts')).toEqual(['channel?of=dQw4w9WgXcQ&hl=tr', undefined]);
  });
  it('words stay out of the address', async () => {
    expect(await asked({ kind: 'topic', q: 'ice & snow', region: 'JP', pool: 'music' }, 'shorts')).toEqual(['search?short=1&region=JP&cat=music&hl=tr', 'q=ice%20%26%20snow']);
    expect(await asked({ kind: 'topic', q: 'ice', region: 'world' }, 'videos')).toEqual(['search?long=1&hl=tr', 'q=ice']);
  });
  it('says why there is nothing', async () => {
    expect(await createSiteApi(ORIGIN, answer({ error: 'quota' })).feed({ kind: 'pool', pool: 'animals' }, { kind: 'shorts', language: 'en', page: null })).toEqual({ error: 'quota' });
    expect(await createSiteApi(ORIGIN, answer('<html>', false)).feed({ kind: 'pool', pool: 'animals' }, { kind: 'shorts', language: 'en', page: null })).toEqual({ error: 'failed' });
  });
});

describe('a playlist', () => {
  it('brings its videos in their order, Shorts too, or says why not', async () => {
    const item = { title: 'Ice', channel: 'Lab', duration: 30, live: false };
    const fetch = vi.fn(answer({ items: [{ ...item, id: 'bbbbbbbbbbb' }, { ...item, id: 'aaaaaaaaaaa', short: true }], next: 'CDIQ' }));
    const found = await createSiteApi(ORIGIN, fetch).playlist('PLabcdefghijklmnop', 'tr');
    expect((fetch.mock.calls[0] as unknown[])[0]).toBe(`${ORIGIN}/api/youtube/playlist?list=PLabcdefghijklmnop&hl=tr`);
    expect('items' in found && [found.items.map((i) => i.id), found.next]).toEqual([['bbbbbbbbbbb', 'aaaaaaaaaaa'], 'CDIQ']);
    expect(await createSiteApi(ORIGIN, answer({ error: 'quota' })).playlist('PLabcdefghijklmnop', 'en')).toEqual({ error: 'quota' });
  });
});

it('leaves Shorts out of a search for videos', async () => {
  const item = { title: 'Ice', channel: 'Lab', duration: 30, live: false };
  const answer = async () => ({ ok: true, text: async () => JSON.stringify({ items: [{ ...item, id: 'aaaaaaaaaaa', short: true }, { ...item, id: 'bbbbbbbbbbb' }] }) });
  const found = await createSiteApi(ORIGIN, answer).search('ice', { short: false, language: 'en' });
  expect('items' in found && found.items.map((i) => i.id)).toEqual(['bbbbbbbbbbb']);
});

describe('send', () => {
  const report: Report = { kind: 'report', reason: 'abuse', room: 'friday123', name: 'Alex', lines: ['x'] };
  const says = (status: number, body: unknown) => async () => ({ ok: status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

  it('goes to our server as our own site, everything in the body', async () => {
    const fetch = vi.fn(says(200, { ok: true }));
    expect(await createSiteApi(ORIGIN, fetch).send(report)).toBe('sent');
    const [address, init] = fetch.mock.calls[0] as unknown as [string, { method: string; headers: Record<string, string>; body: string }];
    expect(address).toBe(`${ORIGIN}/api/feedback`);
    expect(init).toMatchObject({ method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' } });
    expect(JSON.parse(init.body)).toEqual(report);
  });

  it('knows why not', async () => {
    const why = async (status: number, body: unknown) => createSiteApi(ORIGIN, says(status, body)).send(report);
    expect(await why(429, { error: 'busy' })).toBe('busy');
    expect(await why(200, { error: 'off' })).toBe('off');
    for (const [status, body] of [[502, { error: 'failed' }], [400, { error: 'bad' }], [403, 'Forbidden origin'], [200, '<html>'], [200, 'null'], [200, {}]] as const) expect(await why(status, body), String(status)).toBe('failed');
    expect(await createSiteApi(ORIGIN, async () => { throw new Error('offline'); }).send(report)).toBe('failed');
  });

  it('waits longer than for other questions, because the server asks somebody else too, but not for ever', async () => {
    vi.useFakeTimers();
    try {
      let done: string | null = null;
      void createSiteApi(ORIGIN, () => new Promise(() => {})).send(report).then((result) => { done = result; });
      await vi.advanceTimersByTimeAsync(15_000);
      expect(done).toBeNull();
      await vi.advanceTimersByTimeAsync(6000);
      expect(done).toBe('failed');
    } finally { vi.useRealTimers(); }
  });
});

describe('Vimeo and the radio', () => {
  const video = { id: '76979871', title: 'Night train', user: 'Lab', duration: 62, thumb: 'https://i.vimeocdn.com/video/1_295x166' };
  const station = { name: 'Blue Hour Jazz', url: 'https://radio.example/live', country: 'TR', tags: 'jazz, night' };

  it('sends the words in the body, never in the address', async () => {
    const fetch = vi.fn(answer({ items: [video] }));
    expect(await createSiteApi(ORIGIN, fetch).vimeo(' night & train ')).toEqual({ items: [video] });
    fetch.mockImplementation(answer({ items: [station] }));
    expect(await createSiteApi(ORIGIN, fetch).radio('jazz')).toEqual({ items: [station] });
    const calls = fetch.mock.calls as unknown as [string, { method: string; body: string }][];
    expect(calls.map(([address]) => address)).toEqual([`${ORIGIN}/api/vimeo/search`, `${ORIGIN}/api/radio/search`]);
    expect(calls.map(([, { method, body }]) => [method, body])).toEqual([['POST', 'q=night%20%26%20train'], ['POST', 'q=jazz']]);
  });

  it('checks what comes: no picture from elsewhere, no station without encryption, and a strange answer is a failure', async () => {
    expect(await createSiteApi(ORIGIN, answer({ items: [{ ...video, thumb: 'https://evil.example/a.jpg' }, { ...video, id: '1/../2' }] })).vimeo('a')).toEqual({ items: [{ ...video, thumb: null }] });
    expect(await createSiteApi(ORIGIN, answer({ items: [{ ...station, url: 'http://radio.example/live' }, { ...station, url: 'javascript:alert(1)' }] })).radio('a')).toEqual({ items: [] });
    for (const body of ['<html>', 'null', { items: 'x' }]) {
      expect(await createSiteApi(ORIGIN, answer(body)).vimeo('a')).toEqual({ error: 'failed' });
      expect(await createSiteApi(ORIGIN, answer(body)).radio('a')).toEqual({ error: 'failed' });
    }
    expect(await createSiteApi(ORIGIN, answer({ error: 'off' })).vimeo('a')).toEqual({ error: 'off' });
    expect(await createSiteApi(ORIGIN, answer({ error: 'busy' })).radio('a')).toEqual({ error: 'busy' });
  });

  it('knows whether Vimeo can be searched at all; no answer is a no', async () => {
    expect(await createSiteApi(ORIGIN, answer({ on: true })).vimeoOn()).toBe(true);
    for (const body of [{ on: false }, { on: 'yes' }, 'null', '<html>']) expect(await createSiteApi(ORIGIN, answer(body)).vimeoOn()).toBe(false);
    expect(await createSiteApi(ORIGIN, answer({ on: true }, false)).vimeoOn()).toBe(false);
  });
});
