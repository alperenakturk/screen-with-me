/// <reference types="youtube" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createYouTubePlayer } from '../../../apps/web/src/players/youtube.ts';
import { ServerClock } from './clock.ts';
import type { PlayerAdapter } from './player.ts';
import { expectedPosition, type ClientMessage, type PlaybackState } from './protocol.ts';
import { SyncEngine } from './sync-engine.ts';

/**
 * YouTube's player as the website sees it, with the speeds measured on the real one (card SYNC2). With `loadMs` it also
 * starts like the real one (card SYNC5, measured 27 Dec 2026): a video that has never played starts when it is told to
 * jump, stays standing when it is cued, and says 0 for a moment when it is then told to play.
 */
class FakeYT {
  static last: FakeYT;
  static loadMs = 0;
  state = -1;
  /** What our code has told it, in order. */
  told: string[] = [];
  rate = 1;
  time = 0;
  length = 600;
  live: boolean | undefined = false;
  rates: number[] = [];
  private since = Date.now();
  private zeroUntil = 0;
  private loading: ReturnType<typeof setTimeout> | undefined;
  private readonly events: Record<string, (event: { data: number }) => void>;

  constructor(_host: unknown, options: { events: Record<string, (event: { data: number }) => void> }) {
    this.events = options.events;
    FakeYT.last = this;
    setTimeout(() => this.events.onReady!({ data: 0 }), 10);
  }
  private become(state: number): void {
    this.settle();
    this.state = state;
    this.events.onStateChange!({ data: state });
  }
  private settle(): void {
    this.time = this.getCurrentTime();
    this.since = Date.now();
  }
  getCurrentTime = () => (Date.now() < this.zeroUntil ? 0 : this.time + (this.state === 1 ? ((Date.now() - this.since) / 1000) * this.rate : 0));
  getDuration = () => this.length;
  getPlayerState = () => this.state;
  getPlaybackRate = () => this.rate;
  getVideoLoadedFraction = () => 1;
  getVideoData = () => (this.live === undefined ? undefined : { isLive: this.live });
  isMuted = () => true;
  playVideo = () => {
    this.told.push('play');
    this.start();
  };
  /** Play, by our code or by somebody's press on YouTube's own button. */
  start(): void {
    if (!FakeYT.loadMs) return this.become(1);
    if (this.state === 1 || this.state === 3) return;
    if (this.state === 5) this.zeroUntil = Date.now() + 160;
    this.state = 3;
    this.events.onStateChange!({ data: 3 });
    this.loading = setTimeout(() => {
      this.zeroUntil = 0;
      this.become(1);
    }, FakeYT.loadMs);
  }
  pauseVideo = () => {
    this.told.push('pause');
    clearTimeout(this.loading);
    this.become(2);
  };
  seekTo = (seconds: number) => {
    this.told.push('seek');
    this.time = seconds;
    this.since = Date.now();
    if (FakeYT.loadMs && (this.state === -1 || this.state === 5)) this.start();
  };
  cueVideoById = ({ startSeconds }: { videoId: string; startSeconds: number }) => {
    this.told.push('cue');
    setTimeout(() => {
      this.time = startSeconds;
      this.state = -1;
      this.events.onStateChange!({ data: -1 });
      this.become(5);
    }, 90);
  };
  setPlaybackRate = (rate: number) => {
    this.rates.push(rate);
    const next = Math.floor(rate * 20 + 1e-6) / 20;
    setTimeout(() => {
      if (next === this.rate) return;
      this.settle();
      this.rate = next;
      this.events.onPlaybackRateChange!({ data: next });
    }, 3);
  };
  destroy = () => {};
}

let player: PlayerAdapter;
let yt: FakeYT;

beforeEach(async () => {
  vi.useFakeTimers({ now: 1_000_000 });
  const YT = { Player: FakeYT, PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
  vi.stubGlobal('window', { YT });
  vi.stubGlobal('YT', YT);
  vi.stubGlobal('document', { createElement: () => ({}) });
  const making = createYouTubePlayer({ append() {}, replaceChildren() {} } as unknown as HTMLElement, 'aqz-KE-bpKQ', () => {});
  await vi.advanceTimersByTimeAsync(20);
  player = await making;
  yt = FakeYT.last;
});
afterEach(() => {
  player.destroy();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('card SYNC2: when the website lets the engine try a small step on YouTube', () => {
  it('while a video plays, not while it loads, stands or is over', () => {
    for (const [state, may] of [[1, true], [-1, false], [0, false], [2, false], [3, false], [5, false]] as const) {
      yt.state = state;
      expect(player.mayNudge!()).toBe(may);
    }
  });

  it('never on a live stream, also when YouTube no longer says which one is live', () => {
    yt.state = 1;
    yt.live = true;
    expect(player.mayNudge!()).toBe(false);
    yt.live = undefined;
    expect(player.mayNudge!()).toBe(true);
    yt.time = yt.length + 4;
    expect(player.mayNudge!()).toBe(false);
  });

  it('with the engine: a late guest comes into step, and the room hears nothing', async () => {
    const sent: ClientMessage[] = [];
    const clock = new ServerClock(() => Date.now());
    clock.addSample(Date.now(), Date.now());
    const engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), fastStart: true });
    const room: PlaybackState = { item: { id: 'a', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Alex' }, paused: false, position: 20, rate: 1, updatedAt: Date.now() };
    engine.receive(room);
    engine.attach(player);
    await vi.advanceTimersByTimeAsync(300);
    // It loaded for a moment after the jump.
    yt.time -= 0.4;
    await vi.advanceTimersByTimeAsync(11_000);
    expect(Math.abs(yt.getCurrentTime() - expectedPosition(room, Date.now()))).toBeLessThan(0.05);
    expect(yt.rates).toEqual([1.05, 1]);
    expect(yt.rate).toBe(1);
    expect(sent).toEqual([]);
    engine.destroy();
  });
});

describe('card SYNC5: a guest who joins a paused room starts it for nobody', () => {
  let engine: SyncEngine;
  let sent: ClientMessage[];
  /** What the browser says: something was pressed on the page in the last seconds ("Join", say). */
  let active: boolean;
  const room = (over: Partial<PlaybackState> = {}): PlaybackState => ({
    item: { id: 'a', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Alex' }, paused: true, position: 12.4, rate: 1, updatedAt: Date.now(), ...over,
  });
  const run = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const join = (loadMs: number, state = room()) => {
    FakeYT.loadMs = loadMs;
    engine.receive(state);
    engine.attach(player);
  };

  beforeEach(() => {
    active = true;
    vi.stubGlobal('navigator', { userActivation: { get isActive() { return active; } } });
    sent = [];
    const clock = new ServerClock(() => Date.now());
    clock.addSample(Date.now(), Date.now());
    engine = new SyncEngine({ clock, send: (m) => (m.t === 'ready' ? undefined : sent.push(m)), wallNow: () => Date.now(), fastStart: true });
  });
  afterEach(() => {
    engine.destroy();
    FakeYT.loadMs = 0;
  });

  it.each([100, 650, 1500, 3000, 8000])('YouTube loads for %i ms: it stands at the place of the room and nobody hears a thing', async (loadMs) => {
    for (active of [true, false]) {
      join(loadMs);
      expect(player.getTime()).toBeCloseTo(12.4);
      await run(loadMs + 3000);
      expect(sent).toEqual([]);
      expect(yt.state).not.toBe(1);
      expect(player.isPaused()).toBe(true);
      expect(player.getTime()).toBeCloseTo(12.4);
    }
  });

  it.each([150, 700, 3000])("a press on YouTube's own button %i ms after joining starts the room, from its place", async (ms) => {
    for (const loadMs of [100, 650, 3000]) {
      yt.state = -1;
      join(loadMs);
      await run(ms);
      yt.start();
      await run(loadMs + 2500);
      expect(sent.map((m) => m.t)).toEqual(['play']);
      expect((sent[0] as { position: number }).position).toBeCloseTo(12.4, 1);
      expect(yt.state).toBe(1);
      engine.detach();
      sent = [];
    }
  });

  it("so does one from before YouTube's player was ready", async () => {
    for (const loadMs of [100, 650, 3000]) {
      FakeYT.loadMs = loadMs;
      const making = createYouTubePlayer({ append() {}, replaceChildren() {} } as unknown as HTMLElement, 'aqz-KE-bpKQ', () => {});
      await run(1);
      yt = FakeYT.last;
      yt.start();
      await run(20);
      player = await making;
      join(loadMs);
      await run(loadMs + 2500);
      expect(sent.map((m) => m.t)).toEqual(['play']);
      expect((sent[0] as { position: number }).position).toBeCloseTo(12.4, 1);
      engine.detach();
      sent = [];
    }
  });

  it('so does a press on our own', async () => {
    join(1500);
    await run(700);
    engine.requestPlay(true);
    await run(4000);
    expect(sent.map((m) => m.t)).toEqual(['play']);
    expect((sent[0] as { position: number }).position).toBeCloseTo(12.4, 1);
  });

  it('somebody else starts the room: the guest follows, and nobody hears of a jump', async () => {
    join(650);
    await run(2000);
    const plays = room({ paused: false, updatedAt: Date.now() });
    engine.receive(plays);
    await run(15_000);
    expect(yt.state).toBe(1);
    expect(sent).toEqual([]);
    expect(Math.abs(player.getTime() - expectedPosition(plays, Date.now()))).toBeLessThan(0.3);
  });

  it('even in the very moment the guest is put in place (YouTube loses a play while it gets a video ready)', async () => {
    join(650);
    await run(30);
    engine.receive(room({ paused: false, updatedAt: Date.now() }));
    await run(6000);
    expect(yt.state).toBe(1);
    expect(sent).toEqual([]);
  });

  it('3-2-1 in the middle of a video (card APP16): the guest gets it ready at its place, not at 0:00', async () => {
    for (const ms of [5, 95, 400]) {
      yt.state = -1;
      yt.time = 0;
      join(650);
      await run(ms);
      const plays = room({ paused: false, updatedAt: Date.now() + 3000 });
      engine.receive(plays);
      await run(2900);
      expect(player.getTime()).toBeCloseTo(12.4, 0);
      expect(yt.getCurrentTime()).toBeCloseTo(12.4, 0);
      await run(12_000);
      expect(yt.state).toBe(1);
      expect(sent).toEqual([]);
      expect(Math.abs(yt.getCurrentTime() - expectedPosition(plays, Date.now()))).toBeLessThan(0.3);
      engine.detach();
    }
  });

  it('a jump in the paused room moves the guest too and starts nothing', async () => {
    join(650);
    await run(2000);
    for (const position of [40, 7.5]) {
      engine.receive(room({ position, updatedAt: Date.now() }));
      await run(3000);
      expect(player.getTime()).toBeCloseTo(position);
    }
    expect(yt.state).not.toBe(1);
    expect(sent).toEqual([]);
  });

  it("the guest's own → is a jump for everyone, not a start", async () => {
    join(650);
    await run(2000);
    engine.requestSeek(5);
    await run(3000);
    expect(sent.map((m) => m.t)).toEqual(['seek']);
    expect(yt.state).not.toBe(1);
    expect(player.getTime()).toBeCloseTo(17.4);
  });

  it('a room that plays is joined as before: a jump and a play, nothing got ready first', async () => {
    join(650, room({ paused: false }));
    await run(5000);
    expect(yt.told.slice(0, 2)).toEqual(['seek', 'play']);
    expect(yt.told).not.toContain('cue');
    expect(yt.state).toBe(1);
    expect(sent).toEqual([]);
  });

  it('a video that has played is moved with a jump, as before', async () => {
    join(650, room({ paused: false }));
    await run(5000);
    engine.receive(room({ position: 60, updatedAt: Date.now() }));
    await run(3000);
    expect(yt.told).not.toContain('cue');
    expect(player.getTime()).toBeCloseTo(60);
    expect(yt.state).toBe(2);
    expect(sent).toEqual([]);
  });
});
