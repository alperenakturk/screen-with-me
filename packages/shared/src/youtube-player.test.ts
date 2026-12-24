/// <reference types="youtube" />
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createYouTubePlayer } from '../../../apps/web/src/players/youtube.ts';
import { ServerClock } from './clock.ts';
import type { PlayerAdapter } from './player.ts';
import { expectedPosition, type ClientMessage, type PlaybackState } from './protocol.ts';
import { SyncEngine } from './sync-engine.ts';

/** YouTube's player as the website sees it, with the speeds measured on the real one (card SYNC2). */
class FakeYT {
  static last: FakeYT;
  state = -1;
  rate = 1;
  time = 0;
  length = 600;
  live: boolean | undefined = false;
  rates: number[] = [];
  private since = Date.now();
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
  getCurrentTime = () => this.time + (this.state === 1 ? ((Date.now() - this.since) / 1000) * this.rate : 0);
  getDuration = () => this.length;
  getPlayerState = () => this.state;
  getPlaybackRate = () => this.rate;
  getVideoLoadedFraction = () => 1;
  getVideoData = () => (this.live === undefined ? undefined : { isLive: this.live });
  isMuted = () => true;
  playVideo = () => this.become(1);
  pauseVideo = () => this.become(2);
  seekTo = (seconds: number) => {
    this.time = seconds;
    this.since = Date.now();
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
