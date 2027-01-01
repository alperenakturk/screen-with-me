import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientMessage, Member, ServerMessage, Signal } from '@swm/shared/protocol';
import { createRoomStore, type RoomStore } from './room-store.ts';
import type { RoomBlocks } from '@swm/shared/blocks';
import { createRoomVoice, type RoomVoice, type VoiceEngine, type VoicePhone, type Wires } from './voice.ts';

const alex: Member = { id: 'a', name: 'Alex' };
const sam: Member = { id: 's', name: 'Sam', pk: 'ps' };
const robin: Member = { id: 'r', name: 'Robin', pk: 'pr' };
const inVoice = (m: Member, mic = true): Member => ({ ...m, voice: { mic } });
const seen = (m: Member): Member => ({ ...m, voice: { mic: true, cam: true } });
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
  camera: MediaStream | null = null;
  noCamera = false;
  /** It opens, but a friend's line does not take the picture. */
  halfCamera = false;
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
  async speak() {
    await Promise.resolve();
    if (this.refuses) throw this.refuses;
    this.did.push('speak');
  }
  setMic(on: boolean) { this.micEnabled = on; this.did.push(`mic:${on}`); this.wires.announce(true, on); }
  async setCam(on: boolean) {
    await Promise.resolve();
    if (!this.active || on === (this.camera !== null)) return;
    if (on && this.noCamera) throw Object.assign(new Error('busy'), { name: 'NotReadableError' });
    this.camera = on ? picture('mine') : null;
    if (on && this.halfCamera) throw new Error('no line takes it');
    this.did.push(`cam:${on}`);
    this.wires.announce(true, this.micEnabled, on);
  }
  leave() { if (!this.active) return; this.active = false; this.camera = null; this.did.push('leave'); this.wires.announce(false); }
  resume() { this.did.push('resume'); this.wires.announce(true, this.micEnabled, this.camera !== null); }
  sync(members: Member[]) { this.known = members; }
  async receive(from: string) { this.got.push(from); }
  levels() { return this.loud; }
}

const picture = (name: string) => ({ name }) as unknown as MediaStream;

let store: RoomStore;
let voice: RoomVoice;
let engine: FakeEngine;
let sent: ClientMessage[];
let phone: VoicePhone & { answer: 'yes' | 'no' | 'never'; camAnswer: 'yes' | 'no' | 'never'; back: boolean; oneCamera: boolean; asked: number; did: string[]; loud: number; volumes: [unknown, number][]; made: number };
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
    answer: 'yes', camAnswer: 'yes', back: false, oneCamera: false, asked: 0, did: [], loud: 0, volumes: [], made: 0,
    async allow() { this.asked++; return this.answer; },
    async allowCam() { this.did.push('allowCam'); return this.camAnswer; },
    address: (stream) => `at:${(stream as unknown as { name: string }).name}`,
    async turn() { this.did.push('turn'); if (this.oneCamera) throw new Error('no other'); this.back = !this.back; },
    front() { return !this.back; },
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
    expect(engine.did.slice(1)).toEqual(['speak', 'mic:true']);
    expect(voice.get().mic).toBe('on');
    // Nobody in the room sees me leave voice for it.
    expect(sent).toEqual([{ t: 'voice', on: true, mic: false }, { t: 'voice', on: true, mic: true }]);
    expect(phone.did).toEqual(['begin:false', 'begin:true']);
  });

  it('whoever only listens goes on listening when the microphone does not start', async () => {
    says(welcome([alex, inVoice(sam)]));
    await voice.join(false);
    engine.refuses = Object.assign(new Error('busy'), { name: 'NotReadableError' });
    await voice.mic(true);
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'none', problem: { code: 'failed' } });
    expect(phone.did).toEqual(['begin:false', 'begin:true', 'begin:false']);
  });

  it('whoever leaves while the microphone starts stays outside', async () => {
    says(welcome([alex, inVoice(sam)]));
    await voice.join(false);
    const going = voice.mic(true);
    voice.leave();
    await going;
    expect(voice.get()).toMatchObject({ on: 'no', mic: 'none' });
    expect(sent.at(-1)).toEqual({ t: 'voice', on: false });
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
    expect(sent).toEqual([{ t: 'voice', on: true, mic: true, cam: false }]);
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

describe('cameras', () => {
  const talking = async (list: Member[] = [alex, inVoice(sam)]) => { says(welcome(list)); await voice.join(true); sent.length = 0; phone.did.length = 0; };

  it('mine opens only in voice, asks the phone first and shows me myself', async () => {
    says(welcome([alex, sam]));
    await voice.cam(true);
    expect(voice.get().cam).toBe('no');
    await talking();
    const going = voice.cam(true);
    expect(voice.get().cam).toBe('coming');
    await going;
    expect(voice.get()).toMatchObject({ cam: 'yes', front: true });
    expect(voice.get().pictures.get('a')).toBe('at:mine');
    expect(phone.did).toEqual(['allowCam']);
    expect(sent).toEqual([{ t: 'voice', on: true, mic: true, cam: true }]);
    await voice.cam(false);
    expect(voice.get()).toMatchObject({ cam: 'no' });
    expect(voice.get().pictures.size).toBe(0);
    expect(sent.at(-1)).toEqual({ t: 'voice', on: true, mic: true, cam: false });
  });

  it('says it when the phone, the camera or the room says no, and voice goes on', async () => {
    await talking();
    phone.camAnswer = 'never';
    await voice.cam(true);
    expect(voice.get()).toMatchObject({ on: 'yes', cam: 'no', problem: { code: 'cam_never' } });
    phone.camAnswer = 'no';
    await voice.cam(true);
    expect(voice.get()).toMatchObject({ cam: 'no', problem: { code: 'cam_no' } });
    phone.camAnswer = 'yes';
    engine.noCamera = true;
    await voice.cam(true);
    expect(voice.get()).toMatchObject({ on: 'yes', cam: 'no', problem: { code: 'cam_failed' } });
    // Even if it was open for a moment, nothing films when I am told that it does not work.
    engine.noCamera = false;
    engine.halfCamera = true;
    await voice.cam(true);
    await later(0);
    expect(engine.camera).toBeNull();
    expect(voice.get()).toMatchObject({ on: 'yes', cam: 'no', problem: { code: 'cam_failed' } });
    engine.noCamera = false;
    await voice.cam(true);
    says({ t: 'error', code: 'cam_full' });
    await later(0);
    expect(voice.get()).toMatchObject({ on: 'yes', cam: 'no', problem: { code: 'cam_full' } });
    expect(engine.camera).toBeNull();
  });

  it('nobody films me while the app is out of sight; back in it, my camera is on again', async () => {
    await talking();
    await voice.cam(true);
    voice.away(true);
    await later(0);
    expect(engine.camera).toBeNull();
    expect(voice.get().cam).toBe('no');
    voice.away(false);
    await later(0);
    expect(voice.get().cam).toBe('yes');
    expect(phone.did).toEqual(['allowCam']);
    voice.away(true);
    await voice.cam(false);
    voice.away(false);
    await later(0);
    expect(voice.get().cam).toBe('no');
  });

  it('the app out of sight while the phone still asks: the camera waits until somebody looks again', async () => {
    await talking();
    const going = voice.cam(true);
    voice.away(true);
    await going;
    expect(engine.camera).toBeNull();
    voice.away(false);
    await later(0);
    expect(voice.get().cam).toBe('yes');
  });

  it('shows a friend\'s picture only while their camera is on, and never one of somebody I blocked', async () => {
    await talking([alex, inVoice(sam), seen(robin)]);
    engine.wires.onRemoteVideo('s', picture('sam'));
    engine.wires.onRemoteVideo('r', picture('robin'));
    expect([...voice.get().pictures]).toEqual([['r', 'at:robin']]);
    says(members([alex, seen(sam), seen(robin)]));
    expect([...voice.get().pictures.keys()].sort()).toEqual(['r', 's']);
    blocked.add('r');
    tellBlocks();
    expect([...voice.get().pictures.keys()]).toEqual(['s']);
    engine.wires.onRemoteVideo('s', null);
    expect(voice.get().pictures.size).toBe(0);
  });

  it('the state stays the same one while no picture changes', async () => {
    await talking([alex, seen(sam)]);
    engine.wires.onRemoteVideo('s', picture('sam'));
    const { pictures } = voice.get();
    says(members([alex, seen(sam), robin]));
    expect(voice.get().pictures).toBe(pictures);
  });

  it('turns round, and stays turned when it opens again', async () => {
    await talking();
    await voice.turn();
    expect(phone.did).toEqual([]);
    await voice.cam(true);
    await voice.turn();
    expect(voice.get().front).toBe(false);
    // The other one does not open: it is said, and mine goes on as it was.
    phone.oneCamera = true;
    await voice.turn();
    expect(voice.get()).toMatchObject({ cam: 'yes', front: false, problem: { code: 'cam_turn' } });
    voice.away(true);
    await later(0);
    voice.away(false);
    await later(0);
    expect(voice.get()).toMatchObject({ cam: 'yes', front: false });
  });

  it('a phone whose only camera looks away from me shows me no mirror', async () => {
    await talking();
    phone.back = true;
    await voice.cam(true);
    expect(voice.get()).toMatchObject({ cam: 'yes', front: false });
  });

  it('leaving voice closes it for good; another seat in the room opens it again', async () => {
    await talking();
    await voice.cam(true);
    says(welcome([{ ...alex, id: 'a2' }, inVoice(sam)], { you: 'a2' }));
    await later(0);
    expect(engine.did.slice(-3)).toEqual(['leave', 'join:true:false', 'cam:true']);
    expect([...voice.get().pictures.keys()]).toEqual(['a2']);
    voice.leave();
    expect(voice.get()).toMatchObject({ on: 'no', cam: 'no' });
    expect(voice.get().pictures.size).toBe(0);
    await voice.join(true);
    await later(0);
    expect(engine.camera).toBeNull();
  });
});

describe('push to talk and a camera I do not want to see', () => {
  it('goes in with the microphone closed, but ready', async () => {
    says(welcome([alex, inVoice(sam)]));
    await voice.join(true, true);
    expect(phone).toMatchObject({ asked: 1, did: ['begin:true'] });
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'off' });
    expect(sent).toEqual([{ t: 'voice', on: true, mic: false }]);
  });

  it('whoever only listened gets the microphone, closed too', async () => {
    says(welcome([alex, inVoice(sam)]));
    await voice.join(false);
    await voice.mic(true, true);
    expect(phone.asked).toBe(1);
    expect(voice.get()).toMatchObject({ on: 'yes', mic: 'off' });
  });

  it('hides one friend\'s camera, for me only and also after they came back', async () => {
    says(welcome([alex, seen(sam), seen(robin)]));
    await voice.join(true);
    engine.wires.onRemoteVideo('s', picture('sam'));
    engine.wires.onRemoteVideo('r', picture('robin'));
    const before = sent.length;
    voice.cover(sam, true);
    expect(voice.isCovered(sam)).toBe(true);
    expect([...voice.get().pictures.keys()]).toEqual(['r']);
    says(members([alex, seen(robin), seen({ ...sam, id: 's2' })]));
    engine.wires.onRemoteVideo('s2', picture('sam again'));
    expect([...voice.get().pictures.keys()]).toEqual(['r']);
    voice.cover({ ...sam, id: 's2' }, false);
    expect([...voice.get().pictures.keys()].sort()).toEqual(['r', 's2']);
    expect(sent.length).toBe(before);
  });
});
