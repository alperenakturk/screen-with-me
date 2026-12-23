import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomConnectionOptions } from '@swm/shared/connection';
import type { ClientMessage, Member, PlaybackState, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { FakePage } from '../../test/fake-page.ts';
import { createRoomSession, type Line, type RoomSession, type RoomSessionOptions } from './room-session.ts';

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
  reconnect() { this.did.push('reconnect'); }
  setAway(on: boolean) { this.did.push(`away:${on}`); }
  send(m: ClientMessage) { if (this.open) this.sent.push(m); return this.open; }
  says(m: ServerMessage) { this.options.onMessage(m); }
  kinds() { return this.sent.map((m) => m.t).filter((t) => t !== 'ready'); }
}

let line: FakeLine;
let page: FakePage;
let session: RoomSession;
let seats: string[];
const playing = (it: QueueItem | null, position = 0, paused = false): PlaybackState => ({ item: it, paused, position, rate: 1, updatedAt: Date.now() });
const welcome = (state: PlaybackState, extra: object = {}): ServerMessage => ({ t: 'welcome', you: 'a', state, queue: [], members: [alex, sam], hostId: 's', chat: [], ...extra });
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const roomTime = () => { const s = session.store.get().playback!; return s.position + (s.paused ? 0 : (Date.now() - s.updatedAt) / 1000); };

function start(extra: Partial<RoomSessionOptions> = {}) {
  seats = [];
  session = createRoomSession({
    origin: 'https://rooms.example.com', roomId: 'abc123', name: 'Alex', avatar: 'chef', cid: 'c'.repeat(32), onSeat: (id) => seats.push(id),
    connect: (options) => (line = new FakeLine(options)), ...extra,
  });
  line.options.clock.addSample(Date.now(), Date.now());
}
/** The screen puts YouTube's page up, as it does when a video is on. */
function screen(video = session.first()!.videoId, at = session.first()!.start) {
  page = new FakePage((m) => session.message(m), video, at);
  session.view(page, video, at);
}
/** In the room, watching along since ten seconds. */
async function watching(extra?: Partial<RoomSessionOptions>) {
  start(extra);
  line.says(welcome(playing(item('i1'), 30)));
  screen();
  page.ready();
  await later(10_000);
}

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_800_000_000_000); });
afterEach(() => { session.leave(); page?.close(); vi.useRealTimers(); });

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
    session.away(true);
    session.away(false);
    await later(20_000);
    expect(line.did.filter((d) => d === 'connect')).toHaveLength(1);
    expect(line.kinds()).toEqual([]);
  });
});

describe('watching along', () => {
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

  it('a video that is over starts again from its beginning', async () => {
    await watching();
    line.says({ t: 'state', state: playing(item('i1'), 600, true), action: 'pause', by: { id: 'system', name: '' }, ended: true });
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
    session.message({ t: 'state', video: A, state: 0, time: 600, duration: 600, rate: 1, loaded: 1, at: Date.now() });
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

  it('a page that comes up late shows what is on now', async () => {
    start();
    line.says(welcome(playing(item('i1'))));
    const first = session.first()!;
    line.says({ t: 'state', state: playing(item('i2', B)), action: 'next', by: sam });
    screen(first.videoId, first.start);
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
    line.says({ t: 'state', state: playing(item('q1', B)), action: 'next', by: sam });
    expect(session.store.get().player.over).toBe(false);
  });
});

describe('trouble with the player', () => {
  it('a video YouTube refuses is said, holds nobody up, and the next one is fine', async () => {
    await watching();
    session.message({ t: 'error', code: 150 });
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
    await watching({ inVoice: () => true });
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
