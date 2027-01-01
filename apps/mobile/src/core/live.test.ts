import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientMessage, LiveKind, Member, ServerMessage, Signal } from '@swm/shared/protocol';
import type { RoomBlocks } from '@swm/shared/blocks';
import { createRoomLive, type LiveEngine, type LivePhone, type LiveWires, type RoomLive } from './live.ts';
import { createRoomStore, type RoomStore } from './room-store.ts';

const alex: Member = { id: 'a', name: 'Alex' };
const sam: Member = { id: 's', name: 'Sam' };
const mia: Member = { id: 'm', name: 'Mia' };
const shows = (m: Member): Member => ({ ...m, live: 'screen' });
const watches = (m: Member): Member => ({ ...m, watching: true });
const offer: Signal = { sdp: { type: 'offer', sdp: 'v=0' } };

/** The shared engine as the app sees it: it tells the room what it does, like the real one. */
class FakeEngine implements LiveEngine {
  broadcasting: LiveKind | null = null;
  isWatching = false;
  did: string[] = [];
  known: Member[] = [];
  got: string[] = [];
  refuses: Error | null = null;
  /** The phone's question whether the screen may be seen stays open until this is called. */
  answer: (() => void) | null = null;
  asks = false;
  readonly wires: LiveWires;
  constructor(wires: LiveWires) { this.wires = wires; }
  async start(kind: LiveKind) {
    this.did.push('start');
    if (this.asks) await new Promise<void>((done) => { this.answer = done; });
    if (this.refuses) throw this.refuses;
    this.broadcasting = kind;
    this.wires.announce(true, kind);
  }
  stop() { if (!this.broadcasting) return; this.broadcasting = null; this.did.push('stop'); this.wires.announce(false); }
  watch() { if (this.isWatching) return; this.isWatching = true; this.did.push('watch'); this.wires.watch(true); }
  stopWatching() { if (!this.isWatching) return; this.isWatching = false; this.did.push('unwatch'); this.wires.onStream(null); this.wires.watch(false); }
  resume() { this.did.push('resume'); }
  sync(members: Member[]) { this.known = members; }
  async receive(from: string) { this.got.push(from); }
}

const stream = (name: string) => ({ name }) as unknown as MediaStream;

let store: RoomStore;
let live: RoomLive;
let engine: FakeEngine;
let sent: ClientMessage[];
let phone: LivePhone & { did: string[]; volumes: number[]; silent: boolean; broken: boolean; asks: boolean };
let blocked: Set<string>;
let tellBlocks: () => void;

const welcome = (members: Member[], extra: object = {}): ServerMessage => ({
  t: 'welcome', you: 'a', state: { item: null, paused: true, position: 0, rate: 1, updatedAt: 0 }, queue: [], members, hostId: 's', chat: [], voice: true, voiceMode: 'p2p', ...extra,
});
function says(m: ServerMessage) { store.receive(m); live.message(m); }
const members = (...list: Member[]): ServerMessage => ({ t: 'members', members: list, hostId: 's' });
const later = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const now = () => live.get();

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  engine = undefined as unknown as FakeEngine;
  blocked = new Set();
  const heard = new Set<() => void>();
  tellBlocks = () => { for (const one of heard) one(); };
  const blocks = { has: (who: Member) => blocked.has(who.id), meet: () => {}, subscribe: (one: () => void) => { heard.add(one); return () => void heard.delete(one); } } as unknown as RoomBlocks;
  store = createRoomStore(() => Date.now(), blocks);
  phone = {
    did: [], volumes: [], silent: false, broken: false, asks: false, canShare: true,
    async engine(wires) { if (this.broken) throw new Error('no library'); engine = new FakeEngine(wires); engine.asks = this.asks; return engine; },
    address: (one) => `at:${(one as unknown as { name: string }).name}`,
    sound() { return !this.silent; },
    volume(_, how) { this.volumes.push(how); },
    hear(on) { this.did.push(`hear:${on}`); },
    seen(name) { this.did.push(`seen:${name}`); },
    show(on) { this.did.push(`show:${on}`); },
  };
  live = createRoomLive({ store, send: (m) => { sent.push(m); return true; }, phone });
});
afterEach(() => { live.close(); vi.useRealTimers(); });

/** Alex watches Sam's screen and sees it. */
async function watching() {
  says(welcome([alex, shows(sam), mia]));
  await live.watch();
  says(members(watches(alex), shows(sam), mia));
  engine.wires.onStream(stream('sam'));
}

describe('a friend shows their screen', () => {
  it('is offered, with who it is; nothing is loaded and nobody is asked for it before I want to see it', () => {
    says(welcome([alex, sam]));
    expect(now()).toMatchObject({ who: null, on: 'no' });
    says(members(alex, shows(sam), watches(mia)));
    expect(now()).toMatchObject({ who: 's', on: 'no', viewers: 1 });
    expect([engine, sent, phone.did]).toEqual([undefined, [], []]);
  });

  it('is never offered from me, from somebody I blocked, or where the room has none of it', () => {
    says(welcome([shows(alex), sam]));
    expect(now().who).toBeNull();
    says(members(alex, shows(sam)));
    blocked.add('s');
    tellBlocks();
    expect(now().who).toBeNull();
    blocked.clear();
    tellBlocks();
    says(welcome([alex, shows(sam)], { voice: false }));
    expect(now().who).toBeNull();
  });

  it('comes when I ask for it: the engine knows who is there first, the room hears it, the sound comes out loud', async () => {
    says(welcome([alex, shows(sam)]));
    const asked = live.watch();
    expect(now()).toMatchObject({ on: 'coming', from: { id: 's', name: 'Sam' } });
    await asked;
    expect(engine.known.map((m) => m.id)).toEqual(['a', 's']);
    expect(sent).toEqual([{ t: 'live-watch', on: true }]);
    expect(phone.did).toEqual(['hear:true']);
    engine.wires.onStream(stream('sam'));
    expect(now()).toMatchObject({ on: 'yes', picture: 'at:sam', sound: 'on' });
    live.message({ t: 'live-signal', from: 's', data: offer });
    expect(engine.got).toEqual(['s']);
  });

  it('can be silent for me alone; a screen without sound says so', async () => {
    await watching();
    live.mute(true);
    expect([now().sound, phone.volumes.at(-1)]).toEqual(['off', 0]);
    live.mute(false);
    expect([now().sound, phone.volumes.at(-1)]).toEqual(['on', 1]);
    live.stop();
    phone.silent = true;
    await live.watch();
    engine.wires.onStream(stream('sam'));
    expect(now().sound).toBe('none');
  });

  it('goes when I have seen enough, without a word', async () => {
    await watching();
    live.stop();
    expect(now()).toMatchObject({ on: 'no', picture: null, from: null, problem: null, who: 's' });
    expect(sent.at(-1)).toEqual({ t: 'live-watch', on: false });
    expect(phone.did).toEqual(['hear:true', 'hear:false']);
  });

  it('says so when they end it', async () => {
    await watching();
    says(members(alex, sam, mia));
    engine.isWatching = false;
    engine.wires.onStream(null);
    expect(now()).toMatchObject({ on: 'no', who: null, problem: { code: 'over', name: 'Sam' } });
    expect(phone.did.at(-1)).toBe('hear:false');
  });

  it('gives up when no picture comes, or no way is found, or the library does not load', async () => {
    says(welcome([alex, shows(sam)]));
    await live.watch();
    await later(25_000);
    expect(now()).toMatchObject({ on: 'no', problem: { code: 'failed' } });
    await live.watch();
    engine.wires.onFailed('s');
    expect(now()).toMatchObject({ on: 'no', problem: { code: 'failed' } });
    live.close();
    phone.broken = true;
    live = createRoomLive({ store, send: () => true, phone });
    says(welcome([alex, shows(sam)]));
    await live.watch();
    expect(now()).toMatchObject({ on: 'no', problem: { code: 'failed' } });
  });

  it('a picture that is there stays there when the line only stumbles', async () => {
    await watching();
    await later(60_000);
    expect(now().on).toBe('yes');
  });

  it('four may watch: a fifth hears it before or from the room', async () => {
    const many = [1, 2, 3, 4].map((n) => watches({ id: `w${n}`, name: `W${n}` }));
    says(welcome([alex, shows(sam), ...many]));
    await live.watch();
    expect(now()).toMatchObject({ on: 'no', problem: { code: 'full' } });
    says(members(alex, shows(sam)));
    await live.watch();
    live.message({ t: 'error', code: 'live_full' });
    expect(now()).toMatchObject({ on: 'no', problem: { code: 'full' } });
  });

  it('blocking them ends it at once, without a word', async () => {
    await watching();
    blocked.add('s');
    tellBlocks();
    expect(now()).toMatchObject({ on: 'no', who: null, problem: null });
    expect(engine.did.at(-1)).toBe('unwatch');
  });

  it('nobody sees the app: the picture stops coming, and is asked for again when somebody looks', async () => {
    await watching();
    live.away(true);
    expect(now().on).toBe('no');
    expect(sent.at(-1)).toEqual({ t: 'live-watch', on: false });
    live.away(false);
    says(welcome([alex, shows(sam)]));
    await later();
    expect(now().on).toBe('coming');
    expect(engine.did.at(-1)).toBe('watch');
  });

  it('back with the line still there (I am in voice): asked for at once; ended meanwhile: nothing', async () => {
    store.link('open');
    await watching();
    live.away(true);
    live.away(false);
    await later();
    expect(now().on).toBe('coming');
    live.away(true);
    says(members(alex, sam));
    live.away(false);
    await later();
    expect(now()).toMatchObject({ on: 'no', problem: null });
  });

  it('after a lost line the picture goes on with my old seat, and is asked for anew with another', async () => {
    await watching();
    says(welcome([alex, shows(sam)]));
    expect([engine.did.at(-1), now().on]).toEqual(['resume', 'yes']);
    says(welcome([{ ...alex, id: 'b' }, shows(sam)], { you: 'b' }));
    await later();
    expect(engine.did.slice(-2)).toEqual(['unwatch', 'watch']);
    expect(now().on).toBe('coming');
  });

  it('put out of the room, everything of it is gone', async () => {
    await watching();
    says({ t: 'error', code: 'kicked' });
    expect(now()).toMatchObject({ on: 'no', problem: null });
    expect(phone.did.at(-1)).toBe('hear:false');
  });
});

describe('I show my screen', () => {
  it('the phone asks; then the room hears it, and whoever watches is counted', async () => {
    says(welcome([alex, sam]));
    expect(now().may).toBe('yes');
    await live.share();
    expect(now().mine).toBe('yes');
    expect(sent).toEqual([{ t: 'live', on: true, kind: 'screen' }]);
    expect(phone.did).toEqual(['show:true']);
    says(members(shows(alex), watches(sam)));
    expect(now()).toMatchObject({ who: null, viewers: 1, mine: 'yes' });
    expect(engine.known.find((m) => m.id === 's')?.watching).toBe(true);
    live.unshare();
    expect(now()).toMatchObject({ mine: 'no', problem: null });
    expect(sent.at(-1)).toEqual({ t: 'live', on: false });
    expect(phone.did.at(-1)).toBe('show:false');
  });

  it('saying no to the phone is no fault; anything else is said', async () => {
    says(welcome([alex, sam]));
    phone.asks = true;
    const asked = live.share();
    await later();
    expect([now().mine, live.holds()]).toEqual(['coming', true]);
    engine.refuses = Object.assign(new Error('no'), { code: 'ERR_DECLINED' });
    engine.answer!();
    await asked;
    expect(now()).toMatchObject({ mine: 'no', problem: null });
    expect([phone.did.at(-1), live.holds()]).toEqual(['show:false', false]);
    engine.asks = false;
    engine.refuses = new Error('broken');
    await live.share();
    expect(now()).toMatchObject({ mine: 'no', problem: { code: 'share_failed' } });
  });

  it('whoever left the room while the phone asked shows nothing', async () => {
    says(welcome([alex, sam]));
    phone.asks = true;
    const asked = live.share();
    await later();
    live.close();
    engine.answer!();
    await asked;
    expect(engine.broadcasting).toBeNull();
    expect(phone.did.at(-1)).toBe('show:false');
  });

  it('one screen at a time, and in some rooms only the host\'s', async () => {
    says(welcome([alex, shows(sam)]));
    expect(now().may).toBe('busy');
    await live.share();
    expect(now()).toMatchObject({ mine: 'no', problem: { code: 'busy' } });
    says(welcome([alex, sam], { settings: { liveHostOnly: true } }));
    expect(now().may).toBe('host');
    await live.share();
    expect(now()).toMatchObject({ mine: 'no', problem: { code: 'host' } });
    says(welcome([alex, sam], { settings: { liveHostOnly: true }, hostId: 'a' }));
    expect(now().may).toBe('yes');
    expect(engine).toBeUndefined();
  });

  it('a phone that cannot is never offered it', () => {
    phone.canShare = false;
    says(welcome([alex, sam]));
    expect(now().may).toBe('no');
  });

  it('goes on out of sight: the whole point is to show something else', async () => {
    says(welcome([alex, sam]));
    await live.share();
    live.away(true);
    expect([now().mine, live.holds()]).toEqual(['yes', true]);
  });

  it('ends from outside the app (the phone\'s own button), by the host, or because somebody was faster', async () => {
    says(welcome([alex, sam]));
    await live.share();
    engine.broadcasting = null;
    engine.wires.onEnded();
    expect(now()).toMatchObject({ mine: 'no', problem: null });
    expect(phone.did.at(-1)).toBe('show:false');
    for (const [code, said] of [['live_stopped', 'stopped'], ['live_busy', 'busy'], ['live_host', 'host']] as const) {
      await live.share();
      live.message({ t: 'error', code });
      expect(now()).toMatchObject({ mine: 'no', problem: { code: said } });
      expect(engine.broadcasting).toBeNull();
    }
  });

  it('says who watches once their line stands: a still screen sends nothing until something moves on it', async () => {
    says(welcome([alex, sam]));
    await live.share();
    says(members(shows(alex), watches(sam)));
    expect(phone.did).not.toContain('seen:Sam');
    engine.wires.onSeen('s');
    engine.wires.onSeen('nobody');
    expect(phone.did.filter((one) => one.startsWith('seen'))).toEqual(['seen:Sam']);
    live.unshare();
    engine.wires.onSeen('s');
    expect(phone.did.filter((one) => one.startsWith('seen'))).toEqual(['seen:Sam']);
  });

  it('whoever I blocked does not see it', async () => {
    says(welcome([alex, sam, mia]));
    await live.share();
    blocked.add('m');
    tellBlocks();
    says(members(shows(alex), watches(sam), watches(mia)));
    expect(engine.known.filter((m) => m.watching).map((m) => m.id)).toEqual(['s']);
  });

  it('a lost line changes nothing with my old seat; with another one it is over and I hear it', async () => {
    says(welcome([alex, sam]));
    await live.share();
    says(welcome([alex, sam]));
    expect([engine.did.at(-1), now().mine]).toEqual(['resume', 'yes']);
    says(welcome([{ ...alex, id: 'b' }, sam], { you: 'b' }));
    expect(now()).toMatchObject({ mine: 'no', problem: { code: 'cut' } });
  });

  it('while I watch somebody, showing mine ends that first', async () => {
    await watching();
    says(members(alex, sam));
    await live.share();
    expect(now()).toMatchObject({ on: 'no', mine: 'yes', problem: null });
  });
});
