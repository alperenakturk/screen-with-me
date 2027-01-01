import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomConnectionOptions } from '@swm/shared/connection';
import type { Avatar, ClientMessage, Member, PlaybackState, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { WaitTracker } from '@swm/shared/waiting';
import { FakePage } from '../../test/fake-page.ts';
import { createRoomSession, type Line, type RoomSession, type RoomSessionOptions } from './room-session.ts';
import type { RoomLive } from './live.ts';
import type { RoomVoice, VoiceState } from './voice.ts';

const A = 'aqz-KE-bpKQ';
const B = 'M7lc1UVf-VE';
const alex: Member = { id: 'a', name: 'Alex' };
const sam: Member = { id: 's', name: 'Sam' };
const item = (id: string, video = A): QueueItem => ({ id, title: null, by: 'Sam', media: { kind: 'youtube', id: video } });

/** The connection as the session sees it; the test plays the server. */
class FakeLine implements Line {
  sent: ClientMessage[] = [];
  /** `connect`, `close:<code>`, `away:<on>` in the order they came. */
  did: string[] = [];
  open = false;
  readonly options: RoomConnectionOptions;
  constructor(options: RoomConnectionOptions) { this.options = options; }
  connect() { this.did.push('connect'); this.open = true; this.options.onStatus?.('open'); }
  close(code = 1000) { this.did.push(`close:${code}`); this.open = false; this.options.onStatus?.('closed'); }
  reconnect() { this.did.push('reconnect'); this.open = true; this.options.onStatus?.('open'); }
  setAway(on: boolean) { this.did.push(`away:${on}`); }
  setIdentity(name: string, avatar?: Avatar) { this.did.push(`now:${name}:${avatar}`); }
  send(m: ClientMessage) { if (this.open) this.sent.push(m); return this.open; }
  says(m: ServerMessage) { this.options.onMessage(m); }
  kinds() { return this.sent.map((m) => m.t).filter((t) => t !== 'ready'); }
}

/** Somebody who talks in the room, or only sits in it. What voice itself does is tested in voice.test.ts. */
let voiced: { did: string[]; end(): void; talking(ids: readonly string[]): void };
const talks = (on: boolean): RoomSessionOptions['voice'] => ({ send }) => {
  let state: VoiceState = { offered: true, on: on ? 'yes' : 'no', mic: 'on', cam: 'no', front: true, pictures: new Map(), covered: new Set(), talking: [], unreached: [], problem: null, volumes: new Map() };
  const listeners = new Set<() => void>();
  const heard = () => { for (const one of listeners) one(); };
  const leave = () => { state = { ...state, on: 'no' }; heard(); };
  voiced = { did: [], end: leave, talking(ids) { state = { ...state, talking: ids }; heard(); } };
  return {
    get: () => state, subscribe: (one) => { listeners.add(one); return () => void listeners.delete(one); }, join: async () => {}, mic: async () => {}, cam: async () => {}, turn: async () => {}, leave, volume: () => {}, volumeOf: () => 1, cover: () => {}, isCovered: () => false,
    message: (m) => { voiced.did.push(m.t); }, away: (away) => { voiced.did.push(`away:${away}`); },
    close: () => { voiced.did.push('close'); send({ t: 'voice', on: false }); },
  } satisfies RoomVoice;
};

let line: FakeLine;
let page: FakePage;
let session: RoomSession;
let seats: string[];
const playing = (it: QueueItem | null, position = 0, paused = false): PlaybackState => ({ item: it, paused, position, rate: 1, updatedAt: Date.now() });
const welcome = (state: PlaybackState, extra: object = {}): ServerMessage => ({ t: 'welcome', you: 'a', state, queue: [], members: [alex, sam], hostId: 's', chat: [], ...extra });
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const roomTime = () => { const s = session.store.get().playback!; return s.position + (s.paused ? 0 : (Date.now() - s.updatedAt) / 1000); };

function start(extra: Partial<RoomSessionOptions> = {}, synced = true) {
  seats = [];
  session = createRoomSession({
    origin: 'https://rooms.example.com', roomId: 'abc123', name: 'Alex', avatar: 'chef', cid: 'c'.repeat(32), onSeat: (id) => seats.push(id),
    connect: (options) => (line = new FakeLine(options)), ...extra,
  });
  if (synced) line.options.clock.addSample(Date.now(), Date.now());
}
/** The screen puts YouTube's page up, as it does when a video is on. */
function screen(how: Partial<Pick<FakePage, 'delay' | 'there' | 'back' | 'inner' | 'loading' | 'readySaysZero'>> = {}, { videoId, start: at } = session.first()!) {
  // A page speaks to the session it was made for, also when its last word comes late.
  const mine = session;
  page = Object.assign(new FakePage((m) => mine.message(m), videoId, at), how);
  session.view(page, videoId, at);
}
/** A room that waits for whoever still loads, as the server does. */
function waitsFor(phone: FakeLine) {
  const waits = new WaitTracker();
  const present = new Set(['a', 's']);
  let state = session.store.get().playback!;
  const says = (action: 'play' | 'pause' | 'seek', patch: Partial<PlaybackState>) => {
    state = { ...state, position: state.position + (state.paused ? 0 : (Date.now() - state.updatedAt) / 1000), ...patch, updatedAt: Date.now() };
    phone.says({ t: 'state', state, action, by: { id: 'system', name: 'Moviemigo' } });
  };
  const decide = () => {
    const what = waits.decide(Date.now(), true, !state.paused, present);
    if (what.kind === 'start') says('pause', { paused: true });
    if (what.kind === 'resume') says('play', { paused: false });
  };
  const send = phone.send.bind(phone);
  phone.send = (m) => { if (m.t === 'ready') { waits.setReady('a', m.ready); setTimeout(decide, 60); } return send(m); };
  const timer = setInterval(decide, 500);
  return { says, stop: () => clearInterval(timer) };
}
/** In the room, watching along since ten seconds. */
async function watching(extra?: Partial<RoomSessionOptions>, how?: Parameters<typeof screen>[0]) {
  start(extra);
  line.says(welcome(playing(item('i1'), 30)));
  screen(how);
  page.ready();
  await later(10_000);
}

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_800_000_000_000); });
afterEach(() => { session.leave(); page?.close(); vi.useRealTimers(); });

describe('a film that is not YouTube\'s', () => {
  const vimeo: QueueItem = { id: 'v1', title: null, by: 'Sam', media: { kind: 'vimeo', id: '76979871' } };
  const other: QueueItem = { id: 'v2', title: null, by: 'Sam', media: { kind: 'vimeo', id: '1084537' } };
  const next = (it: QueueItem, position = 0) => line.says({ t: 'state', state: playing(it, position), action: 'load', by: sam });

  it('is put up by its name and kept with the room like every other', async () => {
    start();
    line.says(welcome(playing(vimeo, 30)));
    expect(session.first()).toEqual({ videoId: 'vimeo:76979871', start: 30, film: vimeo.media });
    screen();
    page.ready();
    await later(10_000);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(0.6);
  });

  it('a page is told nothing of a film it cannot show: it waits for the page that can', async () => {
    await watching();
    const youtube = page;
    const heard = youtube.asked.load;
    next(vimeo);
    await later(500);
    expect(youtube.asked.load).toBe(heard);
    session.view(null);
    screen();
    page.ready();
    await later(8000);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(0.6);
    // From one film to another it is the same.
    const first = page;
    const before = first.asked.load;
    next(other);
    await later(500);
    expect(first.asked.load).toBe(before);
  });

  it('what the phone cannot show has no page', () => {
    start();
    line.says(welcome(playing({ ...vimeo, media: { kind: 'html5', url: 'http://films.example/a.mp4' } }, 30)));
    expect(session.first()).toBeNull();
  });
});

describe('coming in', () => {
  it('connects with who I am, brings its old seat, keeps the new one', () => {
    start({ prev: 'old' });
    expect(line.did).toEqual(['connect']);
    expect(line.options).toMatchObject({ serverUrl: 'https://rooms.example.com', roomId: 'abc123', name: 'Alex', avatar: 'chef', cid: 'c'.repeat(32), prev: 'old', handover: false });
    line.says(welcome(playing(null)));
    expect(seats).toEqual(['a']);
    expect(session.store.get()).toMatchObject({ place: 'in', link: 'open' });
  });

  it('saves a room it has just made, once, and never somebody else\'s', () => {
    start({ create: 'Cozy Couch' });
    line.says(welcome(playing(null), { owner: true, settings: { waitForAll: true } }));
    line.says(welcome(playing(null), { owner: true, settings: { waitForAll: true } }));
    expect(line.sent).toEqual([{ t: 'settings', saved: true, name: 'Cozy Couch' }]);
    start({ create: 'Cozy Couch' });
    line.says(welcome(playing(null), { settings: { waitForAll: true } }));
    expect(line.sent).toEqual([]);
  });

  it('knocks again by itself when everybody comes at once, then gives up', async () => {
    start();
    for (let i = 0; i < 5; i++) { line.says({ t: 'error', code: 'join_busy' }); await later(3100); }
    expect(line.did.filter((d) => d === 'connect')).toHaveLength(6);
    expect(session.store.get().place).toBe('joining');
    line.says({ t: 'error', code: 'join_busy' });
    await later(20_000);
    expect(line.did.filter((d) => d === 'connect')).toHaveLength(6);
    expect(session.store.get()).toMatchObject({ place: 'ended', ended: 'full' });
  });

  it('removed means the end: no way back by itself, nothing plays on', async () => {
    await watching();
    line.says({ t: 'error', code: 'kicked' });
    expect(session.store.get()).toMatchObject({ place: 'ended', ended: 'removed' });
    expect(page.state).toBe(2);
    expect(line.open).toBe(false);
    session.away(true);
    session.away(false);
    await later(20_000);
    expect(line.did.filter((d) => d === 'connect')).toHaveLength(1);
    expect(line.kinds()).toEqual([]);
  });
});

describe('coming in, slowly', () => {
  it('"Try again" while it waits for a free place asks once, not twice', async () => {
    start();
    line.says({ t: 'error', code: 'join_busy' });
    session.retry();
    await later(5000);
    expect(line.did).toEqual(['connect', 'close:1000', 'reconnect']);
  });

  it('waiting for a place once does not shorten the next wait', async () => {
    start();
    const wait = async () => { for (let i = 0; i < 4; i++) { line.says({ t: 'error', code: 'join_busy' }); await later(3100); } };
    await wait();
    line.says(welcome(playing(null)));
    await wait();
    expect(session.store.get().place).not.toBe('ended');
  });

  it('without the server\'s clock it begins where the room said, not hours later', () => {
    start({}, false);
    line.says(welcome({ ...playing(item('i1'), 30), updatedAt: Date.now() - 5 * 3600_000 }));
    expect(session.first()).toEqual({ videoId: A, start: 30, film: null });
  });
});

describe('a phone that is slower than the room never moves the room', () => {
  for (const paused of [false, true]) for (const readySaysZero of [false, true]) {
    it.each([500, 3000, 4500, 6000, 9000, 13_000])(`${paused ? 'paused' : 'playing'} room, a ready video says ${readySaysZero ? '0' : 'its start'}, YouTube ready after %i ms`, async (wait) => {
      // Every kind of fraction, because YouTube starts its first video at a whole second.
      for (const at of [300, 300.2, 300.5, 300.76, 300.95]) for (const delay of [300, 1500]) {
        start();
        line.says(welcome(playing(item('i1'), at, paused)));
        screen({ there: 60, back: 40, delay, readySaysZero });
        await later(wait);
        page.ready();
        await later(9000);
        const which = `at ${at}, picture after ${delay}`;
        expect(line.kinds(), which).toEqual([]);
        expect(page.state, which).toBe(paused ? 5 : 1);
        if (!paused) expect(Math.abs(page.time - roomTime()), which).toBeLessThan(1.1);
        session.leave();
        page.close();
      }
    });
  }

  it('a paused room does not make a ready video jump again and again, whatever time it says', async () => {
    start();
    const { settings } = session.store.get();
    line.says(welcome(playing(item('i1'), 300.9, true)));
    screen({ there: 60, back: 40, readySaysZero: true });
    page.ready();
    for (let i = 0; i < 5; i++) { await later(1000); line.says(welcome(session.store.get().playback!, { settings })); }
    expect(page.asked).toMatchObject({ load: 1, seek: 0, play: 0 });
  });

  it('YouTube that comes late starts at once, not at the next try', async () => {
    for (const wait of [4100, 5000, 6500]) {
      start();
      line.says(welcome(playing(item('i1'), 10)));
      screen({ there: 30, back: 20 });
      await later(wait);
      page.ready();
      await later(300);
      expect(page.state, `ready after ${wait}`).toBe(1);
      session.leave();
      page.close();
    }
  });

  it('a video the room stops before it is there does not start for a moment', async () => {
    await watching({}, { there: 60, back: 40 });
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    page.delay = 400;
    let played = false;
    const { become } = page;
    page.become = (state) => { played ||= state === 1; become.call(page, state); };
    await later(50);
    line.says({ t: 'state', state: playing(item('i2', B), 0.1, true), action: 'pause', by: sam });
    await later(4000);
    expect([played, line.kinds()]).toEqual([false, []]);
  });

  it('someone starts the paused room: it begins at the room\'s place, not at the whole second', async () => {
    start();
    line.says(welcome(playing(item('i1'), 300.9, true)));
    screen({ there: 60, back: 40, delay: 300 });
    page.ready();
    await later(3000);
    line.says({ t: 'state', state: playing(item('i1'), 300.9), action: 'play', by: sam });
    await later(600);
    expect(page.state).toBe(1);
    expect(page.time).toBeGreaterThan(300.8);
    await later(4000);
    expect(line.kinds()).toEqual([]);
  });

  it('a page made anew comes in as quietly as the first', async () => {
    for (const readySaysZero of [false, true]) {
      start();
      line.says(welcome(playing(item('i1'), 300.9, true)));
      screen({ there: 60, back: 40 });
      page.ready();
      await later(5000);
      page.close();
      session.view(null);
      await later(3000);
      screen({ there: 60, back: 40, readySaysZero });
      page.ready();
      await later(5000);
      expect(line.kinds()).toEqual([]);
      session.leave();
      page.close();
    }
  });

  it('Sam plays and pauses while this phone still loads', async () => {
    for (const gap of [20, 50, 200, 600]) for (const delay of [300, 1500]) {
      await watching({}, { there: 60, back: 40, delay });
      line.says({ t: 'state', state: playing(item('i1'), 40, true), action: 'pause', by: sam });
      await later(4000);
      line.says({ t: 'state', state: playing(item('i1'), 40), action: 'play', by: sam });
      await later(gap);
      line.says({ t: 'state', state: playing(item('i1'), 40, true), action: 'pause', by: sam });
      await later(5000);
      expect([line.kinds(), page.state], `gap ${gap}, picture after ${delay}`).toEqual([[], 2]);
      session.leave();
      page.close();
    }
  });
});

// Every second phone is so busy that a command needs seconds to reach the page. Tried with 35,000 of them (24 Dec 2026).
// On every fifth YouTube sleeps through its first play and every jump (11,000 tried, 1 Jan 2027).
it.each(Array.from({ length: 600 }, (_, i) => i + 1))('whatever the others do and however slow it is, a phone nobody touches never moves the room (%i)', async (seed) => {
  const busy = seed % 2 === 0;
  let random = seed * 7919;
  const pick = (n: number) => { random = (random * 48271) % 2147483647; return random % n; };
  const did: string[] = [];
  const voice = pick(2) === 1;
  start({ voice: talks(voice) });
  let now = playing(item('i1'), pick(3000) / 10, pick(2) === 1);
  line.says(welcome(now));
  screen({ there: busy ? 500 + pick(2500) : pick(250), back: pick(busy ? 900 : 200), inner: pick(busy ? 600 : 120), delay: pick(2) * pick(2500), readySaysZero: pick(2) === 1 });
  page.loading = pick(3) === 0 ? pick(6000) : 0;
  page.length = 100_000;
  page.asleep = seed % 5 === 0;
  await later(pick(7000));
  page.ready();
  let away = false;
  for (let i = 0; i < 25; i++) {
    const place = () => now.position + (now.paused ? 0 : (Date.now() - now.updatedAt) / 1000);
    const what = pick(6);
    if (what === 0) now = { ...now, paused: !now.paused, position: place(), updatedAt: Date.now() };
    if (what === 1) now = { ...now, position: pick(30_000) / 10, updatedAt: Date.now() };
    if (what === 2) now = playing(item(`n${i}`, pick(2) ? A : B), 0, pick(4) === 0);
    const back = away;
    if (what === 3 || away) { away = !away; session.away(away); if (!away) await later(pick(300)); }
    did.push(`${what}${away ? ' away' : ''} ${now.paused ? 'paused' : 'playing'} ${Math.round(now.position)}`);
    if (back && !voice) line.says(welcome(now));
    else if (what < 3 && line.open) line.says({ t: 'state', state: now, action: 'seek', by: sam });
    if (what === 4) { page.close(); session.view(null); const how = { there: page.there, back: page.back, inner: page.inner, delay: page.delay, loading: page.loading, readySaysZero: page.readySaysZero }; if (session.first()) { screen(how); page.length = 100_000; await later(pick(6000)); page.ready(); } }
    await later([30, 200, 900, 4000, 12_000][pick(5)]!);
    expect(line.kinds(), did.join(', ')).toEqual([]);
  }
  if (away) { session.away(false); if (!voice) line.says(welcome(now)); }
  if (session.store.get().player.problem) session.again();
  await later(busy ? 45_000 : 25_000);
  expect(line.kinds()).toEqual([]);
  // A page that needs three seconds and more for every word is given up, and the screen says so.
  if (busy && session.store.get().player.problem === 'stuck') return;
  const end = { is: [page.video, page.state === 1 || (page.loading > 0 && page.state === 3)], shouldBe: [(now.item!.media as { id: string }).id, !now.paused] };
  expect(end.is, did.join(', ')).toEqual(end.shouldBe);
  // A page that hears of every jump seconds late, or loads for seconds after it, cannot be brought closer.
  if (!now.paused && !busy && !page.loading) expect(Math.abs(page.time - roomTime()), did.join(', ')).toBeLessThan(1.1);
});

it.each([[0, 0, 0], [60, 40, 30], [250, 200, 120], [500, 300, 200]])('and what its person does always gets there, once (%i, %i, %i ms)', async (there, back, inner) => {
  await watching({}, { there, back, inner, delay: 300 });
  const says = (action: 'play' | 'pause' | 'seek') => line.says({ t: 'state', state: playing(item('i1'), page.time, page.state !== 1), action, by: alex });
  for (let i = 0; i < 4; i++) {
    page.become(2);
    await later(1000);
    expect(line.kinds()).toEqual(['pause']);
    says('pause');
    await later(2500);
    page.jump(100 + 50 * i);
    await later(1200);
    expect(line.kinds()).toEqual(['pause', 'seek']);
    says('seek');
    await later(1500);
    page.become(1);
    await later(1200);
    expect(line.kinds()).toEqual(['pause', 'seek', 'play']);
    says('play');
    // Somebody else moves the room, then the person does something of their own again.
    line.says({ t: 'state', state: playing(item('i1'), 300, true), action: 'pause', by: sam });
    await later(1500);
    line.says({ t: 'state', state: playing(item('i1'), 300), action: 'play', by: sam });
    await later(2500);
    expect([page.state, line.kinds()]).toEqual([1, ['pause', 'seek', 'play']]);
    line.sent = [];
  }
});

describe("a pause right after somebody else's jump (card SYNC3)", () => {
  const jumps = (to: number) => line.says({ t: 'state', state: playing(item('i1'), to), action: 'seek', by: sam });

  it.each([[0, 0, 0], [60, 40, 30], [150, 120, 80]])('counts when a finger was on the player after the jump (%i, %i, %i ms)', async (there, back, inner) => {
    await watching({}, { there, back, inner });
    await later(4000);
    jumps(300);
    await later(500);
    session.touched();
    page.become(2);
    await later(1000);
    expect(line.kinds()).toEqual(['pause']);
    line.says({ t: 'state', state: playing(item('i1'), page.time, true), action: 'pause', by: alex });
    await later(3000);
    expect([page.state, line.kinds()]).toEqual([2, ['pause']]);
  });

  it.each([['nobody touched it', null], ['the finger was there before the jump', 0], ['a finger long ago', 8000]])('stops nobody when %s: it plays on', async (_, before) => {
    await watching({});
    await later(4000);
    if (before !== null) { session.touched(); await later(before); }
    jumps(300);
    await later(300);
    page.become(2);
    await later(3000);
    expect([page.state, line.kinds()]).toEqual([1, []]);
  });
});

describe('a slow line', () => {
  it.each([600, 1000, 1500, 2500])('a room that waits for nobody: with %i ms after each jump the phone still catches up, and then leaves the video alone', async (loading) => {
    await watching({}, { there: 60, back: 40, inner: 30 });
    page.loading = loading;
    line.says({ t: 'state', state: playing(item('i1'), 300), action: 'seek', by: sam });
    await later(20_000);
    page.asked.seek = 0;
    await later(30_000);
    expect([page.state, page.asked.seek, line.kinds()]).toEqual([1, 0, []]);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1.1);
  });

  it.each([1000, 2500, 5000, 8000])('YouTube needs %i ms after a jump: it gets the time, the room waits, and all is well', async (loading) => {
    for (const how of [{}, { there: 60, back: 40, inner: 30 }, { there: 400, back: 300, inner: 100 }]) {
      await watching({}, how);
      page.loading = loading;
      const server = waitsFor(line);
      page.asked.seek = 0;
      server.says('seek', { position: 300 });
      await later(loading + 9000);
      expect([page.state, page.asked.seek <= 4], `${JSON.stringify(how)} ${page.asked.seek} jumps, page at ${page.time}, room at ${roomTime()}`).toEqual([1, true]);
      expect(Math.abs(page.time - roomTime())).toBeLessThan(1.1);
      expect(line.kinds()).toEqual([]);
      server.stop();
      session.leave();
      page.close();
    }
  });
});

describe('watching along', () => {
  it('a short stop while someone drags the bar is not a pause', async () => {
    await watching();
    page.become(2);
    await later(150);
    page.become(1);
    await later(2000);
    expect(line.kinds()).toEqual([]);
  });

  it('a paused room gets the next video ready, and so does a counted-in one, but neither starts by itself', async () => {
    await watching();
    const load = vi.spyOn(page, 'load');
    line.says({ t: 'state', state: playing(item('i2', B), 20, true), action: 'load', by: sam });
    line.says({ t: 'state', state: { ...playing(item('i3', A)), updatedAt: Date.now() + 3000 }, action: 'load', by: sam });
    expect(load.mock.calls).toEqual([[B, 20, false, 0], [A, 0, false, Date.now() + 3000]]);
  });

  it('says so when the room\'s place is long past the end', async () => {
    start();
    line.says(welcome(playing(item('i1'), 5000)));
    screen({ there: 60, back: 40 });
    page.ready();
    await later(12_000);
    expect(line.sent.filter((m) => m.t === 'next')).toEqual([{ t: 'next', from: 'i1', end: true, past: true }]);
  });

  it('a Short that runs in a loop asks again at its end, also when the room does not go on by itself', async () => {
    start();
    line.says(welcome(playing({ ...item('s1'), media: { kind: 'youtube', id: A, short: true } }, 595), { settings: { waitForAll: true, autoNext: false, loop: true }, queue: [item('q1', B)] }));
    screen();
    page.ready();
    await later(7000);
    expect(line.sent.filter((m) => m.t === 'next')).toEqual([{ t: 'next', from: 's1', end: true }]);
    // The room begins it again: so does this phone, from its beginning, and not after a wait.
    line.says({ t: 'state', state: { ...session.store.get().playback!, position: 0, updatedAt: Date.now() }, action: 'next', by: { id: 'system', name: 'Moviemigo' } });
    await later(1000);
    expect(page.state).toBe(1);
    expect(page.time).toBeGreaterThan(0.5);
    expect(page.time).toBeLessThan(1.2);
  });

  it('a pause while the line is down is taken back when the line is there again', async () => {
    await watching();
    line.open = false;
    page.become(2);
    await later(1000);
    line.open = true;
    line.says(welcome(session.store.get().playback!));
    await later(4000);
    expect([page.state, line.kinds()]).toEqual([1, []]);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
  });

  it('starts where the room is and stays with it', async () => {
    await watching();
    expect(page.state).toBe(1);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
    expect(line.kinds()).toEqual([]);
  });

  it('what a person does in the player goes to the room', async () => {
    await watching();
    page.become(2);
    await later(500);
    expect(line.sent.at(-1)).toMatchObject({ t: 'pause' });
    line.says({ t: 'state', state: playing(item('i1'), page.time, true), action: 'pause', by: alex });
    session.play();
    expect(line.sent.at(-1)).toMatchObject({ t: 'play', position: session.store.get().playback!.position });
    line.says({ t: 'state', state: playing(item('i1'), page.time), action: 'play', by: alex });
    await later(2000);
    page.jump(200);
    await later(1000);
    expect(line.sent.at(-1)).toMatchObject({ t: 'seek' });
    expect(Math.abs((line.sent.at(-1) as { position: number }).position - 200)).toBeLessThan(1);
  });

  it('sets the speed for everybody, at the nearest one YouTube has, and follows it', async () => {
    await watching();
    session.speed(1.6);
    const said = line.sent.at(-1) as { t: string; rate: number; position: number };
    expect(said).toMatchObject({ t: 'rate', rate: 1.5 });
    expect(Math.abs(said.position - roomTime())).toBeLessThan(0.1);
    line.says({ t: 'state', state: { ...playing(item('i1'), said.position), rate: 1.5 }, action: 'rate', by: alex });
    await later(1500);
    expect(page.rateNow).toBe(1.5);
    const before = line.sent.length;
    session.speed(1.5);
    expect(line.sent.length).toBe(before);
  });

  it('keeps the time the host set between two emojis of one person', async () => {
    await watching();
    const sent = () => line.sent.filter((m) => m.t === 'react').length;
    expect([session.react('😂'), session.react('😂'), sent()]).toEqual([0, 0, 2]);
    line.says({ t: 'settings', settings: { waitForAll: true, reactionGap: 3 } });
    expect(session.react('😂')).toBe(3);
    await later(3100);
    expect([session.react('😂'), session.react('😮'), sent()]).toEqual([0, 3, 3]);
  });

  it('says that an invitation is on its way, unless the room has a film time', async () => {
    await watching();
    const before = line.sent.length;
    session.invited();
    expect(line.sent.slice(before)).toEqual([{ t: 'expect' }]);
    line.says({ t: 'settings', settings: { waitForAll: true, startsAt: Date.now() + 60_000 } });
    session.invited();
    expect(line.sent.length).toBe(before + 1);
  });

  it('a video that is over starts again from its beginning', async () => {
    await watching();
    line.says({ t: 'state', state: playing(item('i1'), 600, true), action: 'pause', by: { id: 'system', name: '' }, ended: true });
    session.play();
    expect(line.sent.at(-1)).toMatchObject({ t: 'play', position: 0 });
    // Also when this phone was not there to hear that it is over.
    line.says(welcome(playing(item('i1'), 600, true)));
    session.play();
    expect(line.sent.at(-1)).toMatchObject({ t: 'play', position: 0 });
  });

  it.each(['not_host', 'rate_limited'] as const)('a pause the room refuses (%s) is undone within a second', async (code) => {
    await watching();
    page.become(2);
    await later(400);
    expect(line.kinds()).toEqual(['pause']);
    line.says({ t: 'error', code });
    await later(1000);
    expect(page.state).toBe(1);
    await later(4000);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
    expect(line.kinds()).toEqual(['pause']);
  });

  it('two people press at the same moment: the room\'s answer counts', async () => {
    await watching();
    page.become(2);
    await later(350);
    // Sam jumped to 300 just before my pause got there; then came my pause.
    line.says({ t: 'state', state: playing(item('i1'), 300), action: 'seek', by: sam });
    line.says({ t: 'state', state: playing(item('i1'), 300, true), action: 'pause', by: alex });
    await later(1500);
    expect([page.state, Math.round(page.time)]).toEqual([2, 300]);
  });

  it('goes to the next video, in time and without a word to the room', async () => {
    await watching();
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    await later(5000);
    expect([page.video, page.state]).toEqual([B, 1]);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
    expect(line.kinds()).toEqual([]);
    expect(page.asked.load).toBe(1);
  });

  it('the late word about the video before moves nobody', async () => {
    await watching();
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    session.message({ t: 'state', video: A, state: 0, time: 600, duration: 600, rate: 1, loaded: 1, at: Date.now(), done: 99, quiet: false });
    await later(3000);
    expect(line.kinds()).toEqual([]);
  });

  it('waits ready at the start when the room starts everybody together', async () => {
    await watching();
    line.says({ t: 'state', state: { ...playing(item('i2', B)), updatedAt: Date.now() + 3000 }, action: 'load', by: sam });
    await later(1000);
    expect(page.state).not.toBe(1);
    expect(line.sent).toContainEqual({ t: 'ready', ready: true, primed: 'i2' });
    await later(3000);
    expect(page.state).toBe(1);
    expect(page.time).toBeLessThan(1.5);
  });

  it('says it is ready only when YouTube has loaded, and then starts at once', async () => {
    await watching({}, { delay: 700 });
    const at = Date.now();
    line.says({ t: 'state', state: { ...playing(item('i2', B)), updatedAt: at + 1500 }, action: 'next', by: sam });
    const primed = () => line.sent.some((m) => m.t === 'ready' && m.primed === 'i2');
    await later(600);
    expect(primed()).toBe(false);
    await later(300);
    expect(primed()).toBe(true);
    line.says({ t: 'state', state: { ...playing(item('i2', B)), updatedAt: Date.now() + 250 }, action: 'play', by: { id: 'system', name: 'Moviemigo' } });
    await later(500);
    expect(page.state).toBe(1);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(0.4);
    expect(line.kinds()).toEqual([]);
  });

  it('a start that comes before it is loaded is not missed, and nobody counts as having done something', async () => {
    await watching({}, { delay: 2500, there: 40, back: 40 });
    line.says({ t: 'state', state: { ...playing(item('i2', B)), updatedAt: Date.now() + 1500 }, action: 'next', by: sam });
    await later(8000);
    expect([page.video, page.state]).toEqual([B, 1]);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
    expect(line.kinds()).toEqual([]);
    expect(line.sent.some((m) => m.t === 'ready' && m.primed === 'i2')).toBe(false);
  });

  describe('my "next" and "back"', () => {
    const answer = (it: QueueItem, action: 'next' | 'load', by = alex) => line.says({ t: 'state', state: playing(it), action, by });
    const moving = () => session.store.get().player.moving;

    it('stops the video here at once, and shows the next one when the room says so', async () => {
      await watching();
      expect(session.next()).toBe(true);
      expect(line.sent.at(-1)).toEqual({ t: 'next', from: 'i1' });
      await later(60);
      expect([page.state, moving()]).toEqual([2, 'next']);
      // Twice in a hurry is once: nobody has seen the next one yet.
      expect([session.next(), session.prev(true)]).toEqual([false, false]);
      await later(200);
      answer(item('i2', B), 'next');
      expect(moving()).toBeNull();
      await later(2000);
      expect([page.video, page.state]).toEqual([B, 1]);
      expect(session.prev(true)).toBe(true);
      answer(item('i1', A), 'load');
      await later(2000);
      expect([page.video, page.state]).toEqual([A, 1]);
      expect(line.kinds()).toEqual(['next', 'prev']);
    });

    it('goes on where the room is when the room does not go along: no answer, or a no', async () => {
      await watching();
      session.prev(true);
      await later(2000);
      expect(page.state).toBe(2);
      await later(2500);
      expect([page.state, moving()]).toEqual([1, null]);
      expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
      // The room remembers fewer videos than this phone.
      expect(session.store.get().notice?.code).toBe('first');
      session.next();
      await later(100);
      line.says({ t: 'error', code: 'not_host' });
      expect([moving(), session.store.get().notice?.code]).toEqual([null, 'not_host']);
      await later(2000);
      expect([page.state, Math.abs(page.time - roomTime()) < 1]).toEqual([1, true]);
      expect(line.kinds()).toEqual(['prev', 'next']);
    });

    it('back where there may be nothing: the video plays on until the room answers, and soon I may move again', async () => {
      await watching();
      session.prev(false);
      await later(300);
      expect([page.state, moving(), session.next()]).toEqual([1, 'prev', false]);
      expect(session.store.get().notice).toBeNull();
      await later(800);
      expect([page.state, moving(), session.store.get().notice?.code]).toEqual([1, null, 'first']);
      session.prev(false);
      answer(item('i0', B), 'load');
      await later(2000);
      expect([page.video, page.state, moving()]).toEqual([B, 1, null]);
      expect(line.kinds()).toEqual(['prev', 'prev']);
    });

    it('waits longer for that answer on a slow line', async () => {
      await watching();
      line.options.clock.addSample(Date.now() - 1800, Date.now() - 900);
      for (let i = 0; i < 12; i++) line.options.clock.addSample(Date.now() - 1800, Date.now() - 900);
      session.prev(false);
      await later(1900);
      expect([moving(), session.store.get().notice]).toEqual(['prev', null]);
    });

    it('knows whether somebody moved on or the video was simply over', async () => {
      await watching();
      answer(item('i2', B), 'next', sam);
      expect(session.store.get().last).toEqual({ action: 'next', by: sam });
      await later(2000);
      line.says({ t: 'state', state: playing(item('i2', B), 597), action: 'seek', by: sam });
      await later(2500);
      answer(item('i3', A), 'next', sam);
      expect(session.store.get().last).toEqual({ action: 'next', by: null });
    });

    it('somebody else was quicker: theirs counts, and the late no does no harm', async () => {
      await watching();
      session.next();
      answer(item('i2', B), 'next', sam);
      await later(3000);
      expect([page.video, page.state, moving()]).toEqual([B, 1, null]);
      expect(line.kinds()).toEqual(['next']);
    });

    it('a pause of the room meanwhile stays a pause', async () => {
      await watching();
      session.next();
      line.says({ t: 'state', state: playing(item('i1'), 45, true), action: 'pause', by: sam });
      await later(4000);
      expect([page.state, Math.round(page.time), moving()]).toEqual([2, 45, null]);
      expect(line.kinds()).toEqual(['next']);
    });

    it('nothing is sent without a line or a video, and leaving or locking the phone ends it', async () => {
      start();
      line.says(welcome(playing(null)));
      expect(session.next()).toBe(false);
      await watching();
      session.next();
      session.away(true);
      expect(moving()).toBeNull();
      session.away(false);
      line.says(welcome(playing(item('i1'), 60)));
      await later(3000);
      expect(page.state).toBe(1);
      line.open = false;
      expect(session.next()).toBe(false);
      expect(moving()).toBeNull();
      await later(1000);
      expect(page.state).toBe(1);
    });
  });

  it('a page that comes up late shows what is on now', async () => {
    start();
    line.says(welcome(playing(item('i1'))));
    const first = session.first()!;
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    screen({}, first);
    page.ready();
    await later(3000);
    expect([page.video, page.state]).toEqual([B, 1]);
  });

  it('asks for the next one at the end, once', async () => {
    await watching();
    page.jump(599);
    line.says({ t: 'state', state: playing(item('i1'), 599), action: 'seek', by: sam });
    await later(4000);
    expect(line.sent.filter((m) => m.t === 'next')).toEqual([{ t: 'next', from: 'i1', end: true }]);
  });

  it('or leaves it to the people when the room does not go on by itself', async () => {
    start();
    line.says(welcome(playing(item('i1'), 596), { settings: { waitForAll: true, autoNext: false }, queue: [item('q1', B)] }));
    screen();
    page.ready();
    await later(7000);
    expect(line.kinds()).toEqual([]);
    expect(session.store.get().player.over).toBe(true);
    // The line breaks, the phone is locked for a moment: it is still over.
    const { playback, queue, settings } = session.store.get();
    line.says(welcome(playback!, { queue, settings }));
    expect(session.store.get().player.over).toBe(true);
    session.away(true);
    await later(1000);
    session.away(false);
    line.says(welcome(playback!, { queue, settings }));
    await later(8000);
    expect(session.store.get().player.over).toBe(true);
    expect(line.kinds()).toEqual([]);
    line.says({ t: 'state', state: playing(item('q1', B)), action: 'next', by: sam });
    expect(session.store.get().player.over).toBe(false);
  });
});

describe('votes for the queue', () => {
  it('remembers my own, takes one back on the second tap, and nothing while the line is down', async () => {
    await watching();
    const votes = () => line.sent.filter((m) => m.t === 'vote');
    expect([...session.vote('q1')]).toEqual(['q1']);
    expect([...session.vote('q2')]).toEqual(['q1', 'q2']);
    expect([...session.vote('q1')]).toEqual(['q2']);
    expect(votes()).toEqual([{ t: 'vote', id: 'q1', up: true }, { t: 'vote', id: 'q2', up: true }, { t: 'vote', id: 'q1', up: false }]);
    line.open = false;
    expect([...session.vote('q2')]).toEqual(['q2']);
    expect([...session.voted()]).toEqual(['q2']);
    expect(votes()).toHaveLength(3);
  });
});

describe('leaving the video, only on this phone', () => {
  const left = () => session.store.get().player.left;
  const state = (it: QueueItem, action: 'load' | 'next' | 'pause', by: Member) => line.says({ t: 'state', state: playing(it), action, by });
  /** What the screen does: a card in the page's place. */
  const leave = () => { session.leaveVideo(); session.view(null); page.close(); };

  it('stops it here, holds nobody up and says nothing to the room', async () => {
    await watching();
    page.become(3);
    await later(3000);
    expect(line.sent.at(-1)).toEqual({ t: 'ready', ready: false });
    leave();
    expect(left()).toBe(true);
    expect(line.sent.at(-1)).toEqual({ t: 'ready', ready: true });
    await later(10_000);
    expect(line.kinds()).toEqual([]);
  });

  it('coming back begins where the others are', async () => {
    await watching();
    leave();
    await later(60_000);
    session.joinVideo();
    expect(left()).toBe(false);
    screen();
    page.ready();
    await later(3000);
    expect(page.state).toBe(1);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
    expect(line.kinds()).toEqual([]);
  });

  it('lasts while friends go on, and ends with a video of mine or an empty room', async () => {
    await watching();
    leave();
    state(item('i2', B), 'next', sam);
    state(item('i3'), 'load', sam);
    state(item('i3'), 'pause', alex);
    expect(left()).toBe(true);
    state(item('i4', B), 'load', alex);
    expect(left()).toBe(false);
    session.leaveVideo();
    line.says({ t: 'state', state: playing(null), action: 'next', by: sam });
    expect(left()).toBe(false);
  });

  it('lasts through a new line to the same video', async () => {
    await watching();
    leave();
    line.says(welcome(playing(item('i1'), 50)));
    expect(left()).toBe(true);
  });
});

describe('"Sync everyone to me"', () => {
  it('brings the room to where my video is', async () => {
    await watching();
    line.says({ t: 'state', state: playing(item('i1'), 300), action: 'seek', by: sam });
    page.loading = 5000;
    await later(300);
    const here = page.time;
    expect(session.gather()).toBe(true);
    expect(line.sent.at(-1)).toMatchObject({ t: 'seek' });
    expect(Math.abs((line.sent.at(-1) as { position: number }).position - here)).toBeLessThan(1);
  });

  it('does nothing where there is no video of mine to go by', async () => {
    start();
    line.says(welcome(playing(item('i1'), 30)));
    expect(session.gather()).toBe(false);
    screen();
    page.ready();
    await later(3000);
    session.message({ t: 'error', code: 150, done: 99 });
    expect(session.gather()).toBe(false);
    expect(line.kinds()).toEqual([]);
  });
});

describe('trouble with the player', () => {
  it('a video YouTube refuses is said, holds nobody up, and the next one is fine', async () => {
    await watching();
    session.message({ t: 'error', code: 150, done: 99 });
    expect(session.store.get().player.problem).toBe('refused');
    expect(line.sent.at(-1)).toEqual({ t: 'ready', ready: true });
    page.become(2);
    await later(6000);
    expect(line.kinds()).toEqual([]);
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    await later(3000);
    expect(session.store.get().player.problem).toBeNull();
    expect(page.state).toBe(1);
  });

  it('a player that never starts is asked again, then said, then tried once more on a tap', async () => {
    start();
    line.says(welcome(playing(item('i1'))));
    screen();
    page.delay = 1e6;
    page.ready();
    await later(60_000);
    expect(page.asked.load).toBe(2);
    expect(session.store.get().player.problem).toBe('stuck');
    page.delay = 0;
    session.again();
    await later(3000);
    expect(session.store.get().player.problem).toBeNull();
    expect(page.state).toBe(1);
  });

  it('a page that failed is said, and nothing starts it again behind the words', async () => {
    await watching();
    session.failed();
    expect(session.store.get().player.problem).toBe('stuck');
    expect(line.sent.at(-1)).toEqual({ t: 'ready', ready: true });
    await later(1000);
    line.says({ t: 'state', state: playing(item('i1'), 90), action: 'seek', by: sam });
    await later(4000);
    expect([page.state, line.kinds()]).toEqual([2, []]);
  });

  it('a page the phone ended behind the locked screen: a new one comes with the person, and nobody reads that something broke', async () => {
    for (const when of ['locked', 'back'] as const) {
      await watching();
      const { page: before } = session.store.get().player;
      session.away(true);
      await later(60_000);
      if (when === 'locked') session.failed();
      expect(session.store.get().player).toMatchObject({ problem: null, page: before });
      session.away(false);
      if (when === 'back') session.failed();
      expect(session.store.get().player).toMatchObject({ problem: null, page: before + 1 });
      line.says(welcome(playing(item('i1'), 100)));
      session.view(null);
      screen();
      page.ready();
      await later(3000);
      expect([page.state, line.kinds()]).toEqual([1, []]);
      expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
      session.failed();
      expect(session.store.get().player.problem).toBe('stuck');
      session.leave();
    }
  });

  it('taps on suggestions during one long film do not add up to a broken player', async () => {
    await watching();
    page.length = 7200;
    for (let i = 0; i < 4; i++) {
      await later(60_000);
      page.video = B;
      page.become(1);
      await later(6000);
      expect([session.store.get().player.problem, page.video, page.state]).toEqual([null, A, 1]);
    }
  });

  it('a new video gets all its tries', async () => {
    start();
    line.says(welcome(playing(item('i1'))));
    screen({ delay: 1e6 });
    page.ready();
    await later(20_000);
    expect(page.asked.load).toBe(2);
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    await later(12_000);
    expect(session.store.get().player.problem).toBeNull();
    expect(page.asked.load).toBe(4);
  });

  it('nobody waits for a page that is gone', async () => {
    await watching();
    page.become(3);
    await later(3000);
    expect(line.sent.at(-1)).toEqual({ t: 'ready', ready: false });
    session.view(null);
    expect(line.sent.at(-1)).toEqual({ t: 'ready', ready: true });
  });

  it('says when the phone wants a tap, and forgets it once the video plays', async () => {
    start();
    line.says(welcome(playing(item('i1'))));
    screen();
    page.refuseSound = true;
    page.ready();
    await later(1000);
    expect(session.store.get().player.blocked).toBe(true);
    page.become(1);
    await later(1000);
    expect(session.store.get().player.blocked).toBe(false);
    expect(line.kinds()).toEqual([]);
  });

  it('a busy phone whose page was silent does not move the room', async () => {
    await watching();
    const say = page.report.bind(page);
    page.report = () => {};
    await later(4500);
    page.report = say;
    await later(3000);
    expect(line.kinds()).toEqual([]);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
  });
});

describe('what I write', () => {
  const heard = (text: string, by = alex): ServerMessage => ({ t: 'chat', message: { id: text, by, text, at: Date.now() } });
  const chat = (text: string) => session.send({ t: 'chat', text });
  const unsent = () => session.store.get().unsent?.text;

  it('comes back to the field when the room did not take it, and only that', async () => {
    await watching();
    for (const text of ['one', 'two', 'three']) chat(text);
    line.says(heard('one'));
    line.says(heard('hello', sam));
    line.says(heard('two'));
    expect(unsent()).toBeUndefined();
    line.says({ t: 'error', code: 'rate_limited' });
    expect(unsent()).toBe('three');
    // A "no" for something else brings nothing back.
    const { unsent: before } = session.store.get();
    line.says({ t: 'error', code: 'rate_limited' });
    expect(session.store.get().unsent).toBe(before);
  });

  it('a private word comes back as one, never among the public ones', async () => {
    await watching();
    const last = () => { const u = session.store.get().unsent; return u && [u.text, u.to]; };
    session.send({ t: 'chat', text: 'to all' });
    session.send({ t: 'chat', text: 'only you', to: 's' });
    line.says(heard('to all'));
    line.says({ t: 'error', code: 'rate_limited' });
    expect(last()).toEqual(['only you', 's']);
    // They left: their words went nowhere, and the next "no" is about something else.
    session.send({ t: 'chat', text: 'gone', to: 's' });
    line.says({ t: 'error', code: 'private_gone' });
    expect(last()).toEqual(['gone', 's']);
    session.send({ t: 'chat', text: 'still there?', to: 's' });
    session.send({ t: 'chat', text: 'to all again' });
    line.reconnect();
    line.says(welcome(session.store.get().playback!));
    expect(last()).toEqual(['to all again', null]);
    // Whether it arrived nobody can tell; that much is said.
    expect(session.store.get().notice?.code).toBe('private_unsure');
  });

  it('comes back when the line died with it on the way', async () => {
    await watching();
    chat('it  arrived ');
    chat('it did not');
    line.reconnect();
    line.says(welcome(session.store.get().playback!, { chat: [{ id: 'm1', by: alex, text: 'it arrived', at: 1 }] }));
    expect(unsent()).toBe('it did not');
  });

  it('a picture that did not go says so, and its words come back', async () => {
    await watching();
    const picture = (text: string) => session.send({ t: 'chat', text, image: 'data:image/webp;base64,AAAA' });
    const told = () => session.store.get().notice?.code;
    picture('look');
    line.says({ t: 'error', code: 'rate_limited' });
    expect([unsent(), told()]).toEqual(['look', 'picture_unsent']);
    // Without words nothing goes back into the field: what somebody writes there meanwhile stays.
    const { unsent: before } = session.store.get();
    picture('');
    line.says({ t: 'error', code: 'rate_limited' });
    expect(session.store.get().unsent).toBe(before);
    // The line breaks: one had arrived, one had not. An older one of mine is no sign that this one did.
    line.says({ t: 'chat', message: { id: 'old', by: alex, text: '', at: 1, image: 'a' } });
    picture('');
    line.reconnect();
    line.says(welcome(session.store.get().playback!, { chat: [{ id: 'old', by: alex, text: '', at: 1, image: 'a' }, { id: 'new', by: alex, text: '', at: 2, image: 'b' }] }));
    const { notice } = session.store.get();
    picture('');
    line.reconnect();
    line.says(welcome(session.store.get().playback!, { chat: [{ id: 'old', by: alex, text: '', at: 1, image: 'a' }, { id: 'new', by: alex, text: '', at: 2, image: 'b' }] }));
    expect(session.store.get().notice?.code).toBe('picture_unsent');
    expect(session.store.get().notice).not.toBe(notice);
  });

  it('what is written on the new line before the room has answered is not lost', async () => {
    await watching();
    line.reconnect();
    chat('hello again');
    session.send({ t: 'chat', text: 'only you', to: 's' });
    line.says(welcome(session.store.get().playback!));
    expect([unsent(), session.store.get().notice]).toEqual([undefined, null]);
    line.says(heard('hello again'));
    // It still counts as on its way: this "no" is about the private one.
    line.says({ t: 'error', code: 'rate_limited' });
    expect(unsent()).toBe('only you');
    // This line dies too, before the room has answered.
    chat('third time');
    line.reconnect();
    line.says(welcome(session.store.get().playback!));
    expect(unsent()).toBe('third time');
  });
});

describe('choosing a video together', () => {
  it('my yes goes to the room and is kept here; without a line it is not', () => {
    start();
    line.says(welcome(playing(null)));
    line.says({ t: 'both', both: { id: 'r1', by: 'Sam', cards: [{ id: A, title: 'One' }, { id: B, title: 'Two' }], in: ['a', 's'] }, mine: '--' });
    expect(session.answer(0, true)).toBe(true);
    expect(line.sent.at(-1)).toEqual({ t: 'both', op: 'say', id: 'r1', card: 0, yes: true });
    expect(session.store.get().both?.mine).toBe('y-');
    line.open = false;
    expect(session.answer(1, true)).toBe(false);
    expect(session.store.get().both?.mine).toBe('y-');
  });
});

describe('another name', () => {
  it('is said to the room and kept for every later line, also while there is none', async () => {
    await watching();
    session.rename('Kim', 'fairy');
    expect(line.sent.at(-1)).toEqual({ t: 'rename', name: 'Kim', avatar: 'fairy' });
    line.open = false;
    session.rename('Kimberly', 'fairy');
    expect(line.did.slice(-2)).toEqual(['now:Kim:fairy', 'now:Kimberly:fairy']);
  });
});

describe('away and back', () => {
  it('locked: the player stops, the room hears "away" and nothing else', async () => {
    await watching();
    session.away(true);
    await later(5000);
    expect(page.state).toBe(2);
    expect(line.did).toEqual(['connect', 'away:true', 'close:4101']);
    expect(line.kinds()).toEqual([]);
  });

  it('back: the same line opens again, the player goes to where the room is', async () => {
    await watching();
    session.away(true);
    await later(60_000);
    session.away(false);
    expect(line.did.slice(3)).toEqual(['away:false', 'connect']);
    line.says(welcome(playing(item('i1'), 100)));
    await later(3000);
    expect(page.state).toBe(1);
    expect(Math.abs(page.time - roomTime())).toBeLessThan(1);
    expect(line.kinds()).toEqual([]);
  });

  it('meanwhile the room went on to another video', async () => {
    await watching();
    session.away(true);
    await later(60_000);
    session.away(false);
    line.says(welcome(playing(item('i2', B), 20)));
    await later(3000);
    expect([page.video, page.state]).toEqual([B, 1]);
  });

  it('in voice the line stays, and the player catches up without a new welcome', async () => {
    await watching({ voice: talks(true) });
    session.away(true);
    expect(line.did).toEqual(['connect', 'away:true']);
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    await later(5000);
    expect(page.video).toBe(A);
    session.away(false);
    await later(3000);
    expect(line.did).toEqual(['connect', 'away:true', 'away:false']);
    expect([page.video, page.state]).toEqual([B, 1]);
  });

  it('while a picture is chosen the line stays, so the picture goes at once; whoever does not come back is away', async () => {
    await watching();
    session.choosing(true);
    session.away(true);
    await later(20_000);
    // Android hands over the picture a moment before the app is on the screen again.
    session.choosing(false);
    await later(300);
    session.away(false);
    expect(line.did).toEqual(['connect', 'away:true', 'away:false']);
    // From the chooser to the home screen: nobody comes back to end it.
    session.choosing(true);
    session.away(true);
    await later(119_000);
    expect(line.did.slice(3)).toEqual(['away:true']);
    await later(2000);
    expect(line.did.slice(3)).toEqual(['away:true', 'close:4101']);
    session.away(false);
    expect(line.did.slice(5)).toEqual(['away:false', 'connect']);
  });

  it('whoever leaves voice on the locked phone is away like everybody else', async () => {
    await watching({ voice: talks(true) });
    session.away(true);
    expect(voiced.did.at(-1)).toBe('away:true');
    voiced.end();
    expect(line.did).toEqual(['connect', 'away:true', 'close:4101']);
    session.away(false);
    expect(line.did.slice(3)).toEqual(['away:false', 'connect']);
  });

  it('my screen is seen by others: the line stays although I look at something else; ended there, I am away like everybody', async () => {
    let shown = true;
    let told = () => {};
    const did: string[] = [];
    const live = { get: () => ({}), subscribe: (one: () => void) => { told = one; return () => {}; }, message: (m: ServerMessage) => { did.push(m.t); }, away: (on: boolean) => { did.push(`away:${on}`); }, holds: () => shown, close: () => { did.push('close'); } } as unknown as RoomLive;
    await watching({ live: () => live });
    session.away(true);
    expect([did.at(-1), line.did]).toEqual(['away:true', ['connect', 'away:true']]);
    shown = false;
    told();
    expect(line.did.at(-1)).toBe('close:4101');
    did.length = 0;
    session.leave();
    expect(did).toEqual(['close']);
  });

  it('voice hears what the room says, and ends before the line does', async () => {
    await watching({ voice: talks(true) });
    voiced.did = [];
    line.says({ t: 'signal', from: 's', data: { ask: true } });
    expect(voiced.did).toEqual(['signal']);
    session.leave();
    expect(voiced.did).toEqual(['signal', 'close']);
    expect(line.sent.at(-1)).toEqual({ t: 'voice', on: false });
    expect(line.did.at(-1)).toMatch(/^close/);
  });

  it('locked for a blink: our own pause comes back late, and the room still hears nothing', async () => {
    for (const [there, back, hold] of [[20, 20, 60], [60, 40, 80], [150, 100, 80], [200, 100, 150], [400, 200, 300]] as const) for (const voice of [false, true]) {
      await watching({ voice: talks(voice) }, { there, back });
      const { playback } = session.store.get();
      session.away(true);
      await later(hold);
      session.away(false);
      if (!voice) line.says(welcome(playback!));
      await later(6000);
      expect([line.kinds(), page.state], `${there}+${back}, locked ${hold}, voice ${voice}`).toEqual([[], 1]);
      session.leave();
      page.close();
    }
  });

  it('a person\'s own pause right after coming back still counts', async () => {
    await watching({}, { there: 60, back: 40 });
    const { playback } = session.store.get();
    session.away(true);
    await later(1000);
    session.away(false);
    line.says(welcome(playback!));
    await later(1500);
    page.become(2);
    await later(500);
    expect(line.kinds()).toEqual(['pause']);
  });

  it('locked while the first video still loads: it does not start in the pocket', async () => {
    start();
    line.says(welcome(playing(item('i1'))));
    screen();
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    await later(500);
    session.away(true);
    page.ready();
    await later(5000);
    expect(page.state).not.toBe(1);
  });

  it('locked and unlocked quickly, many times: one line, and the room hears no pause', async () => {
    await watching();
    for (let i = 0; i < 6; i++) { session.away(true); session.away(true); await later(80); session.away(false); session.away(false); await later(80); }
    line.says(welcome(playing(item('i1'), 60)));
    await later(3000);
    const { did } = line;
    expect(did.filter((d) => d === 'connect')).toHaveLength(7);
    expect(did.filter((d) => d.startsWith('close'))).toHaveLength(6);
    expect(did.at(-1)).toBe('connect');
    expect(page.state).toBe(1);
    expect(line.kinds()).toEqual([]);
  });

  it('locked while it waited for a free place: it asks again only when it is back', async () => {
    start();
    line.says({ t: 'error', code: 'join_busy' });
    session.away(true);
    await later(10_000);
    expect(line.did.filter((d) => d === 'connect')).toHaveLength(1);
    session.away(false);
    await later(10_000);
    expect(line.did.filter((d) => d === 'connect')).toHaveLength(2);
  });
});

it('leaving gives the seat back and ends everything', async () => {
  await watching();
  session.leave();
  session.leave();
  expect(line.did).toEqual(['connect', 'close:4100']);
  expect(page.state).toBe(2);
  session.away(true);
  session.away(false);
  await later(5000);
  expect(line.did).toHaveLength(2);
});

describe('the film gets quieter while somebody talks', () => {
  it('only where this phone wants it, and back again when nobody does or voice is over', () => {
    let wants = false;
    start({ voice: talks(true), quieter: () => wants });
    line.says(welcome(playing(item('one', A))));
    screen();
    page.ready();
    voiced.talking(['s']);
    expect(page.isSoft).toBe(false);
    voiced.talking([]);
    wants = true;
    voiced.talking(['s']);
    expect(page.isSoft).toBe(true);
    voiced.talking([]);
    expect(page.isSoft).toBe(false);
    // My own words: a microphone that takes the film for them would turn it down and up without end.
    voiced.talking(['a']);
    expect(page.isSoft).toBe(false);
    voiced.talking(['s']);
    voiced.end();
    expect(page.isSoft).toBe(false);
  });

  it('a new page hears of it as soon as YouTube is there', () => {
    start({ voice: talks(true), quieter: () => true });
    line.says(welcome(playing(item('one', A))));
    voiced.talking(['s']);
    screen();
    expect(page.isSoft).toBe(false);
    page.ready();
    expect(page.isSoft).toBe(true);
  });
});
