import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServerClock } from './clock.ts';
import type { PlayerAdapter, PlayerEvent } from './player.ts';
import type { ClientMessage, PlaybackState } from './protocol.ts';
import { expectedPosition, SHORT_LEAD_MS } from './protocol.ts';
import { PLAY_PRESS_MS, SyncEngine } from './sync-engine.ts';
import { createTwitchControl, TWITCH_CMD, type TwitchControl } from './twitch-player.ts';

/** Gerçek oynatıcı gibi davranan sahte oynatıcı. Zaman sadece `run` ile ilerler. */
class FakePlayer implements PlayerAdapter {
  fineRate = false;
  seekNoise = false;
  time = 0;
  paused = true;
  ended = false;
  stalled = false;
  rate = 1;
  autoplayAllowed = true;
  /** Card AP1: browsers let a muted video start even when they refuse sound (false: they refuse that too). */
  mutedAutoplayAllowed = true;
  muted = false;
  /** >0 ise oynat dendikten bu kadar sonra başlar (yavaş yükleme, reklam). */
  startDelayMs = 0;
  playCalls = 0;
  private wantsToPlay = false;
  private listeners: ((event: PlayerEvent) => void)[] = [];

  getTime = () => this.time;
  getDuration = () => 600;
  canPlayThrough?: () => boolean;
  prime?: () => Promise<void>;
  pressed?: () => boolean;
  isPaused = () => this.paused;
  isEnded = () => this.ended;
  getRate = () => this.rate;
  isMuted = () => this.muted;
  setMuted = (muted: boolean) => {
    this.muted = muted;
  };
  async play() {
    this.playCalls++;
    if (!this.autoplayAllowed && (!this.muted || !this.mutedAutoplayAllowed)) return 'blocked' as const;
    this.wantsToPlay = true;
    const start = () => {
      if (!this.wantsToPlay || !this.paused) return;
      this.paused = false;
      this.emit('play');
    };
    if (this.startDelayMs > 0) setTimeout(start, this.startDelayMs);
    else start();
    return 'ok' as const;
  }
  pause = () => {
    this.wantsToPlay = false;
    this.paused = true;
    this.emit('pause');
  };
  seek = (seconds: number) => {
    this.time = seconds;
  };
  setRate = (rate: number) => {
    this.rate = rate;
    this.emit('ratechange');
  };
  onEvent = (listener: (event: PlayerEvent) => void) => {
    this.listeners.push(listener);
  };
  destroy = () => {};

  emit(event: PlayerEvent) {
    for (const listener of this.listeners) listener(event);
  }
  tick(seconds: number) {
    if (!this.paused && !this.stalled) this.time += seconds * this.rate;
  }
}

let player: FakePlayer;
let sent: ClientMessage[];
let engine: SyncEngine;
let clock: ServerClock;
let autoplayBlocked: number;
let autoplayCleared: number;
let ended: string[];
/** "Herkes hazır" mesajları ayrı toplanır (diğer testler oynatma mesajlarına bakar). */
let readyReports: boolean[];

/** Gerçek zamanı ve oynatıcının zamanını birlikte ilerletir. */
async function run(ms: number) {
  for (let i = 0; i < ms; i += 50) {
    player.tick(0.05);
    await vi.advanceTimersByTimeAsync(50);
  }
}

function state(patch: Partial<PlaybackState> = {}): PlaybackState {
  return {
    item: { id: 'item1', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' }, title: null, by: 'Ali' },
    paused: false,
    position: 0,
    rate: 1,
    updatedAt: Date.now(),
    ...patch,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  player = new FakePlayer();
  sent = [];
  autoplayBlocked = 0;
  autoplayCleared = 0;
  ended = [];
  readyReports = [];
  clock = new ServerClock(() => Date.now());
  clock.addSample(Date.now(), Date.now());
  engine = new SyncEngine({
    clock,
    send: (message) => (message.t === 'ready' && !message.primed ? readyReports.push(message.ready) : sent.push(message)),
    onAutoplayBlocked: () => autoplayBlocked++,
    onAutoplayCleared: () => autoplayCleared++,
    onEnded: (itemId) => ended.push(itemId),
    wallNow: () => Date.now(),
  });
});

/** Card VS1: the site's engine (fast start on). */
function fastEngine(onStuck?: () => void): SyncEngine {
  engine.destroy();
  engine = new SyncEngine({
    clock,
    send: (m) => (m.t === 'ready' && !m.primed ? readyReports.push(m.ready) : sent.push(m)),
    wallNow: () => Date.now(),
    fastStart: true,
    onStuck,
  });
  return engine;
}

afterEach(() => {
  engine.destroy();
  vi.useRealTimers();
});

describe('applying remote state', () => {
  it('jumps to the room position and plays without echoing anything back', async () => {
    engine.receive(state({ position: 42 }));
    engine.attach(player);
    await run(2000);

    expect(player.paused).toBe(false);
    expect(player.time).toBeCloseTo(44, 0);
    expect(sent).toEqual([]);
  });

  it('follows a remote pause and seek', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(2000);

    engine.receive(state({ paused: true, position: 100 }));
    await run(2000);

    expect(player.paused).toBe(true);
    expect(player.time).toBe(100);
    expect(sent).toEqual([]);
  });
});

// Card QA5 (4): SoundCloud's widget takes our own seek late. Its position stays where it was (or it reports the old
// position once more) for over a second, then lands on our target: the jump after the engine's settle window was taken
// for the person's own seek ("Sam seeked to 0:07" in the chat, with nobody touching anything).
describe('a player that takes our own seek late (SoundCloud)', () => {
  /** Lands a seek `lateMs` after it was asked for; until then its time runs on from where it was. */
  class LateSeekPlayer extends FakePlayer {
    lateMs = 1600;
    override seek = (seconds: number) => {
      const at = Date.now();
      setTimeout(() => {
        this.time = seconds + (this.paused ? 0 : (Date.now() - at) / 1000);
      }, this.lateMs);
    };
  }

  it('a late landing at our own target is not sent as my seek', async () => {
    const late = new LateSeekPlayer();
    player = late;
    engine.receive(state({ position: 7 }));
    engine.attach(late);
    await run(5000);
    expect(late.time).toBeGreaterThan(11);
    expect(sent.filter((m) => m.t === 'seek')).toEqual([]);
    expect(engine.syncStats().lateSeeks).toBeGreaterThan(0);
  });

  it('the old position reported once more after our seek is not sent either', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(2000);
    // The room jumps to 1:00 (someone else's seek): my player goes there at once, then reports the old place again
    // (a stale progress message), then the new one.
    const old = player.time;
    engine.receive(state({ position: 60 }));
    await run(1200);
    const there = player.time;
    player.time = old + 1.2;
    await run(600);
    player.time = there + 0.6;
    await run(2000);
    expect(sent.filter((m) => m.t === 'seek')).toEqual([]);
  });

  it("the person's own seek a while later is still sent", async () => {
    const late = new LateSeekPlayer();
    player = late;
    engine.receive(state({ position: 7 }));
    engine.attach(late);
    await run(8000);
    late.time = 200;
    await run(600);
    expect(sent.filter((m) => m.t === 'seek')).toHaveLength(1);
  });
});

// Card QA6 (2): SoundCloud's widget, after a track opens (or after our seek / play), says "pause", "play" and jumps
// back and forth on its own for a few seconds: "Alex seeked to 0:20", "Alex paused", "Sam played" with nobody touching
// anything. A player with `settleMs` keeps those to itself; the person's own moves later still reach the room.
describe('a player that flaps while it settles (SoundCloud, QA6)', () => {
  class FlappyPlayer extends FakePlayer {
    readonly settleMs = 6000;
  }

  it('its own pause, play and jumps after the track opens are not sent; it is kept to the room', async () => {
    const flappy = new FlappyPlayer();
    player = flappy;
    engine.receive(state({ position: 16 }));
    engine.attach(flappy);
    await run(1500);
    // The widget pauses by itself, plays again, then reports a jump (it took our seek late, then some).
    flappy.pause();
    await run(1200);
    flappy.paused = false;
    flappy.emit('play');
    await run(800);
    flappy.time += 4;
    await run(800);
    // Another flap: pause, and play again a moment later.
    flappy.pause();
    await run(600);
    flappy.paused = false;
    flappy.emit('play');
    await run(3000);
    expect(sent.filter((m) => m.t === 'pause' || m.t === 'play' || m.t === 'seek')).toEqual([]);
    expect(flappy.paused).toBe(false);
    expect(engine.syncStats().settleNoise).toBeGreaterThan(0);
  });

  it("the person's own pause while it still settles is sent once it holds", async () => {
    const flappy = new FlappyPlayer();
    player = flappy;
    engine.receive(state({ position: 16 }));
    engine.attach(flappy);
    await run(2000);
    flappy.pause();
    await run(800);
    expect(sent.filter((m) => m.t === 'pause')).toEqual([]);
    await run(1500);
    expect(sent.filter((m) => m.t === 'pause')).toHaveLength(1);
    expect(flappy.paused).toBe(true);
  });

  it("the person's own jump far away (to 2:00) while it still settles is sent", async () => {
    const flappy = new FlappyPlayer();
    player = flappy;
    engine.receive(state({ position: 16 }));
    engine.attach(flappy);
    await run(2000);
    flappy.time = 120;
    await run(600);
    expect(sent.filter((m) => m.t === 'seek')).toHaveLength(1);
  });

  it("the person's own seek right after the room's pause (not a seek of ours) is sent", async () => {
    const flappy = new FlappyPlayer();
    player = flappy;
    engine.receive(state({ position: 16 }));
    engine.attach(flappy);
    await run(7000);
    // Someone else pauses: the engine pauses my player (a command, but no seek).
    engine.receive(state({ paused: true, position: flappy.time }));
    await run(1500);
    flappy.time = 120;
    await run(600);
    expect(sent.filter((m) => m.t === 'seek')).toHaveLength(1);
  });

  it("the person's own pause once it has settled is sent", async () => {
    const flappy = new FlappyPlayer();
    player = flappy;
    engine.receive(state({ position: 16 }));
    engine.attach(flappy);
    await run(9000);
    flappy.pause();
    await run(500);
    expect(sent.filter((m) => m.t === 'pause')).toHaveLength(1);
  });
});

describe('local user actions', () => {
  beforeEach(async () => {
    engine.receive(state());
    engine.attach(player);
    await run(2000);
  });

  it('broadcasts a pause after the debounce', async () => {
    player.pause();
    await run(400);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ t: 'pause' });
    expect((sent[0] as { position: number }).position).toBeCloseTo(2, 0);
  });

  it('treats a quick pause+play (YouTube scrubbing) as a seek, not a pause', async () => {
    player.seekNoise = true;
    player.pause();
    player.seek(300);
    await run(100);
    void player.play();
    await run(1000);
    expect(sent.map((m) => m.t)).toEqual(['seek']);
    expect((sent[0] as { position: number }).position).toBeCloseTo(300, 0);
  });

  it('still detects a seek made right after an unchanged state arrives', async () => {
    player.pause();
    await run(400);
    // Sunucu, bizim duraklatmamızı aynen geri yollar (hiçbir şey değişmez).
    engine.receive({ ...engine.getState()!, updatedAt: Date.now() });
    await run(100);
    player.seek(120);
    await run(600);
    expect(sent.map((m) => m.t)).toEqual(['pause', 'seek']);
    expect(sent[1]).toMatchObject({ position: 120 });
  });

  it("hears the user's pause even while the engine is busy correcting drift", async () => {
    player.fineRate = true;
    player.time -= 0.5; // geride kaldı → motor hafifçe hızlanır (kendi komutu)
    await run(500);
    expect(player.rate).toBeGreaterThan(1);
    player.pause();
    await run(500);
    expect(sent.map((m) => m.t)).toEqual(['pause']);
  });

  it("hears the user's pause right after the room jumped elsewhere", async () => {
    engine.receive(state({ position: 300, updatedAt: Date.now() }));
    await run(100);
    player.pause();
    await run(500);
    expect(sent.map((m) => m.t)).toEqual(['pause']);
  });

  it("a room message right after the user's pause does not undo it", async () => {
    // Normal <video>: duraklatma hemen gider.
    player.pause();
    engine.receive(state({ position: 2, updatedAt: Date.now() })); // hâlâ "oynuyor" diyen eski mesaj
    await run(500);
    expect(sent[0]).toMatchObject({ t: 'pause' });

    // YouTube: beklerken gelen mesaj videoyu yeniden başlatmaz.
    sent = [];
    engine.receive(state({ position: player.time, updatedAt: Date.now() }));
    await run(1500);
    player.seekNoise = true;
    player.pause();
    engine.receive(state({ position: player.time, updatedAt: Date.now() }));
    await run(500);
    expect(player.paused).toBe(true);
    expect(sent.map((m) => m.t)).toContain('pause');
  });

  it('detects a seek from the jump in time', async () => {
    player.seek(500);
    await run(600);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ t: 'seek' });
    const position = (sent[0] as { position: number }).position;
    expect(position).toBeGreaterThanOrEqual(500);
    expect(position).toBeLessThan(501);
  });

  it('does not mistake buffering for a seek', async () => {
    player.stalled = true;
    await run(800);
    player.stalled = false;
    await run(500);
    expect(sent).toEqual([]);
  });

  it('broadcasts speed changes', async () => {
    player.setRate(1.5);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ t: 'rate', rate: 1.5 });
  });

  it('does not broadcast the pause when the video ends, and reports the end once', async () => {
    player.ended = true;
    player.pause();
    await run(3000);
    expect(sent).toEqual([]);
    expect(ended).toEqual(['item1']);
  });
});

// Card QA6 (1): a file video played to its end with nothing queued. The first player to reach the end asks for the
// next one; the server stops the room on the last frame (as the room's own move, not "X paused"). The room's pause
// reaches the others while their own video still plays its last moments: that echo must not be sent back as theirs.
describe('the end of a video with nothing queued (QA6)', () => {
  beforeEach(async () => {
    engine.receive(state({ position: 590 }));
    engine.attach(player);
    await run(2000);
    sent = [];
  });

  it("the room's stop at the end reaches me just before my own end: my player stops, nothing is sent", async () => {
    engine.receive(state({ paused: true, position: 600 }));
    await run(300);
    // My player ends a moment later (the browser's own pause + ended at the last frame).
    player.ended = true;
    player.pause();
    await run(3000);
    expect(player.paused).toBe(true);
    expect(sent).toEqual([]);
  });

  it('my own natural end, then the room stopping there: one "next" from me, no pause', async () => {
    await run(8000);
    player.ended = true;
    player.pause();
    await run(1500);
    expect(ended).toEqual(['item1']);
    engine.receive(state({ paused: true, position: 600 }));
    await run(3000);
    expect(sent.filter((m) => m.t === 'pause' || m.t === 'seek' || m.t === 'play')).toEqual([]);
    expect(ended).toEqual(['item1']);
  });

  it('"Watch again" (the room plays from 0:00 after the stop) is not taken for my seek', async () => {
    player.ended = true;
    player.pause();
    engine.receive(state({ paused: true, position: 600 }));
    await run(1000);
    player.ended = false;
    engine.receive(state({ paused: false, position: 0 }));
    await run(3000);
    expect(player.paused).toBe(false);
    expect(player.time).toBeLessThan(5);
    expect(sent.filter((m) => m.t === 'pause' || m.t === 'seek' || m.t === 'play')).toEqual([]);
  });
});

describe('card ROOM-IDLE: a room whose place is past the video\'s end', () => {
  let past: [string, boolean | undefined][];
  beforeEach(() => {
    engine.destroy();
    past = [];
    engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), onEnded: (id, p) => past.push([id, p]), pastEnd: true });
  });

  it('left playing for hours, a video file: it clamps to its end and says "ended"; reported once, as past', async () => {
    player.seek = (t: number) => {
      player.time = Math.min(t, 600);
      player.ended = true;
      player.paused = true;
    };
    player.play = async () => 'ok' as const;
    engine.receive(state({ position: 600 + 12 * 3600 }));
    engine.attach(player);
    await run(6000);
    expect(past).toEqual([['item1', true]]);
  });

  it('left playing for hours, YouTube: it sits at its end, black, never playing nor "ended"; reported as past', async () => {
    player.seek = (t: number) => {
      player.time = Math.min(t, 600);
    };
    player.play = async () => 'ok' as const;
    engine.receive(state({ position: 600 + 12 * 3600 }));
    engine.attach(player);
    await run(6000);
    expect(past).toEqual([['item1', true]]);
  });

  it('a video that played to its end here (even noticed late): the normal end, never "past"', async () => {
    engine.receive(state({ position: 590 }));
    engine.attach(player);
    await run(3000);
    // My player played (it started), then the tab slept past the end.
    player.time = 600;
    player.ended = true;
    player.pause();
    await run(90_000);
    expect(past).toEqual([['item1', undefined]]);
  });

  it('a local clock days ahead does not seek a playing room past its end before the clock is known (CI15)', async () => {
    const DAY = 86_400_000;
    const ahead = new ServerClock(() => Date.now() + 55 * DAY);
    engine.destroy();
    engine = new SyncEngine({ clock: ahead, send: (m) => sent.push(m), wallNow: () => Date.now(), onEnded: (id, p) => past.push([id, p]), pastEnd: true });
    engine.receive(state({ position: 10 }));
    engine.attach(player);
    await run(1000);
    expect(player.getTime()).toBeLessThan(60);
    expect(sent.some((m) => m.t === 'next')).toBe(false);
    // The first sample comes in: the engine finds the room's real place.
    ahead.addSample(Date.now() + 55 * DAY, Date.now());
    await run(8000);
    expect(Math.abs(player.getTime() - 19)).toBeLessThan(1.5);
  });

  it('not before the server\'s clock is known (a wrong local clock never ends the room)', async () => {
    const unsynced = new ServerClock(() => Date.now());
    engine.destroy();
    engine = new SyncEngine({ clock: unsynced, send: (m) => sent.push(m), wallNow: () => Date.now(), onEnded: (id, p) => past.push([id, p]), pastEnd: true });
    engine.receive(state({ paused: true, position: 7200 }));
    engine.attach(player);
    await run(6000);
    expect(past).toEqual([]);
  });

  it('not while my player is elsewhere than its end (an ad, or a new video still loading on the old length)', async () => {
    player.getDuration = () => 30;
    engine.receive(state({ paused: true, position: 900 }));
    // The player stays where it is (an ad playing, a new video not loaded yet): no seek takes it to its end.
    player.seek = () => {};
    player.time = 5;
    engine.attach(player);
    await run(6000);
    expect(past).toEqual([]);
  });

  it('paused there by the room (idle): reported as past too', async () => {
    engine.receive(state({ paused: true, position: 7200, idle: true }));
    engine.attach(player);
    await run(6000);
    expect(past).toEqual([['item1', true]]);
  });

  it('off (the film page): a place past the end reports nothing', async () => {
    engine.destroy();
    engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), onEnded: (id, p) => past.push([id, p]) });
    engine.receive(state({ paused: true, position: 7200 }));
    engine.attach(player);
    await run(3000);
    expect(past).toEqual([]);
  });

  it('a stop at the end, even one reported late (within a minute of it), is not past: nothing is reported', async () => {
    engine.receive(state({ paused: true, position: 650 }));
    engine.attach(player);
    await run(3000);
    expect(past).toEqual([]);
  });
});

describe('our own ← / → keys (card YTK)', () => {
  beforeEach(async () => {
    engine.receive(state({ position: 100 }));
    engine.attach(player);
    await run(1000);
  });

  it('moves my player and sends one seek, without an echo afterwards', async () => {
    expect(engine.requestSeek(5)).toBe(true);
    expect(player.time).toBeCloseTo(106, 0);
    await run(1500);
    expect(sent.map((m) => m.t)).toEqual(['seek']);
    expect((sent[0] as { position: number }).position).toBeCloseTo(106, 0);
  });

  it('never goes below 0 or past the end', () => {
    engine.requestSeek(-500);
    expect(player.time).toBe(0);
    engine.requestSeek(5000);
    expect(player.time).toBeCloseTo(599.5, 1);
  });

  it('quick presses add up while the player still reports the old time (YouTube), not one jump', async () => {
    player.seek = () => {}; // the time stays at 100 for now, as YouTube's getCurrentTime() right after seekTo()
    const start = player.time;
    for (let i = 0; i < 6; i++) engine.requestSeek(5);
    expect((sent.at(-1) as { position: number }).position).toBeCloseTo(start + 30, 0);
    await run(2000);
    const later = player.time;
    engine.requestSeek(5); // long after: from the player's own time again
    expect((sent.at(-1) as { position: number }).position).toBeCloseTo(later + 5, 0);
  });

  it('does nothing without a player', () => {
    engine.detach();
    expect(engine.requestSeek(5)).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('drift correction', () => {
  it('jumps back in sync when far behind, silently', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(2000);

    // Oynatıcı yavaş yavaş geride kalıyor (3 saniyede toplam 1.5 sn). Bu bir sarma değil.
    for (let i = 0; i < 30; i++) {
      player.time -= 0.05;
      await run(100);
    }
    const roomTime = (Date.now() - 1_000_000) / 1000;
    expect(sent).toEqual([]);
    expect(Math.abs(player.time - roomTime)).toBeLessThan(1);
  });

  it('nudges the speed instead of jumping when the player supports it', async () => {
    player.fineRate = true;
    engine.receive(state());
    engine.attach(player);
    await run(2000);

    player.time -= 0.5;
    await run(600);
    expect(player.rate).toBeGreaterThan(1);
    await run(15_000);
    expect(player.rate).toBe(1);
    expect(sent).toEqual([]);
  });
});

describe('slow start', () => {
  it('does not hammer play() while the video is still loading', async () => {
    player.startDelayMs = 4000;
    engine.receive(state());
    engine.attach(player);
    await run(2500);
    expect(player.playCalls).toBe(1);
    await run(3000);
    expect(player.paused).toBe(false);
    expect(player.playCalls).toBeLessThanOrEqual(2);
    expect(sent).toEqual([]);
  });

  it("still hears the user's pause while the video is loading", async () => {
    player.startDelayMs = 5000;
    engine.receive(state());
    engine.attach(player);
    await run(1500);
    player.pause();
    await run(500);
    expect(sent.map((m) => m.t)).toEqual(['pause']);
  });
});

describe('"3-2-1, together" (a start held a few seconds ahead)', () => {
  it('waits paused at the start, reports no stall, and plays when the start comes', async () => {
    engine.attach(player);
    engine.receive(state({ position: 0, updatedAt: Date.now() + 3000 }));
    expect(engine.holdLeft()).toBeGreaterThan(2900);
    await run(2500);
    expect(player.paused).toBe(true);
    expect(player.time).toBe(0);
    expect(readyReports).toEqual([]);
    expect(sent).toEqual([]);
    await run(1000);
    expect(engine.holdLeft()).toBe(0);
    expect(player.paused).toBe(false);
    expect(player.time).toBeGreaterThan(0.2);
    expect(player.time).toBeLessThan(0.8);
    expect(sent).toEqual([]);
  });

  it('a player that was already playing goes back to the start and waits', async () => {
    engine.receive(state({ position: 0 }));
    engine.attach(player);
    await run(1000);
    engine.receive(state({ item: { id: 'item2', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Ali' }, position: 0, updatedAt: Date.now() + 3000 }));
    await run(1500);
    expect(player.paused).toBe(true);
    expect(player.time).toBeLessThan(0.1);
    expect(sent).toEqual([]);
  });

  // Card SH1 (2): a Short's short silent lead-in (SHORT_LEAD_MS): every viewer holds at 0:00 while it loads, reports
  // no stall, and starts from 0:00 when the lead-in ends, instead of joining a second or two in.
  it("a Short's lead-in holds at 0:00 and starts there, with no stall", async () => {
    engine.attach(player);
    const short = { id: 'short1', media: { kind: 'youtube' as const, id: 'aqz-KE-bpKQ', short: true as const }, title: null, by: 'Alex' };
    engine.receive(state({ item: short, position: 0, updatedAt: Date.now() + SHORT_LEAD_MS }));
    await run(SHORT_LEAD_MS - 100);
    expect(player.paused).toBe(true);
    expect(player.time).toBe(0);
    expect(readyReports).toEqual([]);
    await run(400);
    expect(player.paused).toBe(false);
    expect(player.time).toBeLessThan(0.5);
    expect(readyReports).toEqual([]);
    expect(sent).toEqual([]);
  });

  // Card SH1 (2): a player put in place during the lead-in tells the room it is primed for that item (once), so the
  // server can end the lead-in as soon as everyone is; outside a lead-in it says nothing.
  it('a player attached during the lead-in reports itself primed', async () => {
    const short = { id: 'short2', media: { kind: 'youtube' as const, id: 'aqz-KE-bpKQ', short: true as const }, title: null, by: 'Alex' };
    engine.receive(state({ item: short, position: 0, updatedAt: Date.now() + SHORT_LEAD_MS }));
    engine.attach(player);
    expect(sent).toEqual([{ t: 'ready', ready: true, primed: 'short2' }]);
    engine.attach(player);
    await run(SHORT_LEAD_MS + 100);
    engine.attach(player);
    expect(sent.filter((m) => m.t === 'ready' && m.primed)).toHaveLength(2);
  });

  it('the user pressing play during the countdown starts the room now', async () => {
    engine.attach(player);
    engine.receive(state({ position: 0, updatedAt: Date.now() + 3000 }));
    await run(500);
    void player.play();
    await run(300);
    expect(sent.some((m) => m.t === 'play')).toBe(true);
  });
});

describe('ready check ("herkes hazır")', () => {
  it('reports not-ready when the video stalls while the room plays, and ready once it moves again', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    player.stalled = true;
    await run(1000);
    expect(readyReports).toEqual([]); // kısa takılma: sorun yok
    await run(1500);
    expect(readyReports).toEqual([false]);
    player.stalled = false;
    await run(1000);
    expect(readyReports).toEqual([false, true]);
  });

  it('while the room waits (paused), reports ready once enough is loaded', async () => {
    let loaded = false;
    player.canPlayThrough = () => loaded;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    player.stalled = true;
    await run(2500);
    expect(readyReports).toEqual([false]);
    // Sunucu odayı durdurdu ve bekliyor.
    engine.receive(state({ paused: true, position: player.time, updatedAt: Date.now() }));
    await run(1500);
    expect(readyReports).toEqual([false]);
    loaded = true;
    await run(600);
    expect(readyReports).toEqual([false, true]);
  });

  it('card APP48: a player that will never show this video is not "loading", however often it stands still', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    player.stalled = true;
    await run(2500);
    expect(readyReports).toEqual([false]);
    engine.cannotPlay(true);
    expect(readyReports).toEqual([false, true]);
    await run(5000);
    expect(readyReports).toEqual([false, true]);
    // It is tried again: what it says counts again.
    engine.cannotPlay(false);
    await run(3000);
    expect(readyReports).toEqual([false, true, false]);
    engine.cannotPlay(true);
    engine.attach(player);
    await run(3000);
    expect(readyReports).toEqual([false, true, false, true, false]);
  });

  it('does not report while paused or after the video ended', async () => {
    engine.receive(state({ paused: true }));
    engine.attach(player);
    await run(3000);
    engine.receive(state());
    await run(1000);
    player.ended = true;
    player.stalled = true;
    await run(3000);
    expect(readyReports).toEqual([]);
  });
});

describe('autoplay', () => {
  it('reports when the browser blocks playback and retries on resume', async () => {
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(autoplayBlocked).toBe(1);
    expect(player.paused).toBe(true);

    await run(3000);
    expect(autoplayBlocked).toBe(1);

    player.autoplayAllowed = true;
    engine.resume();
    await run(500);
    expect(player.paused).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('autoplay: card AP1 (muted start)', () => {
  let mutedCalls: boolean[];
  function mutedEngine(): SyncEngine {
    engine.destroy();
    mutedCalls = [];
    engine = new SyncEngine({
      clock,
      send: (m) => (m.t === 'ready' && !m.primed ? readyReports.push(m.ready) : sent.push(m)),
      onAutoplayBlocked: () => autoplayBlocked++,
      onAutoplayCleared: () => autoplayCleared++,
      onAutoplayMuted: (on) => mutedCalls.push(on),
      wallNow: () => Date.now(),
      fastStart: true,
      mutedFallback: true,
    });
    return engine;
  }

  it('refused with sound: plays muted in step with the room, no prompt, the room hears nothing', async () => {
    mutedEngine();
    player.autoplayAllowed = false;
    engine.receive(state({ position: 30, updatedAt: Date.now() - 10_000 }));
    engine.attach(player);
    await run(4000);
    expect(player.paused).toBe(false);
    expect(player.muted).toBe(true);
    expect(engine.isAutoplayMuted()).toBe(true);
    expect(engine.isAutoplayBlocked()).toBe(false);
    expect(autoplayBlocked).toBe(0);
    expect(mutedCalls).toEqual([true]);
    expect(Math.abs(player.time - 44)).toBeLessThan(1.1);
    expect(sent).toEqual([]);
  });

  it('a player that mutes itself when sound is refused (Vimeo) gets the same pill, and a gesture unmutes it', async () => {
    mutedEngine();
    const play = player.play.bind(player);
    player.play = async () => {
      player.muted = true; // Vimeo's own fallback: it plays, muted, and says nothing was refused
      return play();
    };
    engine.receive(state({ position: 30, updatedAt: Date.now() - 10_000 }));
    engine.attach(player);
    await run(3000);
    expect(player.paused).toBe(false);
    expect(engine.isAutoplayMuted()).toBe(true);
    expect(mutedCalls).toEqual([true]);
    expect(engine.gesture()).toBe(true);
    expect(player.muted).toBe(false);
    expect(sent).toEqual([]);
  });

  it('a person who muted the player themselves gets no pill', async () => {
    mutedEngine();
    player.muted = true;
    engine.receive(state());
    engine.attach(player);
    await run(3000);
    expect(player.paused).toBe(false);
    expect(engine.isAutoplayMuted()).toBe(false);
    expect(mutedCalls).toEqual([]);
  });

  it('a gesture brings the sound back and the video keeps playing in step', async () => {
    mutedEngine();
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    player.autoplayAllowed = true; // the click gave the page the browser's permission
    expect(engine.gesture()).toBe(true);
    expect(player.muted).toBe(false);
    expect(engine.isAutoplayMuted()).toBe(false);
    expect(mutedCalls).toEqual([true, false]);
    await run(2000);
    expect(player.paused).toBe(false);
    expect(Math.abs(player.time - 3)).toBeLessThan(1.1);
    expect(engine.gesture()).toBe(false);
    expect(sent).toEqual([]);
  });

  it('a gesture with unmute off (someone else keeps it muted) only ends the muted start', async () => {
    mutedEngine();
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    engine.gesture(false);
    expect(player.muted).toBe(true);
    expect(engine.isAutoplayMuted()).toBe(false);
  });

  it('even a muted start refused: the sound setting is restored and "Start watching" shows', async () => {
    mutedEngine();
    player.autoplayAllowed = false;
    player.mutedAutoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(player.paused).toBe(true);
    expect(player.muted).toBe(false);
    expect(engine.isAutoplayBlocked()).toBe(true);
    expect(autoplayBlocked).toBe(1);
    expect(mutedCalls).toEqual([]);
    player.autoplayAllowed = true;
    engine.gesture();
    await run(500);
    expect(player.paused).toBe(false);
    expect(engine.isAutoplayBlocked()).toBe(false);
    expect(sent).toEqual([]);
  });

  it('a player the person muted is not taken for a refused sound', async () => {
    mutedEngine();
    player.muted = true;
    player.autoplayAllowed = false;
    player.mutedAutoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(autoplayBlocked).toBe(1);
    expect(mutedCalls).toEqual([]);
  });

  it('a new player ends the muted state', async () => {
    mutedEngine();
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(engine.isAutoplayMuted()).toBe(true);
    const next = new FakePlayer();
    engine.attach(next);
    expect(engine.isAutoplayMuted()).toBe(false);
    expect(mutedCalls).toEqual([true, false]);
  });

  it('🐞 Test Lab: the pretend browser rule mutes (sound) or prompts (all) until a gesture, never touching the room', async () => {
    mutedEngine();
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(engine.labRefuseAutoplay('sound')).toBe(true);
    await run(1000);
    expect(player.paused).toBe(false);
    expect(player.muted).toBe(true);
    expect(engine.isAutoplayMuted()).toBe(true);
    engine.gesture();
    expect(player.muted).toBe(false);
    engine.labRefuseAutoplay('all');
    await run(1000);
    expect(player.paused).toBe(true);
    expect(player.muted).toBe(false);
    expect(engine.isAutoplayBlocked()).toBe(true);
    engine.gesture();
    await run(1000);
    expect(player.paused).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('autoplay: card SRC3-fix1 (Vimeo)', () => {
  it('a player that is slow to start is retried, never reported as blocked', async () => {
    // Vimeo loads the video on its first play: "play" comes back late; the adapter answers 'ok' on time, not 'blocked'.
    player.startDelayMs = 6000;
    engine.receive(state());
    engine.attach(player);
    await run(9000);
    expect(autoplayBlocked).toBe(0);
    expect(player.paused).toBe(false);
    expect(sent).toEqual([]);
  });

  it('a blocked player that plays after all (late, or from its own bar) clears the prompt by itself', async () => {
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(autoplayBlocked).toBe(1);
    expect(engine.isAutoplayBlocked()).toBe(true);
    // The person presses play in the player's own bar.
    player.autoplayAllowed = true;
    player.paused = false;
    player.emit('play');
    await run(500);
    expect(engine.isAutoplayBlocked()).toBe(false);
    expect(autoplayCleared).toBe(1);
    expect(sent).toEqual([]);
  });

  it('one click on "Start watching" plays for good: later seeks and pauses do not bring the prompt back', async () => {
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(autoplayBlocked).toBe(1);
    player.autoplayAllowed = true; // the click gave the page the browser's permission
    engine.resume();
    await run(1000);
    expect(player.paused).toBe(false);
    // The room jumps ahead, pauses and plays again.
    engine.receive(state({ position: 120, updatedAt: Date.now() }));
    await run(1000);
    engine.receive(state({ position: 121, paused: true, updatedAt: Date.now() }));
    await run(1000);
    engine.receive(state({ position: 121, updatedAt: Date.now() }));
    await run(2000);
    expect(player.paused).toBe(false);
    expect(autoplayBlocked).toBe(1);
    expect(engine.isAutoplayBlocked()).toBe(false);
  });

  it('the Test Lab "block" shows the prompt and stops retries until the click', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(engine.labBlockAutoplay()).toBe(true);
    await run(3000);
    expect(autoplayBlocked).toBe(1);
    expect(player.paused).toBe(true);
    expect(sent).toEqual([]);
    engine.resume();
    await run(500);
    expect(player.paused).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('rate lock (extension)', () => {
  beforeEach(async () => {
    engine.destroy();
    engine = new SyncEngine({ clock, send: (message) => (message.t === 'ready' ? undefined : sent.push(message)), lockRate: true, wallNow: () => Date.now() });
    engine.receive(state());
    engine.attach(player);
    await run(2000);
  });

  it('undoes a speed change made by something else (another extension) without telling the room', async () => {
    player.rate = 2; // başka bir hız eklentisi
    player.emit('ratechange');
    await run(500);
    expect(player.rate).toBe(1);
    expect(sent).toEqual([]);
  });

  it('card UI2: a custom speed from the picker (1.35×) is played and shared once, and kept', async () => {
    engine.requestRate(1.35);
    await run(500);
    expect(player.rate).toBe(1.35);
    expect(sent.map((m) => m.t)).toEqual(['rate']);
    // The room echoes it back as its state: nothing more is commanded or sent.
    engine.receive(state({ rate: 1.35 }));
    await run(2000);
    expect(player.rate).toBe(1.35);
    expect(sent.map((m) => m.t)).toEqual(['rate']);
  });

  it('still shares a speed picked from our own menu', async () => {
    engine.requestRate(1.5);
    await run(500);
    expect(player.rate).toBe(1.5);
    expect(sent.map((m) => m.t)).toEqual(['rate']);
  });

  it('gives up instead of fighting forever with an extension that forces its speed', async () => {
    for (let i = 0; i < 10; i++) {
      player.rate = 2;
      player.emit('ratechange');
      await run(100);
    }
    expect(player.rate).toBe(2);
    expect(sent).toEqual([]);
  });
});

describe('review fixes', () => {
  it('does not hold the room ("not ready") while autoplay is blocked', async () => {
    player.autoplayAllowed = false;
    engine.receive(state());
    engine.attach(player);
    await run(4000);
    expect(autoplayBlocked).toBe(1);
    expect(readyReports).not.toContain(false);
  });

  it('asks for the next item again when a replayed video ends a second time', async () => {
    engine.receive(state({ position: 598 }));
    engine.attach(player);
    await run(1000);
    player.paused = true;
    player.ended = true;
    await run(1000);
    expect(ended).toEqual(['item1']);
    // Biri geri sarıp tekrar izledi, video yine bitti.
    player.ended = false;
    await run(600);
    player.ended = true;
    await run(1000);
    expect(ended).toEqual(['item1', 'item1']);
  });
});

describe('relaxed profile (TV)', () => {
  /** The player slowly falls behind (a weak device), not a seek: `seconds` over `seconds × 2` s. */
  async function fallBehind(seconds: number): Promise<void> {
    for (let i = 0; i < seconds * 20; i++) {
      player.time -= 0.05;
      await run(100);
    }
  }
  function relaxedEngine(): void {
    engine.destroy();
    engine = new SyncEngine({
      clock,
      send: (message) => (message.t === 'ready' ? readyReports.push(message.ready) : sent.push(message)),
      wallNow: () => Date.now(),
      relaxed: true,
    });
  }

  it('lets a small gap be instead of jumping, and never nudges the rate', async () => {
    relaxedEngine();
    player.fineRate = true;
    engine.receive(state());
    engine.attach(player);
    await run(2000);
    await fallBehind(1.5);
    expect(player.rate).toBe(1);
    expect(engine.syncStats().jumps).toBe(0);
    expect(engine.syncStats().drift).toBeLessThan(-1);
  });

  it('jumps at a big gap, then waits 10 s before the next jump', async () => {
    relaxedEngine();
    engine.receive(state());
    engine.attach(player);
    await run(2000);
    await fallBehind(3);
    expect(engine.syncStats().jumps).toBe(1);
    // Falls behind again right away: the next jump waits for the 10 s cooldown.
    await fallBehind(3);
    expect(engine.syncStats().jumps).toBe(1);
    await run(5000);
    expect(engine.syncStats().jumps).toBe(2);
    expect(sent).toEqual([]);
  });

  it('never makes the room wait when it stalls', async () => {
    relaxedEngine();
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    player.stalled = true;
    await run(5000);
    expect(readyReports).toEqual([]);
  });
});

describe('🐞 Test Lab hooks (card DL4)', () => {
  it('labDrift moves the video off the room without telling it, and the drift correction brings it back', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(2000);
    expect(engine.labDrift(3)).toBe(true);
    const roomTime = () => (Date.now() - 1_000_000) / 1000;
    expect(player.time - roomTime()).toBeGreaterThan(2.5);
    await run(2500);
    expect(sent).toEqual([]); // our own seek: never sent to the room as the user's
    expect(Math.abs(player.time - roomTime())).toBeLessThan(1);
    expect(engine.syncStats().jumps).toBeGreaterThanOrEqual(1);
  });

  it('labStall reports not-ready while the room plays, keeps it while the room waits, and ready once it is over', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    engine.labStall(5000);
    await run(2000);
    expect(readyReports).toEqual([false]);
    // The server pauses the room and waits: my lab stall still says "not ready".
    engine.receive(state({ paused: true, position: player.time, updatedAt: Date.now() }));
    await run(2000);
    expect(readyReports).toEqual([false]);
    await run(1500);
    expect(readyReports).toEqual([false, true]);
  });

  it('labDrift without a player does nothing', () => {
    expect(engine.labDrift(3)).toBe(false);
  });
});

describe('card VS1: a video starts fast, never a silent black screen', () => {
  it('a player that is still loading is not sent chasing the room clock; it starts where it is, then catches up', async () => {
    // Alone, the room started at 0:00 the moment the link went in; my player needed 2 s to load. Seeking it ahead
    // while it loads threw the loading away (it loaded twice).
    player.startDelayMs = 2000;
    const seeks: { at: number; to: number; playing: boolean }[] = [];
    const seek = player.seek;
    player.seek = (seconds) => {
      seeks.push({ at: Date.now(), to: seconds, playing: !player.paused });
      seek(seconds);
    };
    fastEngine();
    engine.receive(state());
    await vi.advanceTimersByTimeAsync(1000); // the player took 1 s to build
    engine.attach(player);
    await run(2000);
    expect(seeks.filter((s) => !s.playing)).toEqual([]); // no seek before the first frame
    await run(2500);
    expect(engine.hasStarted()).toBe(true);
    // Once it plays, the drift correction brings it to the room.
    expect(Math.abs(player.time - (Date.now() - 1_000_000) / 1000)).toBeLessThan(1);
    expect(sent).toEqual([]);
  });

  it('a room far ahead (joining mid-video) is still sought at once', async () => {
    fastEngine();
    engine.receive(state({ position: 30, updatedAt: Date.now() - 1000 }));
    engine.attach(player);
    await run(500);
    expect(player.time).toBeGreaterThan(30);
  });

  it('a play the player dropped (it says "loading" but never moves) is asked again, then the page rebuilds it', async () => {
    let stuck = 0;
    fastEngine(() => stuck++);
    // The player claims to play but its time never moves (YouTube dropped the play right after onReady).
    player.isPaused = () => player.playCalls === 0;
    player.stalled = true;
    engine.receive(state());
    engine.attach(player);
    await run(1000);
    expect(player.playCalls).toBe(1);
    await run(4000);
    expect(player.playCalls).toBe(2); // asked again after STUCK_RETRY_MS
    expect(stuck).toBe(0);
    await run(3500);
    expect(stuck).toBe(1); // STUCK_REBUILD_MS without a frame: rebuild (once)
    await run(5000);
    expect(stuck).toBe(1);
  });

  it('without the fast start (the extension today) nothing changes: a loading player is sought ahead as before', async () => {
    player.startDelayMs = 2000;
    let seeks = 0;
    const seek = player.seek;
    player.seek = (seconds) => {
      seeks++;
      seek(seconds);
    };
    engine.receive(state());
    await vi.advanceTimersByTimeAsync(1000);
    engine.attach(player);
    expect(seeks).toBe(1);
  });

  it('a play that works after the retry starts the video and stops the retries', async () => {
    let stuck = 0;
    fastEngine(() => stuck++);
    const play = player.play.bind(player);
    player.play = async () => {
      const result = await play();
      // The first play is dropped: time stands still until the second one.
      player.stalled = player.playCalls < 2;
      return result;
    };
    engine.receive(state());
    engine.attach(player);
    await run(6000);
    expect(player.playCalls).toBe(2);
    expect(engine.hasStarted()).toBe(true);
    await run(10_000);
    expect(player.playCalls).toBe(2);
    expect(stuck).toBe(0);
  });

  it('during a held start a player that can load ahead primes first and says "primed" only when it is loaded', async () => {
    let finishPrime: () => void = () => {};
    let primes = 0;
    player.prime = () => {
      primes++;
      return new Promise<void>((done) => (finishPrime = done));
    };
    engine.receive(state({ updatedAt: Date.now() + SHORT_LEAD_MS }));
    engine.attach(player);
    await vi.advanceTimersByTimeAsync(100);
    expect(primes).toBe(1);
    expect(sent.filter((m) => m.t === 'ready')).toEqual([]);
    finishPrime();
    await vi.advanceTimersByTimeAsync(10);
    expect(sent.filter((m) => m.t === 'ready')).toEqual([{ t: 'ready', ready: true, primed: 'item1' }]);
    expect(player.paused).toBe(true); // still held
  });

  // Card APP16: the room waited for a friend with the video standing at its start, my player is long in place.
  it('a player already in place primes when the room turns from standing still to a held start, once', async () => {
    let primes = 0;
    player.prime = () => {
      primes++;
      return Promise.resolve();
    };
    engine.receive(state({ paused: true, position: 0, updatedAt: Date.now() }));
    engine.attach(player);
    await vi.advanceTimersByTimeAsync(100);
    expect(primes).toBe(0);
    engine.receive(state({ position: 0, updatedAt: Date.now() + 8000 }));
    await vi.advanceTimersByTimeAsync(100);
    expect(sent.filter((m) => m.t === 'ready')).toEqual([{ t: 'ready', ready: true, primed: 'item1' }]);
    // Everybody is there: the same start, sooner. Nothing is loaded or said twice.
    engine.receive(state({ position: 0, updatedAt: Date.now() + 3000 }));
    await vi.advanceTimersByTimeAsync(100);
    expect(primes).toBe(1);
    expect(sent.filter((m) => m.t === 'ready')).toHaveLength(1);
    expect(player.paused).toBe(true);
    await run(3100);
    expect(player.paused).toBe(false);
  });

  it('going on in the middle of a video with 3-2-1 does not load it anew', async () => {
    let primes = 0;
    player.prime = () => {
      primes++;
      return Promise.resolve();
    };
    engine.receive(state({ position: 0, updatedAt: Date.now() }));
    engine.attach(player);
    await run(3000);
    engine.receive(state({ paused: true, position: 3, updatedAt: Date.now() }));
    await run(500);
    engine.receive(state({ position: 3, updatedAt: Date.now() + 3000 }));
    await run(1000);
    expect([primes, player.paused]).toEqual([0, true]);
    await run(2300);
    expect(player.paused).toBe(false);
  });

  it('a prime that ends after the player was replaced says nothing', async () => {
    let finishPrime: () => void = () => {};
    player.prime = () => new Promise<void>((done) => (finishPrime = done));
    engine.receive(state({ updatedAt: Date.now() + SHORT_LEAD_MS }));
    engine.attach(player);
    engine.attach(new FakePlayer());
    sent.length = 0;
    finishPrime();
    await vi.advanceTimersByTimeAsync(10);
    expect(sent).toEqual([]);
  });
});

describe('card VS2: the next Short from a spare player', () => {
  const short = (id: string, patch: Partial<PlaybackState> = {}) =>
    state({ item: { id, media: { kind: 'youtube', id: `yt-${id}` }, title: null, by: 'Alex' }, ...patch });

  it('swapping to a pre-cued spare: the old player pausing is not the person, the new one primes, starts with the room', async () => {
    fastEngine();
    engine.receive(short('s1'));
    engine.attach(player);
    await run(2000);
    expect(engine.hasStarted()).toBe(true);
    const old = player;
    // The room moves to the next Short with a lead-in; the page takes the spare (cued, paused at 0:00).
    const spare = new FakePlayer();
    let primes = 0;
    spare.prime = async () => {
      primes++;
    };
    engine.detach();
    engine.receive(short('s2', { updatedAt: Date.now() + SHORT_LEAD_MS }));
    old.pause(); // the page silences the old player, which becomes the next spare
    engine.attach(spare);
    player = spare;
    await vi.advanceTimersByTimeAsync(10);
    expect(primes).toBe(1);
    expect(sent).toEqual([{ t: 'ready', ready: true, primed: 's2' }]); // no "pause" from the old player
    expect(spare.paused).toBe(true); // held until the room's start
    // The old player's later events (cueing the Short after) never reach the room.
    old.emit('play');
    old.emit('pause');
    // Everyone primed: the room starts now.
    engine.receive(short('s2'));
    await run(1000);
    expect(spare.paused).toBe(false);
    expect(engine.hasStarted()).toBe(true);
    expect(sent).toEqual([{ t: 'ready', ready: true, primed: 's2' }]);
  });

  it('a spare that was already used and is attached again later is primed again for its new Short', async () => {
    fastEngine();
    let primes = 0;
    player.prime = async () => {
      primes++;
    };
    engine.receive(short('s1', { updatedAt: Date.now() + SHORT_LEAD_MS }));
    engine.attach(player);
    await vi.advanceTimersByTimeAsync(10);
    const other = new FakePlayer();
    engine.detach();
    engine.receive(short('s2', { updatedAt: Date.now() + SHORT_LEAD_MS }));
    engine.attach(other);
    engine.detach();
    engine.receive(short('s3', { updatedAt: Date.now() + SHORT_LEAD_MS }));
    engine.attach(player);
    await vi.advanceTimersByTimeAsync(10);
    expect(primes).toBe(2);
    expect(sent.filter((m) => m.t === 'ready' && m.primed).map((m) => (m as { primed: string }).primed)).toEqual(['s1', 's2', 's3']);
  });
});

describe('card VS2: a fresh player attached in a video\'s first seconds catches up', () => {
  it('a player that plays but slowly (a starved machine) counts as started: never rebuilt from 0:00, brought to the room', async () => {
    let stuck = 0;
    fastEngine(() => stuck++);
    player.fineRate = true;
    // 8 % of real speed: 0.04 s per 0.5 s tick, under the 0.05 s step the engine used to need to call it "started".
    const tick = player.tick.bind(player);
    player.tick = (seconds: number) => tick(seconds * 0.08);
    engine.receive(state());
    await vi.advanceTimersByTimeAsync(1800); // the player was built 1.8 s after the room started
    engine.attach(player);
    await run(5000);
    expect(engine.hasStarted()).toBe(true); // its small steps added up
    await run(11_000);
    expect(stuck).toBe(0); // it moved, so it is never rebuilt (that threw its place away: back to 0:00)
    // The drift correction keeps bringing it to the room (it falls behind between jumps, but never by much).
    const room = (Date.now() - 1_000_000) / 1000;
    expect(room - player.time).toBeLessThan(3.5);
  });

  it('a move of mine the room refused (too fast / host only): the room state again brings my player back to the room', async () => {
    fastEngine();
    const room = state();
    engine.receive(room);
    engine.attach(player);
    await run(3000);
    // My player jumps back (a seek from its own bar, or the browser reset it): the engine takes it for my seek, moves
    // its own copy of the room there and sends it. The server refuses it (rate_limited); nothing else will come.
    player.seek(0.2);
    await run(1000);
    expect(sent.some((m) => m.t === 'seek')).toBe(true);
    await run(5000);
    expect(player.time).toBeLessThan(7); // by its own copy it is "in sync": it stays ~3 s behind the room for good
    // The page answers the refusal with the room's real state (room.ts, `not_host` / `rate_limited`).
    engine.receive(room);
    await run(1500);
    expect(Math.abs(player.time - (Date.now() - 1_000_000) / 1000)).toBeLessThan(1);
  });

  it('a player that truly never moves is still rebuilt (the VS1 safety net stays)', async () => {
    let stuck = 0;
    fastEngine(() => stuck++);
    player.isPaused = () => player.playCalls === 0;
    player.stalled = true;
    engine.receive(state());
    await vi.advanceTimersByTimeAsync(1800);
    engine.attach(player);
    await run(9000);
    expect(stuck).toBe(1);
  });
});

describe('card VS2 follow-up: my seek right after my play is not undone by the room\'s echo of that play', () => {
  it('play, then a jump to 2:00 before the room answered the play: the echo does not pull me back; the jump is sent', async () => {
    engine.receive(state({ paused: true, position: 10 }));
    engine.attach(player);
    player.time = 10;
    await run(1000);
    // I press play in the player's own bar: the engine reports it.
    player.paused = false;
    player.emit('play');
    await run(100);
    const play = sent.find((m) => m.t === 'play') as { position: number; at: number } | undefined;
    expect(play).toBeDefined();
    // At once I jump to 2:00 (a player without seek events: the engine only sees the time jump on its next tick).
    player.time = 120;
    await vi.advanceTimersByTimeAsync(150);
    // The room's answer to my play arrives before that tick.
    engine.receive(state({ paused: false, position: play!.position, updatedAt: play!.at }));
    await run(1500);
    expect(player.time).toBeGreaterThan(119); // not pulled back to 0:10
    expect(sent.some((m) => m.t === 'seek' && Math.abs((m as { position: number }).position - 120) < 1)).toBe(true);
  });

  it('the same after a pause: pause, jump at once, the echo of the pause keeps me paused at my jump (sent to the room)', async () => {
    engine.receive(state({ position: 10, updatedAt: Date.now() }));
    engine.attach(player);
    await run(1500);
    player.paused = true;
    player.emit('pause');
    await run(100);
    const pause = sent.find((m) => m.t === 'pause') as { position: number; at: number } | undefined;
    expect(pause).toBeDefined();
    player.time = 120;
    await vi.advanceTimersByTimeAsync(150);
    engine.receive(state({ paused: true, position: pause!.position, updatedAt: pause!.at }));
    await run(1500);
    expect(player.time).toBe(120);
    expect(player.paused).toBe(true);
    expect(sent.some((m) => m.t === 'seek' && (m as { position: number }).position === 120)).toBe(true);
  });

  it('a room state while my player did not jump is applied as always (someone else\'s seek moves me)', async () => {
    engine.receive(state());
    engine.attach(player);
    await run(2000);
    engine.receive(state({ position: 60, updatedAt: Date.now() }));
    await run(600);
    expect(player.time).toBeGreaterThan(59);
    expect(sent.filter((m) => m.t === 'seek')).toEqual([]);
  });
});

/**
 * Card SRC4: the real Twitch state machine (`twitch-player.ts`) against a fake Twitch that behaves like the embed:
 * it seeks only while playing and lands on 4-second segments (+3 s), reports its position in `UPDATE_STATE` every
 * 250 ms, and says `play` / `pause` for every change, its own bar's included.
 */
describe('Twitch (card SRC4)', () => {
  class FakeTwitch {
    commands: string[] = [];
    time = 0;
    playing = false;
    /** Something lies over the frame: Twitch pauses and refuses every play until it is gone. */
    covered = false;
    /** The person is in Twitch's own frame (it has the focus). */
    inFrame = true;
    control!: TwitchControl;
    private since = 0;
    constructor(readonly mode: 'vod' | 'live') {}
    async attach(): Promise<PlayerAdapter> {
      this.control = createTwitchControl(
        { post: (c, p) => setTimeout(() => this.command(c, p), 30), now: () => Date.now(), onError: () => {}, onDestroy: () => {}, inFrame: () => this.inFrame },
        this.mode,
      );
      setTimeout(() => this.say('ready'), 100);
      return this.control.ready;
    }
    say(eventName: string) {
      this.control.receive({ namespace: 'twitch-embed', eventName });
    }
    command(c: number, p: unknown) {
      const name = ({ [TWITCH_CMD.pause]: 'pause', [TWITCH_CMD.play]: 'play', [TWITCH_CMD.seek]: 'seek' } as Record<number, string>)[c] ?? String(c);
      this.commands.push(name);
      if (name === 'play' && !this.playing && !this.covered) this.userPlay();
      if (name === 'pause' && this.playing) this.userPause();
      // Twitch seeks only while playing, and lands on a segment boundary.
      if (name === 'seek' && this.playing && this.mode === 'vod') {
        this.time = Math.floor(Number(p) / 4) * 4 + 3;
        this.say('seek');
        this.state();
      }
    }
    state() {
      this.control.receive({ namespace: 'twitch-embed-player-proxy', eventName: 'UPDATE_STATE', params: { currentTime: this.time, duration: 3600, muted: false, volume: 1 } });
    }
    userPlay() {
      this.playing = true;
      this.say('play');
      this.say('playing');
    }
    userPause() {
      this.playing = false;
      this.say('pause');
    }
    /** One of our notices slides over the frame (the person is in our page): Twitch pauses by itself. */
    cover() {
      this.covered = true;
      this.inFrame = false;
      if (this.playing) this.userPause();
    }
    plays() {
      return this.commands.filter((c) => c === 'play').length;
    }
    userSeek(seconds: number) {
      this.time = seconds;
      this.say('seek');
      this.state();
    }
    seeks() {
      return this.commands.filter((c) => c === 'seek').length;
    }
    /** Real time and Twitch's own time together (live: Twitch's position never reaches us). */
    async run(ms: number) {
      for (let i = 0; i < ms; i += 50) {
        if (this.playing) this.time += 0.05;
        this.since += 50;
        if (this.since >= 250) {
          this.since = 0;
          this.state();
        }
        await vi.advanceTimersByTimeAsync(50);
      }
    }
  }

  const twitchState = (patch: Partial<PlaybackState> = {}, live = false) =>
    state({ item: { id: 'tw1', media: live ? { kind: 'live', site: 'twitch', channel: 'sample' } : { kind: 'twitch', video: '1234567890' }, title: null, by: 'Alex' }, ...patch });

  it('a past broadcast joins the room at its position and settles despite snapped seeks', async () => {
    const twitch = new FakeTwitch('vod');
    engine.receive(twitchState({ position: 42 }));
    const adapter = await Promise.all([twitch.attach(), twitch.run(200)]).then(([a]) => a);
    engine.attach(adapter);
    await twitch.run(3000);
    expect(twitch.playing).toBe(true);
    const roomTime = 42 + (Date.now() - 1_000_000) / 1000;
    expect(Math.abs(twitch.time - roomTime)).toBeLessThan(4.5);
    const seeks = twitch.seeks();
    await twitch.run(8000);
    expect(twitch.seeks() - seeks).toBe(0);
    expect(sent).toEqual([]);
  });

  it('a seek asked while paused is held until the play, then lands once', async () => {
    const twitch = new FakeTwitch('vod');
    engine.receive(twitchState({ paused: true, position: 0 }));
    const adapter = await Promise.all([twitch.attach(), twitch.run(200)]).then(([a]) => a);
    engine.attach(adapter);
    await twitch.run(1000);
    engine.receive(twitchState({ paused: true, position: 600, updatedAt: Date.now() }));
    await twitch.run(1000);
    expect(twitch.seeks()).toBe(0);
    engine.receive(twitchState({ paused: false, position: 600, updatedAt: Date.now() }));
    await twitch.run(3000);
    expect(twitch.playing).toBe(true);
    expect(twitch.seeks()).toBe(1);
    expect(Math.abs(twitch.time - 603)).toBeLessThan(4.5);
    await twitch.run(6000);
    expect(twitch.seeks()).toBe(1);
    expect(sent).toEqual([]);
  });

  it("Twitch's own bar: a pause and a jump reach the room", async () => {
    const twitch = new FakeTwitch('vod');
    engine.receive(twitchState());
    const adapter = await Promise.all([twitch.attach(), twitch.run(200)]).then(([a]) => a);
    engine.attach(adapter);
    await twitch.run(2000);
    twitch.userPause();
    await twitch.run(500);
    expect(sent.map((m) => m.t)).toEqual(['pause']);
    twitch.userPlay();
    await twitch.run(500);
    twitch.userSeek(900);
    await twitch.run(1000);
    expect(sent.map((m) => m.t)).toEqual(['pause', 'play', 'seek']);
    expect((sent[2] as { position: number }).position).toBeGreaterThanOrEqual(899);
  });

  it('Twitch pausing by itself (its frame covered) does not pause the room, and plays again once uncovered', async () => {
    const twitch = new FakeTwitch('vod');
    engine.receive(twitchState({ position: 100 }));
    const adapter = await Promise.all([twitch.attach(), twitch.run(200)]).then(([a]) => a);
    engine.attach(adapter);
    await twitch.run(3000);
    expect(twitch.playing).toBe(true);
    twitch.cover();
    await twitch.run(4000);
    expect(twitch.playing).toBe(false);
    expect(sent).toEqual([]);
    expect(adapter.isPaused()).toBe(false);
    const asked = twitch.plays();
    twitch.covered = false;
    await twitch.run(1500);
    expect(twitch.playing).toBe(true);
    expect(twitch.plays()).toBeGreaterThan(asked);
    // It catches up with the room (it stood still ~4 s) and stays there.
    await twitch.run(4000);
    const roomTime = 100 + (Date.now() - 1_000_000) / 1000;
    expect(Math.abs(twitch.time - roomTime)).toBeLessThan(4.5);
    expect(sent).toEqual([]);
  });

  it('a room pause stops asking a covered Twitch to play', async () => {
    const twitch = new FakeTwitch('vod');
    engine.receive(twitchState({ position: 100 }));
    const adapter = await Promise.all([twitch.attach(), twitch.run(200)]).then(([a]) => a);
    engine.attach(adapter);
    await twitch.run(3000);
    twitch.cover();
    await twitch.run(2000);
    engine.receive(twitchState({ paused: true, position: 105, updatedAt: Date.now() }));
    await twitch.run(500);
    const asked = twitch.plays();
    twitch.covered = false;
    await twitch.run(4000);
    expect(twitch.plays()).toBe(asked);
    expect(twitch.playing).toBe(false);
    expect(sent).toEqual([]);
  });

  it('a live channel: play / pause go both ways, and nothing is ever seeked', async () => {
    const twitch = new FakeTwitch('live');
    engine.receive(twitchState({ position: 0 }, true));
    const adapter = await Promise.all([twitch.attach(), twitch.run(200)]).then(([a]) => a);
    engine.attach(adapter);
    await twitch.run(2000);
    expect(twitch.playing).toBe(true);
    // Someone else jumps (a room message far ahead): the live player is not asked to seek.
    engine.receive(twitchState({ position: 500, updatedAt: Date.now() }, true));
    await twitch.run(2000);
    expect(twitch.seeks()).toBe(0);
    expect(adapter.getDuration()).toBe(0);
    // Pause in Twitch's own bar → the room pauses; the room plays again → Twitch plays (back at live).
    twitch.userPause();
    await twitch.run(500);
    expect(sent.map((m) => m.t)).toEqual(['pause']);
    engine.receive(twitchState({ paused: false, position: 520, updatedAt: Date.now() }, true));
    await twitch.run(2000);
    expect(twitch.playing).toBe(true);
    expect(twitch.seeks()).toBe(0);
    await twitch.run(6000);
    expect(sent.map((m) => m.t)).toEqual(['pause']);
  });
});

describe('tab-model review S1: a pause right after my play is not lost to the echo of my earlier seek', () => {
  it('seek, play, the seek\'s echo (still paused) arrives, then I pause: the pause is sent', async () => {
    engine.receive(state({ paused: true, position: 50, updatedAt: Date.now() }));
    engine.attach(player);
    player.time = 50;
    await run(3000);
    // On the film page: currentTime = 120, then play (the engine sees the jump on its tick, then the play).
    player.time = 120;
    await run(700);
    const seek = sent.find((m) => m.t === 'seek') as { position: number; at: number } | undefined;
    expect(seek).toBeDefined();
    player.paused = false;
    player.emit('play');
    await run(100);
    expect(sent.some((m) => m.t === 'play')).toBe(true);
    // The room's echo of the seek (it was still paused then) comes through the slower extension path now.
    engine.receive(state({ paused: true, position: seek!.position, updatedAt: seek!.at }));
    await run(100);
    // I pause at once.
    const before = sent.length;
    player.paused = true;
    player.emit('pause');
    await run(300);
    expect(sent.slice(before).some((m) => m.t === 'pause')).toBe(true);
  });
});

/**
 * YouTube as measured on 24 Dec 2026 (the real embed, muted headless Chromium and Chrome): a speed is rounded down to
 * the next 0.05, the event comes 2-3 ms later (none when nothing changes), and leaving 1 loses 25 ms.
 */
class YouTubeLike extends FakePlayer {
  override seekNoise = true;
  /** What it rounds to: 0.05 as measured, 0.25 as YouTube's own list of speeds says. */
  step = 0.05;
  answerMs = 3;
  lossSeconds = 0.025;
  live = false;
  asked: number[] = [];
  /** How far off the time it tells is, at most. */
  noise = 0;
  mayNudge = () => !this.live && !this.paused;
  override getTime = () => this.time + (Math.random() * 2 - 1) * this.noise;
  override setRate = (rate: number) => {
    this.asked.push(rate);
    const next = Math.round(Math.floor(rate / this.step + 1e-6) * this.step * 100) / 100;
    setTimeout(() => this.become(next), this.answerMs);
  };
  /** Its speed changes: our command arrives, or somebody uses YouTube's own menu. */
  become(rate: number): void {
    if (rate === this.rate) return;
    if (this.rate === 1) this.time -= this.lossSeconds;
    this.rate = rate;
    this.emit('ratechange');
  }
}

describe("card SYNC3: a pause pressed right after someone else's jump (YouTube)", () => {
  /** What the browser says: somebody pressed on the page, its player included, in the last seconds. */
  let pressed: boolean;
  const jump = (over: Partial<PlaybackState> = {}) => engine.receive(state({ position: 300, updatedAt: Date.now(), ...over }));
  const kinds = () => sent.map((m) => m.t);

  beforeEach(async () => {
    pressed = false;
    player.seekNoise = true;
    player.pressed = () => pressed;
    engine.receive(state());
    engine.attach(player);
    await run(2000);
    sent = [];
  });

  it.each([100, 400, 800])('counts when it comes %i ms after the jump', async (ms) => {
    jump();
    await run(ms);
    pressed = true;
    player.pause();
    await run(500);
    expect(kinds()).toEqual(['pause']);
    await run(3000);
    expect(player.paused).toBe(true);
    expect(kinds()).toEqual(['pause']);
  });

  it("the player's own pause after a jump stops nobody (an advert, a slow line): it plays on", async () => {
    jump();
    await run(100);
    player.pause();
    await run(3000);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(false);
  });

  it('a press from before the jump proves nothing: as before, the pause is taken for noise', async () => {
    pressed = true;
    jump();
    await run(100);
    player.pause();
    await run(3000);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(false);
  });

  it('dragging the bar right after the jump (pause, play) is no pause', async () => {
    jump();
    await run(200);
    pressed = true;
    player.pause();
    await run(100);
    void player.play();
    await run(1500);
    expect(kinds()).not.toContain('pause');
  });

  it('a play pressed right after a jump in a paused room counts too', async () => {
    engine.receive(state({ paused: true, position: 20, updatedAt: Date.now() }));
    await run(2000);
    sent = [];
    jump({ paused: true });
    await run(300);
    pressed = true;
    void player.play();
    await run(500);
    expect(kinds()).toEqual(['play']);
    expect(player.paused).toBe(false);
  });

  it("the room's own pause after the jump is not sent back", async () => {
    jump();
    await run(100);
    pressed = true;
    jump({ paused: true, position: 300.1 });
    await run(1500);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(true);
  });
});

describe('card SYNC4: play and pause from our own controls (YouTube)', () => {
  /** As YouTube does it: told to play it says "not paused" at once, but moves (and says "play") only once it has loaded. */
  let loadMs: number;
  const kinds = () => sent.map((m) => m.t);
  const paused = (over: Partial<PlaybackState> = {}) => state({ paused: true, position: 100, ...over });

  beforeEach(async () => {
    loadMs = 700;
    let load: ReturnType<typeof setTimeout> | undefined;
    player.seekNoise = true;
    player.time = 100;
    player.play = async () => {
      if (!player.autoplayAllowed) return 'blocked' as const;
      if (!player.paused) return 'ok' as const;
      player.paused = false;
      player.stalled = true;
      load = setTimeout(() => {
        player.stalled = false;
        player.emit('play');
      }, loadMs);
      return 'ok' as const;
    };
    const pause = player.pause;
    player.pause = () => {
      clearTimeout(load);
      player.stalled = false;
      pause();
    };
    engine.receive(paused());
    engine.attach(player);
    await run(2000);
    sent = [];
  });

  it.each([50, 300, 700, 3000, 9000])('a press counts when the video loads for %i ms, wherever the tick stands', async (ms) => {
    loadMs = ms;
    for (const phase of [0, 150, 300, 450]) {
      await run(phase);
      expect(engine.requestPlay(true)).toBe(true);
      await run(ms + 1000);
      expect(kinds()).toEqual(['play']);
      expect(player.paused).toBe(false);
      expect(player.time).toBeGreaterThan(100.5);
      engine.receive(paused({ updatedAt: Date.now() }));
      await run(2000);
      expect(player.paused).toBe(true);
      sent = [];
    }
  });

  it('the room starts from where my video stood, not from where it would be by now', async () => {
    engine.requestPlay(true);
    await run(1000);
    expect((sent[0] as { position: number }).position).toBeCloseTo(100, 1);
  });

  it('pressed again while it loads: it stays paused and nobody hears a thing', async () => {
    engine.requestPlay(true);
    await run(300);
    engine.requestPlay(false);
    await run(4000);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(true);
  });

  it('somebody else starts the room meanwhile: no second start, and their pause after it holds', async () => {
    loadMs = 3000;
    engine.requestPlay(true);
    await run(500);
    engine.receive(state({ position: 100, updatedAt: Date.now() }));
    await run(500);
    engine.receive(paused({ updatedAt: Date.now() }));
    await run(5000);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(true);
  });

  it('somebody jumps in the paused room meanwhile: the press still counts', async () => {
    engine.requestPlay(true);
    await run(200);
    engine.receive(paused({ position: 300, updatedAt: Date.now() }));
    await run(2000);
    expect(kinds()).toEqual(['play']);
    expect((sent[0] as { position: number }).position).toBeCloseTo(300, 0);
  });

  it('another video comes meanwhile: the press was for the one before', async () => {
    loadMs = 3000;
    engine.requestPlay(true);
    await run(500);
    engine.receive(paused({ item: { ...state().item!, id: 'item2' }, position: 0, updatedAt: Date.now() }));
    await run(5000);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(true);
  });

  it('a refused start is forgotten: a video that starts on its own later is paused again', async () => {
    player.autoplayAllowed = false;
    engine.requestPlay(true);
    await run(500);
    player.autoplayAllowed = true;
    void player.play();
    await run(400);
    await run(600);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(true);
  });

  it('a video that never loads is given up after a while', async () => {
    loadMs = 60_000;
    engine.requestPlay(true);
    await run(PLAY_PRESS_MS - 1000);
    expect(player.paused).toBe(false);
    await run(2000);
    expect(player.paused).toBe(true);
    expect(sent).toEqual([]);
  });

  it('nobody pressed: a video that starts loading on its own in a paused room is still paused', async () => {
    void player.play();
    await run(3000);
    expect(sent).toEqual([]);
    expect(player.paused).toBe(true);
  });

  it.each([100, 400, 800])('play %i ms after my own jump counts', async (ms) => {
    loadMs = 50;
    engine.requestSeek(5);
    await run(ms);
    engine.requestPlay(true);
    await run(3000);
    expect(kinds()).toEqual(['seek', 'play']);
    expect(player.paused).toBe(false);
  });

  it.each([100, 400, 800])('pause %i ms after my own jump counts', async (ms) => {
    engine.receive(state({ position: 100, updatedAt: Date.now() }));
    await run(3000);
    sent = [];
    engine.requestSeek(5);
    await run(ms);
    engine.requestPlay(false);
    await run(3000);
    expect(kinds()).toEqual(['seek', 'pause']);
    expect(player.paused).toBe(true);
  });

  it('does nothing without a player', () => {
    engine.detach();
    expect(engine.requestPlay(true)).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('card SYNC2: a player that may take a step of 5 % (YouTube)', () => {
  let tube: YouTubeLike;
  /** Seconds ahead of the room (+) or behind it (-). */
  const gap = () => tube.time - expectedPosition(engine.getState()!, Date.now());
  async function until(happened: () => boolean): Promise<void> {
    for (let i = 0; i < 200 && !happened(); i++) await run(50);
    expect(happened()).toBe(true);
  }
  const rates = () => sent.filter((m) => m.t === 'rate');

  /** In step for three seconds, then off by `seconds`, the way a player lands after a jump. */
  async function off(seconds: number, options: Partial<YouTubeLike> = {}): Promise<void> {
    player = tube = Object.assign(new YouTubeLike(), options);
    engine.receive(state());
    engine.attach(tube);
    await run(3000);
    tube.time += seconds - gap();
  }

  it('closes a small gap behind the room without a jump, and nobody in the room hears of it', async () => {
    await off(-0.45);
    await run(6000);
    expect(Math.abs(gap())).toBeLessThan(0.3);
    await run(6000);
    expect(Math.abs(gap())).toBeLessThan(0.03);
    expect(tube.asked).toEqual([1.05, 1]);
    expect(tube.rate).toBe(1);
    expect(sent).toEqual([]);
    expect(engine.syncStats().jumps).toBe(0);
  });

  it('slows down when it is ahead', async () => {
    await off(0.3);
    await run(10_000);
    expect(Math.abs(gap())).toBeLessThan(0.03);
    expect(tube.asked).toEqual([0.95, 1]);
    expect(sent).toEqual([]);
  });

  it('a player that stays at 1 is asked once and then left alone, as before', async () => {
    await off(-0.45, { step: 0.25 });
    await run(120_000);
    expect(tube.asked).toEqual([1.05, 1]);
    expect(gap()).toBeCloseTo(-0.45, 1);
    expect(sent).toEqual([]);
    // The next video in the same player: it has already said no.
    engine.receive(state({ item: { ...state().item!, id: 'item2' }, position: tube.time + 0.4 }));
    engine.attach(tube);
    await run(20_000);
    expect(tube.asked).toEqual([1.05, 1]);
  });

  it('a player that rounds 0.95 to 0.75 is back at 1 at once', async () => {
    await off(0.3, { step: 0.25 });
    await until(() => tube.asked.length > 0);
    await run(50);
    expect(tube.rate).toBe(1);
    await run(60_000);
    expect(tube.asked).toEqual([0.95, 1]);
    expect(sent).toEqual([]);
  });

  it('a step taken late still closes the gap', async () => {
    await off(-0.3, { answerMs: 1200 });
    await run(15_000);
    expect(Math.abs(gap())).toBeLessThan(0.08);
    expect(tube.rate).toBe(1);
    expect(sent).toEqual([]);
  });

  it('a step taken after we gave up on it never becomes the speed of the room', async () => {
    await off(-0.3, { answerMs: 3500 });
    await run(60_000);
    expect(tube.rate).toBe(1);
    expect(tube.asked.filter((rate) => rate !== 1)).toEqual([1.05]);
    expect(sent).toEqual([]);
  });

  it.each([400, 1200])('a step answered after %i ms never becomes the speed of the room when the player is handed over anew meanwhile', async (answerMs) => {
    await off(-0.45);
    tube.answerMs = answerMs;
    for (let i = 0; i < 100 && tube.asked.length === 0; i++) await run(50);
    expect(tube.asked).toEqual([1.05]);
    engine.detach();
    engine.attach(tube);
    await run(6000);
    expect(rates()).toEqual([]);
    expect(engine.getState()!.rate).toBe(1);
    expect(tube.rate).toBe(1);
  });

  it('a speed somebody picks during a step goes to the room once, and there are no steps at that speed', async () => {
    await off(-0.45);
    await until(() => tube.rate === 1.05);
    await run(100); // still within the second after our own command
    tube.become(1.5);
    await run(20_000);
    expect(rates()).toHaveLength(1);
    expect(rates()[0]).toMatchObject({ rate: 1.5 });
    expect(tube.rate).toBe(1.5);
    expect(tube.asked).toEqual([1.05]);
  });

  it('"Normal" picked in the menu during a step is no news for the room', async () => {
    await off(-0.45);
    await until(() => tube.rate === 1.05);
    await run(300);
    tube.become(1);
    await run(30_000);
    expect(sent).toEqual([]);
    expect(tube.rate).toBe(1);
  });

  it('a pause and a jump during a step are heard as ever, and end it', async () => {
    await off(-0.45);
    await run(2500);
    expect(tube.rate).toBe(1.05);
    tube.pause();
    await run(600);
    expect(tube.rate).toBe(1);
    expect(sent.map((m) => m.t)).toEqual(['pause']);

    sent = [];
    await off(-0.45);
    await run(2500);
    expect(tube.rate).toBe(1.05);
    tube.seek(120);
    await run(600);
    expect(tube.rate).toBe(1);
    expect(sent.map((m) => m.t)).toEqual(['seek']);
  });

  it('a room that pauses, jumps or changes its speed during a step ends it', async () => {
    for (const news of [{ paused: true, position: 3 }, { position: 200 }, { rate: 1.5, position: 5 }]) {
      await off(-0.45);
      await run(2500);
      expect(tube.rate).toBe(1.05);
      engine.receive(state(news));
      await run(50);
      expect(tube.rate).toBe(news.rate ?? 1);
    }
    expect(sent).toEqual([]);
  });

  it('stands still around the goal: ten minutes of small errors in both clocks', async () => {
    let shake = 0;
    clock = new ServerClock(() => Date.now() + shake);
    clock.addSample(Date.now(), Date.now());
    engine.destroy();
    engine = new SyncEngine({ clock, send: (m) => (m.t === 'ready' ? undefined : sent.push(m)), wallNow: () => Date.now() });
    await off(-0.4, { noise: 0.008 });
    await run(15_000);
    tube.asked = [];
    for (let i = 0; i < 60; i++) {
      shake = i % 2 ? 15 : -15;
      await run(10_000);
    }
    expect(tube.asked.length).toBeLessThanOrEqual(2);
    expect(Math.abs(gap())).toBeLessThan(0.08);
    expect(sent).toEqual([]);
  });

  it('follows a player whose clock runs a little slow, a few short steps an hour', async () => {
    await off(0);
    const tick = tube.tick.bind(tube);
    tube.tick = (seconds) => tick(seconds * 0.9999); // 0.36 s an hour
    for (let i = 0; i < 60; i++) {
      await run(60_000);
      expect(Math.abs(gap())).toBeLessThan(0.1);
    }
    expect(tube.asked.length).toBeGreaterThan(0);
    expect(tube.asked.length).toBeLessThanOrEqual(16);
  });

  it('buffering or an advert ends a step at once, and none begins before the video runs evenly again', async () => {
    await off(-0.2);
    await run(2200);
    expect(tube.rate).toBe(1.05);
    tube.stalled = true;
    await run(600);
    expect(tube.rate).toBe(1);
    expect(tube.asked).toEqual([1.05, 1]);
    tube.stalled = false;
    await run(4000);
    expect(tube.asked).toEqual([1.05, 1]);
    // It does come back for the rest, without a jump.
    await run(25_000);
    expect(tube.asked).toEqual([1.05, 1, 1.05, 1]);
    expect(engine.syncStats().jumps).toBe(0);
    expect(Math.abs(gap())).toBeLessThan(0.03);
    expect(tube.rate).toBe(1);
    expect(sent).toEqual([]);
  });

  it('a speed of 1.05 picked by hand after a step is over goes to the room', async () => {
    await off(-0.3);
    await run(15_000);
    expect(tube.asked).toEqual([1.05, 1]);
    tube.become(1.05);
    await run(1000);
    expect(rates()).toHaveLength(1);
    expect(rates()[0]).toMatchObject({ rate: 1.05 });
  });

  it('never steps on a live stream, on a TV, or in a room at another speed', async () => {
    await off(-0.45, { live: true });
    await run(20_000);
    expect(tube.asked).toEqual([]);

    engine.receive(state({ rate: 1.25 }));
    player = tube = new YouTubeLike();
    engine.attach(tube);
    await run(3000);
    tube.asked = [];
    tube.time -= 0.45;
    await run(20_000);
    expect(tube.asked).toEqual([]);

    engine.destroy();
    engine = new SyncEngine({ clock, send: (m) => sent.push(m), wallNow: () => Date.now(), relaxed: true });
    await off(-0.45);
    await run(20_000);
    expect(tube.asked).toEqual([]);
  });

  it('never steps in a tab whose timers hardly run', async () => {
    await off(-0.45);
    for (let i = 0; i < 10; i++) {
      // A minute passes without a tick (Chrome does this to a silent hidden tab), then one tick comes.
      vi.setSystemTime(Date.now() + 59_500);
      tube.time += 59.5;
      await run(500);
    }
    expect(tube.asked).toEqual([]);
  });

  it('a player that takes the step but does not get nearer is left alone for good', async () => {
    await off(-0.45);
    const tick = tube.tick.bind(tube);
    tube.tick = (seconds) => tick(seconds / tube.rate);
    await run(180_000);
    expect(tube.asked).toEqual([1.05, 1]);
    expect(sent).toEqual([]);
  });

  it('leaves the player at the speed of the room when it lets go of it', async () => {
    await off(-0.45);
    await run(2500);
    expect(tube.rate).toBe(1.05);
    engine.detach();
    await run(100);
    expect(tube.rate).toBe(1);
  });
});
