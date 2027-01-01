import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServerClock } from '@swm/shared/clock';
import { expectedPosition, type ClientMessage, type PlaybackState } from '@swm/shared/protocol';
import { SyncEngine } from '@swm/shared/sync-engine';
import { FakePage } from '../../test/fake-page.ts';
import { createBridge, type Bridge } from './bridge.ts';
import type { PlayerMessage } from './messages.ts';

const A = 'aqz-KE-bpKQ';
const B = 'M7lc1UVf-VE';
let bridge: Bridge;
let page: FakePage;
/** Off: the page is still there, but its words do not arrive. */
let line = true;
const heard = { opened: vi.fn(), lost: vi.fn(), refused: vi.fn(), shows: vi.fn(), events: [] as string[] };
const state = (part: Partial<Extract<PlayerMessage, { t: 'state' }>>): PlayerMessage => ({ t: 'state', video: A, state: 1, time: 10, duration: 600, rate: 1, loaded: 0.1, at: Date.now(), done: 99, quiet: false, ...part });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  line = true;
  heard.events = [];
  for (const f of [heard.opened, heard.lost, heard.refused, heard.shows]) f.mockReset();
  bridge = createBridge({ now: () => Date.now(), onOpened: heard.opened, onLost: heard.lost, onShows: heard.shows, onRefused: heard.refused });
  bridge.onEvent((e) => heard.events.push(e));
  page = new FakePage((m) => { if (line) bridge.message(m); }, A, 12);
  bridge.view(page, A, 12);
});
afterEach(() => { page.close(); bridge.destroy(); vi.useRealTimers(); });
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('opening', () => {
  it('is open once the page speaks about the wanted video', () => {
    expect(bridge.getTime()).toBe(12);
    expect(heard.opened).not.toHaveBeenCalled();
    page.ready();
    expect(heard.opened).toHaveBeenCalledTimes(1);
    expect([bridge.isPaused(), bridge.isEnded(), bridge.getTime(), bridge.getDuration()]).toEqual([true, false, 12, 600]);
  });

  it('opens another video at the right second, playing or only ready', () => {
    page.ready();
    bridge.show(B, 90, true);
    expect(page.video).toBe(B);
    expect(heard.opened).toHaveBeenCalledTimes(2);
    expect([bridge.isPaused(), bridge.getTime()]).toEqual([false, 90]);
    bridge.show(A, 5, false);
    expect([bridge.isPaused(), bridge.getTime()]).toEqual([true, 5]);
  });

  it('takes nothing about the video before', () => {
    page.ready();
    line = false;
    bridge.show(B, 3, true);
    line = true;
    bridge.message(state({ video: A, state: 0, time: 600 }));
    expect([bridge.getTime(), bridge.isEnded(), bridge.isPaused()]).toEqual([3, false, true]);
    expect(heard.lost).not.toHaveBeenCalled();
  });

  it('says which video is to be seen, as soon as it is, and not about one it no longer wants', () => {
    page.ready();
    expect(heard.shows).toHaveBeenLastCalledWith(A);
    line = false;
    bridge.show(B, 3, true);
    line = true;
    heard.shows.mockReset();
    for (const video of [A, B]) bridge.message({ t: 'opens', video });
    expect(heard.shows.mock.calls).toEqual([[B]]);
    // Without that word its first report says it too.
    bridge.message(state({ video: B, state: 3, time: 3 }));
    expect(heard.shows.mock.calls).toEqual([[B], [B]]);
  });

  it('a start that YouTube puts somewhere else (the room stood past the video\'s end) is nobody\'s jump', () => {
    page.ready();
    line = false;
    bridge.show(B, 39, false);
    bridge.message(state({ video: B, state: 5, time: 39, duration: 25 }));
    heard.opened.mockReset();
    void bridge.play();
    for (const [now, time] of [[-1, 0], [3, 0], [1, 0.2]] as const) bridge.message(state({ video: B, state: now, time, duration: 25 }));
    // The engine begins anew and brings it to the room.
    expect(heard.opened).toHaveBeenCalledTimes(1);
    expect(heard.events).toEqual([]);
  });

  it('the same video once more does not begin with its old end', () => {
    page.ready();
    page.jump(600);
    page.become(0);
    expect(bridge.isEnded()).toBe(true);
    line = false;
    bridge.show(A, 0, true);
    line = true;
    bridge.message(state({ state: 0, time: 600 }));
    expect([bridge.isEnded(), bridge.getTime()]).toEqual([false, 0]);
    bridge.message(state({ state: 3, time: 0 }));
    expect([bridge.isEnded(), bridge.isPaused()]).toEqual([false, true]);
    void bridge.play();
    expect(bridge.isPaused()).toBe(false);
  });

  it('a silent page is opened all the same after four seconds, so the engine can ask again', async () => {
    page.ready();
    heard.opened.mockClear();
    line = false;
    bridge.show(B, 0, true);
    await later(3900);
    expect(heard.opened).not.toHaveBeenCalled();
    await later(200);
    expect(heard.opened).toHaveBeenCalledTimes(1);
  });

  it('says when the player went to a video nobody asked for (a tap on a suggestion)', async () => {
    page.ready();
    await later(5000);
    page.video = B;
    page.report();
    expect(heard.lost).toHaveBeenCalledTimes(1);
    expect(bridge.getTime()).toBe(12);
  });

  it('a video asked for while the page was still loading is asked for again', async () => {
    bridge.show(B, 0, true);
    // The page knew nothing of it: its script was not there yet.
    page.close();
    page = new FakePage((m) => bridge.message(m), A);
    page.ready();
    await later(1500);
    expect(heard.lost).toHaveBeenCalledTimes(1);
  });

  it('a word from before our last command counts for nothing', async () => {
    page.ready();
    void bridge.play();
    await later(3000);
    page.there = 400;
    page.back = 50;
    bridge.show(A, 14, false);
    await later(390);
    // The page has only sent what it was doing before the command got there.
    expect([bridge.isPaused(), bridge.getTime()]).toEqual([true, 14]);
    await later(400);
    expect([bridge.isPaused(), bridge.getTime(), page.state]).toEqual([true, 14, 5]);
    expect(heard.events).toEqual([]);
  });

  it('an error about the video before is not the new one\'s', () => {
    page.ready();
    page.there = 100;
    bridge.show(B, 0, true);
    bridge.message({ t: 'error', code: 150, done: 0 });
    expect(heard.refused).not.toHaveBeenCalled();
    bridge.message({ t: 'error', code: 150, done: 1 });
    expect(heard.refused).toHaveBeenCalledWith(150);
  });

  it('a live stream may run past the length it began with', async () => {
    page.ready();
    page.length = 100_000;
    for (const time of [5000, 5001, 5002]) { bridge.message(state({ time, duration: 4990 })); expect(bridge.getTime()).toBe(time); }
  });
});

describe('the time', () => {
  beforeEach(() => { page.ready(); void bridge.play(); });

  it('runs on between two reports', async () => {
    await later(1000);
    line = false;
    await later(120);
    expect(bridge.getTime()).toBeCloseTo(13.12, 2);
    page.rate(2);
  });

  it('stands still when the page has been silent for a second and a half, and says so when it is back', async () => {
    await later(1000);
    line = false;
    await later(5000);
    expect(bridge.getTime()).toBeCloseTo(14.5, 1);
    heard.opened.mockClear();
    line = true;
    page.report();
    // Not a jump of a person: the engine begins afresh with it.
    expect(heard.opened).toHaveBeenCalledTimes(1);
    expect(bridge.getTime()).toBeCloseTo(18, 1);
  });

  it('a report from long ago, or from the future, moves nothing', () => {
    bridge.message(state({ time: 300, at: Date.now() - 1500 }));
    bridge.message(state({ time: 300, at: Date.now() + 1500 }));
    expect(bridge.getTime()).toBeCloseTo(12, 1);
  });

  it('never runs past the end', async () => {
    page.jump(599.9);
    line = false;
    await later(1200);
    expect(bridge.getTime()).toBe(600);
  });
});

describe('commands', () => {
  beforeEach(() => page.ready());

  it('tells the engine what a person does in the player', async () => {
    page.become(1);
    page.become(2);
    page.rate(1.5);
    expect(heard.events).toEqual(['play', 'pause', 'ratechange']);
    expect(bridge.isPaused()).toBe(true);
  });

  it('a busy phone: a word from before our last command is nobody\'s pause, however late it comes', async () => {
    const said = (part: Parameters<typeof state>[0]) => bridge.message(state(part));
    page.ready();
    void bridge.play();
    bridge.pause();
    await later(3000);
    heard.events = [];
    // The room goes on, but the page is so busy that it has not even heard of it when it says once more how it stands.
    line = false;
    void bridge.play();
    await later(1200);
    said({ state: 3, done: 2 });
    said({ state: 2, done: 2 });
    await later(400);
    said({ state: 2, done: 2 });
    expect(heard.events).toEqual([]);
    said({ state: 1, done: 3 });
    said({ state: 2, done: 3 });
    expect(heard.events).toEqual(['pause']);
  });

  it('a busy phone: the page has heard our play, but the video still stands: nobody\'s pause either', async () => {
    const said = (part: Parameters<typeof state>[0]) => bridge.message(state(part));
    page.ready();
    void bridge.play();
    bridge.pause();
    await later(3000);
    line = false;
    said({ state: 3, done: 2 });
    heard.events = [];
    void bridge.play();
    await later(900);
    said({ state: 2, done: 3 });
    said({ state: 3, done: 3 });
    expect([heard.events, bridge.isPaused()]).toEqual([[], false]);
    said({ state: 2, done: 3 });
    expect([heard.events, bridge.isPaused()]).toEqual([['pause'], true]);
  });

  it('a busy phone: our own pause counts as ours from when the page did it', async () => {
    const said = (part: Parameters<typeof state>[0]) => bridge.message(state(part));
    page.ready();
    void bridge.play();
    await later(3000);
    line = false;
    bridge.pause();
    void bridge.play();
    heard.events = [];
    await later(2500);
    said({ state: 3, done: 3 });
    await later(300);
    said({ state: 2, done: 3 });
    said({ state: 3, done: 3 });
    expect([heard.events, bridge.isPaused()]).toEqual([[], false]);
  });

  it('a command that never arrived does not make the page deaf: soon a person counts again', async () => {
    page.ready();
    void bridge.play();
    await later(3000);
    line = false;
    void bridge.play();
    await later(4500);
    heard.events = [];
    bridge.message(state({ state: 1, done: 1 }));
    bridge.message(state({ state: 2, done: 1 }));
    expect(heard.events).toEqual(['pause']);
  });

  it('loading counts as what was asked for last', async () => {
    page.delay = 3000;
    void bridge.play();
    expect(bridge.isPaused()).toBe(false);
    bridge.pause();
    expect(bridge.isPaused()).toBe(true);
    page.become(3);
    expect(bridge.isPaused()).toBe(true);
  });

  it('play says ok once it plays', async () => {
    page.delay = 700;
    const asked = bridge.play();
    await later(1200);
    expect(await asked).toBe('ok');
    expect(page.asked.play).toBe(1);
  });

  it('play says blocked when the phone wants a tap', async () => {
    page.refuseSound = true;
    expect(await bridge.play()).toBe('blocked');
    expect(bridge.isPaused()).toBe(true);
  });

  it('sends a play that got lost once more, and only once', async () => {
    page.drops = 1;
    const asked = bridge.play();
    await later(1200);
    expect([page.asked.play, page.state]).toEqual([2, 1]);
    expect(await asked).toBe('ok');
    await later(3000);
    expect(page.asked.play).toBe(2);
  });

  it('gives no answer for ever: after five seconds it is ok', async () => {
    page.play = () => {};
    const asked = bridge.play();
    await later(5300);
    expect(await asked).toBe('ok');
  });

  it('warmed up means the page has said so; nobody has played or paused anything', async () => {
    page.ready();
    page.delay = 900;
    const done = vi.fn();
    void bridge.prime!().then(done);
    await later(800);
    expect([done.mock.calls.length, bridge.isPaused(), bridge.getTime()]).toEqual([0, true, 12]);
    await later(200);
    expect(done).toHaveBeenCalledTimes(1);
    void bridge.play();
    await later(20);
    expect([page.state, bridge.isPaused(), heard.events]).toEqual([1, false, []]);
  });

  it('a play, another video or the end of the page leaves nobody told that the old one is warm', async () => {
    page.ready();
    page.delay = 900;
    const done = vi.fn();
    void bridge.prime!().then(done);
    void bridge.play();
    await later(3000);
    bridge.show(B, 0, false);
    await later(1500);
    void bridge.prime!().then(done);
    bridge.show(A, 0, false);
    await later(3000);
    void bridge.prime!().then(done);
    bridge.view(null);
    await later(3000);
    expect(done).not.toHaveBeenCalled();
    expect(heard.events).toEqual([]);
  });

  it('what plays or is over needs no warming up', async () => {
    page.ready();
    void bridge.play();
    await later(100);
    await expect(bridge.prime!()).resolves.toBeUndefined();
    page.become(0);
    await expect(bridge.prime!()).resolves.toBeUndefined();
    expect(page.asked.prime).toBe(0);
  });

  it('passes on what YouTube refuses', () => {
    bridge.message({ t: 'error', code: 150, done: 99 });
    expect(heard.refused).toHaveBeenCalledWith(150);
  });

  it('does nothing without a page', () => {
    bridge.view(null);
    expect(() => { void bridge.play(); bridge.pause(); void bridge.prime!(); bridge.seek(3); bridge.setRate(2); bridge.show(B, 0, true); }).not.toThrow();
    expect(page.asked).toEqual({ play: 0, pause: 0, seek: 0, load: 0, prime: 0 });
  });
});

describe('small speed steps (card SYNC2)', () => {
  it('may be tried only while a video plays that is not live', () => {
    page.ready();
    expect(bridge.mayNudge!()).toBe(false);
    for (const [now, may] of [[1, true], [2, false], [3, false], [0, false]] as const) {
      page.become(now);
      expect(bridge.mayNudge!()).toBe(may);
    }
    // A live channel counts from its start, and at its newest second the time is past the length.
    bridge.message(state({ time: 604, duration: 600 }));
    expect(bridge.mayNudge!()).toBe(false);
    bridge.message(state({ time: 12_721_205, duration: 12_724_800 }));
    expect(bridge.mayNudge!()).toBe(false);
  });

  it('a film file in a room that stands: somebody moves its bar before it ever played, and the room hears of the new second', async () => {
    page.ready();
    const sent: ClientMessage[] = [];
    const clock = new ServerClock(() => Date.now());
    clock.addSample(Date.now(), Date.now());
    const engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), fastStart: true });
    engine.receive({ item: { id: 'a', media: { kind: 'youtube', id: A }, title: null, by: 'Alex' }, paused: true, position: 12, rate: 1, updatedAt: Date.now() });
    engine.attach(bridge);
    await later(3000);
    expect(sent).toEqual([]);
    page.jump(400);
    page.become(2);
    await later(1500);
    engine.destroy();
    expect(sent).toEqual([expect.objectContaining({ t: 'seek', position: 400 })]);
  });

  it('a video that lost its play and does not wake on a jump either is asked to play again, where the room is by then', async () => {
    page.asleep = true;
    page.ready();
    const sent: ClientMessage[] = [];
    const clock = new ServerClock(() => Date.now());
    clock.addSample(Date.now(), Date.now());
    const engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), fastStart: true });
    heard.opened.mockImplementation(() => { engine.detach(); engine.attach(bridge); });
    const room: PlaybackState = { item: { id: 'a', media: { kind: 'youtube', id: A }, title: null, by: 'Alex' }, paused: false, position: 12, rate: 1, updatedAt: Date.now() };
    engine.receive(room);
    engine.attach(bridge);
    await later(12_000);
    expect(page.state).toBe(1);
    expect(Math.abs(page.time - expectedPosition(room, Date.now()))).toBeLessThan(1);
    engine.destroy();
    expect(sent.filter((m) => m.t !== 'ready')).toEqual([]);
  });

  /** A phone 0.4 s behind the room for `ms`, with a player that rounds speeds down to `step`: the gap left, and what the page was told. */
  async function behind(step: number, ms: number) {
    const told: number[] = [];
    const rate = page.rate.bind(page);
    page.rate = (wanted) => { told.push(wanted); rate(Math.floor(wanted / step + 1e-6) * step); };
    page.there = page.back = 60;
    page.ready();
    await later(100);
    const sent: ClientMessage[] = [];
    const clock = new ServerClock(() => Date.now());
    clock.addSample(Date.now(), Date.now());
    const engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), fastStart: true });
    const room: PlaybackState = { item: { id: 'a', media: { kind: 'youtube', id: A }, title: null, by: 'Alex' }, paused: false, position: 12, rate: 1, updatedAt: Date.now() };
    engine.receive(room);
    engine.attach(bridge);
    await later(400);
    page.jump(expectedPosition(room, Date.now()) - 0.4);
    await later(ms);
    const gap = page.time - expectedPosition(room, Date.now());
    engine.destroy();
    return { gap, told, sent };
  }

  it('a phone that landed behind the room comes into step, and the room hears nothing', async () => {
    const { gap, told, sent } = await behind(0.05, 14_000);
    expect(Math.abs(gap)).toBeLessThan(0.06);
    expect(told).toEqual([1.05, 1]);
    expect(sent).toEqual([]);
  });

  it('a phone whose player knows only steps of 0.25 stays as it was, asked once', async () => {
    const { gap, told, sent } = await behind(0.25, 60_000);
    expect(gap).toBeCloseTo(-0.4, 1);
    expect(told).toEqual([1.05, 1]);
    expect(sent).toEqual([]);
  });
});
