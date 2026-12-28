import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientMessage, Member, ServerMessage, Signal } from '@swm/shared/protocol';
import { createRoomStore, type RoomStore } from './room-store.ts';
import type { RoomBlocks } from './blocks.ts';
import { createRoomVoice, type RoomVoice, type VoiceEngine, type VoicePhone, type Wires } from './voice.ts';

const alex: Member = { id: 'a', name: 'Alex' };
const sam: Member = { id: 's', name: 'Sam', pk: 'ps' };
const robin: Member = { id: 'r', name: 'Robin', pk: 'pr' };
const inVoice = (m: Member, mic = true): Member => ({ ...m, voice: { mic } });
const ask: Signal = { ask: true };

/** The shared engine as the app sees it: it tells the room what it does, like the real one. */
class FakeEngine implements VoiceEngine {
  active = false;
  micEnabled = true;
  did: string[] = [];
  known: Member[] = [];
  got: string[] = [];
  loud = new Map<string, number>();
  refuses: Error | null = null;
  readonly wires: Wires;
  constructor(wires: Wires) { this.wires = wires; }
  async join(mic = true, listen = false) {
    await Promise.resolve();
    if (this.refuses) throw this.refuses;
    this.active = true;
    this.micEnabled = mic && !listen;
    this.did.push(`join:${mic}:${listen}`);
    this.wires.announce(true, this.micEnabled);
  }
  setMic(on: boolean) { this.micEnabled = on; this.did.push(`mic:${on}`); this.wires.announce(true, on); }
  leave() { if (!this.active) return; this.active = false; this.did.push('leave'); this.wires.announce(false); }
  resume() { this.did.push('resume'); this.wires.announce(true, this.micEnabled); }
  sync(members: Member[]) { this.known = members; }
  async receive(from: string) { this.got.push(from); }
  levels() { return this.loud; }
}

let store: RoomStore;
let voice: RoomVoice;
let engine: FakeEngine;
let sent: ClientMessage[];
let phone: VoicePhone & { answer: 'yes' | 'no' | 'never'; asked: number; did: string[]; loud: number; volumes: [unknown, number][]; made: number };
let blocked: Set<string>;
let tellBlocks: () => void;

const welcome = (members: Member[], extra: object = {}): ServerMessage => ({
  t: 'welcome', you: 'a', state: { item: null, paused: true, position: 0, rate: 1, updatedAt: 0 }, queue: [], members, hostId: 's', chat: [], voice: true, voiceMode: 'p2p', ...extra,
});
/** The room speaks: first the state hears it, then the voice, as in the session. */
function says(m: ServerMessage) { store.receive(m); voice.message(m); }
const members = (list: Member[]): ServerMessage => ({ t: 'members', members: list, hostId: 's' });
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  blocked = new Set();
  const heard = new Set<() => void>();
  tellBlocks = () => { for (const one of heard) one(); };
  const blocks = { has: (who: Member) => blocked.has(who.id), meet: () => {}, subscribe: (one: () => void) => { heard.add(one); return () => void heard.delete(one); } } as unknown as RoomBlocks;
  store = createRoomStore(() => Date.now(), blocks);
  phone = {
    answer: 'yes', asked: 0, did: [], loud: 0, volumes: [], made: 0,
    async allow() { this.asked++; return this.answer; },
    async engine(wires) { this.made++; engine = new FakeEngine(wires); return engine; },
    volume(stream, how) { this.volumes.push([stream, how]); },
    mine() { return this.loud; },
    begin(mic) { this.did.push(`begin:${mic}`); },
    end() { this.did.push('end'); },
  };
  voice = createRoomVoice({ store, send: (m) => { sent.push(m); return true; }, phone });
});
afterEach(() => { voice.close(); vi.useRealTimers(); });

describe('going in', () => {
  it('asks the phone, tells the room and keeps the phone awake', async () => {
    says(welcome([alex, inVoice(sam)]));
    expect(voice.get()).toMatchObject({ offered: true, on: 'no' });
    const going = voice.join(true);
    expect(voice.get().on).toBe('coming');
    await going;
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'on' });
    expect(phone).toMatchObject({ asked: 1, did: ['begin:true'] });
    expect(sent).toEqual([{ t: 'voice', on: true, mic: true }]);
    expect(engine.known.map((m) => m.id)).toEqual(['a', 's']);
  });

  it('without the phone\'s yes nobody goes in, and the room hears nothing', async () => {
    says(welcome([alex, sam]));
    phone.answer = 'never';
    await voice.join(true);
    expect(voice.get()).toMatchObject({ on: 'no', problem: { code: 'never' } });
    expect(sent).toEqual([]);
    expect(phone).toMatchObject({ made: 0, did: [] });
  });

  it('only to listen: the microphone is not even asked for, until somebody wants to talk', async () => {
    says(welcome([alex, inVoice(sam)]));
    await voice.join(false);
    expect(phone).toMatchObject({ asked: 0, did: ['begin:false'] });
    expect(engine.did).toEqual(['join:false:true']);
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'none' });
    await voice.mic(true);
    expect(phone.asked).toBe(1);
    expect(engine.did.slice(1)).toEqual(['leave', 'join:true:false']);
    expect(voice.get().mic).toBe('on');
  });

  it('says it when the microphone does not start or the room refuses', async () => {
    says(welcome([alex, sam]));
    const begin = phone.engine.bind(phone);
    phone.engine = async (wires) => { const made = await begin(wires); (made as FakeEngine).refuses = Object.assign(new Error('busy'), { name: 'NotReadableError' }); return made; };
    await voice.join(true);
    expect(voice.get()).toMatchObject({ on: 'no', problem: { code: 'failed' } });
    expect(phone.did).toEqual(['begin:true', 'end']);
    phone.engine = begin;
    await voice.join(true);
    says({ t: 'error', code: 'voice_full' });
    expect(voice.get()).toMatchObject({ on: 'no', problem: { code: 'full' } });
    expect(engine.active).toBe(false);
  });

  it('where the room has no voice for us, there is no button', async () => {
    says(welcome([alex, sam], { voice: false }));
    expect(voice.get().offered).toBe(false);
    says(welcome([alex, sam], { voiceMode: 'sfu' }));
    expect(voice.get().offered).toBe(false);
    await voice.join(true);
    expect(sent).toEqual([]);
  });

  it('whoever leaves while the microphone still starts is out for good, and the phone rests', async () => {
    says(welcome([alex, sam]));
    const going = voice.join(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(phone.did).toEqual(['begin:true']);
    voice.leave();
    expect(phone.did).toEqual(['begin:true', 'end']);
    await going;
    await later(0);
    expect(engine?.active ?? false).toBe(false);
    expect(voice.get().on).toBe('no');
    // And in again at once, before the first try has ended.
    const [one] = [voice.join(true)];
    voice.leave();
    await Promise.all([one, voice.join(true)]);
    expect(engine.active).toBe(true);
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'on' });
    expect(phone.did.at(-1)).toBe('begin:true');
  });

  it('whoever leaves while the phone still asks stays out', async () => {
    says(welcome([alex, sam]));
    const going = voice.join(true);
    voice.leave();
    await going;
    expect(voice.get().on).toBe('no');
    expect(sent.filter((m) => m.t === 'voice' && m.on)).toEqual([]);
  });
});

describe('while I am in', () => {
  beforeEach(async () => { says(welcome([alex, inVoice(sam)])); await voice.join(true); sent.length = 0; });

  it('turns the microphone off and on', async () => {
    await voice.mic(false);
    expect(voice.get().mic).toBe('off');
    await voice.mic(true);
    expect(voice.get().mic).toBe('on');
    expect(engine.did).toEqual(['join:true:false', 'mic:false', 'mic:true']);
  });

  it('passes on what the phones say to each other', () => {
    says({ t: 'signal', from: 's', data: ask });
    expect(engine.got).toEqual(['s']);
    engine.wires.signal('s', ask);
    expect(sent).toEqual([{ t: 'signal', to: 's', data: ask }]);
  });

  it('a lost line that comes back with my seat changes nothing for my friends', () => {
    says(welcome([alex, inVoice(sam)]));
    expect(engine.did).toEqual(['join:true:false', 'resume']);
    expect(sent).toEqual([{ t: 'voice', on: true, mic: true }]);
  });

  it('with another seat it goes in anew, the microphone as it was', async () => {
    await voice.mic(false);
    says(welcome([{ ...alex, id: 'a2' }, inVoice(sam)], { you: 'a2' }));
    await later(0);
    expect(engine.did.slice(-2)).toEqual(['leave', 'join:false:false']);
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'off' });
    expect(phone.did).toEqual(['begin:true']);
  });

  it('leaving tells the room and lets the phone rest', () => {
    voice.leave();
    expect(voice.get()).toMatchObject({ on: 'no', talking: [] });
    expect(sent).toEqual([{ t: 'voice', on: false }]);
    expect(phone.did).toEqual(['begin:true', 'end']);
  });

  it('whoever is taken out of the room is out of voice too', () => {
    says({ t: 'error', code: 'kicked' });
    expect(engine.active).toBe(false);
    expect(phone.did.at(-1)).toBe('end');
  });
});

describe('who talks', () => {
  beforeEach(async () => { says(welcome([alex, inVoice(sam), inVoice(robin)])); await voice.join(true); });

  it('a word lights somebody, a click does not, and whoever began first keeps the light', async () => {
    engine.loud = new Map([['s', 0.3]]);
    await later(250);
    engine.loud = new Map();
    await later(1000);
    expect(voice.get().talking).toEqual([]);
    engine.loud = new Map([['r', 0.2]]);
    await later(1000);
    expect(voice.get().talking).toEqual(['r']);
    engine.loud = new Map([['s', 0.9], ['r', 0.2]]);
    await later(1000);
    expect(voice.get().talking).toEqual(['r', 's']);
    engine.loud = new Map();
    await later(3000);
    expect(voice.get().talking).toEqual([]);
  });

  it('knows me too, unless my microphone is off', async () => {
    phone.loud = 0.4;
    await later(1000);
    expect(voice.get().talking).toEqual(['a']);
    await voice.mic(false);
    await later(3000);
    expect(voice.get().talking).toEqual([]);
  });

  it('does not look while nobody sees it', async () => {
    const levels = vi.spyOn(engine, 'levels');
    voice.away(true);
    await later(2000);
    expect(levels).not.toHaveBeenCalled();
    voice.away(false);
    await later(300);
    expect(levels).toHaveBeenCalled();
  });

  it('says nothing new when nothing is new', async () => {
    const told = vi.fn();
    voice.subscribe(told);
    await later(3000);
    expect(told).not.toHaveBeenCalled();
  });
});

describe('one friend', () => {
  beforeEach(async () => { says(welcome([alex, inVoice(sam)])); await voice.join(true); });

  it('can be made quieter or silent, also after coming back', () => {
    engine.wires.onRemote('s', 'stream 1' as never);
    expect(phone.volumes).toEqual([['stream 1', 1]]);
    voice.volume(sam, 0);
    expect(phone.volumes.at(-1)).toEqual(['stream 1', 0]);
    expect(voice.volumeOf(sam)).toBe(0);
    engine.wires.onRemote('s', null);
    says(members([alex, inVoice({ ...sam, id: 's2' })]));
    engine.wires.onRemote('s2', 'stream 2' as never);
    expect(phone.volumes.at(-1)).toEqual(['stream 2', 0]);
  });

  it('blocked: silent at once, and no longer connected', () => {
    engine.wires.onRemote('s', 'stream' as never);
    blocked.add('s');
    tellBlocks();
    expect(phone.volumes.at(-1)).toEqual(['stream', 0]);
    expect(engine.known.find((m) => m.id === 's')).toMatchObject({ name: 'Sam' });
    expect(engine.known.find((m) => m.id === 's')?.voice).toBeUndefined();
    engine.got = [];
    says({ t: 'signal', from: 's', data: ask });
    expect(engine.got).toEqual([]);
  });

  it('out of reach: it is said, until they are gone from voice', () => {
    engine.wires.onFailed('s');
    expect(voice.get().unreached).toEqual(['s']);
    says(members([alex, sam]));
    expect(voice.get().unreached).toEqual([]);
  });
});
