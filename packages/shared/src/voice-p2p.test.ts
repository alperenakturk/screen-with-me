import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Member, Signal } from './protocol.ts';
import { ASK_AFTER_MS, CONNECT_TIMEOUT_MS, P2pVoice, STUCK_AFTER_MS } from './voice-p2p.ts';
import { freshRepair, HEAL_DEBOUNCE_MS, ICE_RESTART_AFTER_MS, ICE_RESTART_WAIT_MS, STEP_WAIT_MS, stepRepair } from './cam-repair.ts';

// Card VC2: a quick leave and rejoin of voice left the friend's link "new/new" for good (no camera). No real WebRTC
// here: a fake connection that only comes up when an offer and the answer made for exactly that offer meet, and a fake
// room server that relays signals only while both people are in voice (like `apps/server/src/room.ts`).

let nextPc = 0;
const pcs = new Map<number, FakePc>();

class FakePc {
  readonly id = ++nextPc;
  signalingState: RTCSignalingState = 'stable';
  connectionState: RTCPeerConnectionState = 'new';
  iceConnectionState: RTCIceConnectionState = 'new';
  readonly iceGatheringState = 'new';
  localDescription: { type: string; sdp: string } | null = null;
  remoteDescription: { type: string; sdp: string } | null = null;
  onicecandidate: ((event: { candidate: unknown }) => void) | null = null;
  ontrack: ((event: { track: { kind: string } }) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  readonly transceivers: unknown[] = [];
  constructor() {
    pcs.set(this.id, this);
  }
  addEventListener() {}
  getSenders() {
    return [];
  }
  getReceivers() {
    return [];
  }
  getTransceivers() {
    return this.transceivers;
  }
  addTransceiver(kind: string | { kind: string }, init?: { direction?: string }) {
    const k = typeof kind === 'string' ? kind : kind.kind;
    const sender = {
      track: typeof kind === 'string' ? null : kind,
      async replaceTrack(next: { kind: string } | null) {
        this.track = next;
      },
      getParameters: () => ({ encodings: [{}] }),
      setParameters: async () => {},
    };
    const t = { receiver: { track: { kind: k } }, sender, direction: init?.direction ?? 'sendrecv' };
    this.transceivers.push(t);
    return t;
  }
  async createOffer() {
    return { type: 'offer', sdp: `offer:${this.id}` };
  }
  async createAnswer() {
    return { type: 'answer', sdp: `answer:${this.id}:${this.remoteDescription?.sdp.split(':')[1]}` };
  }
  async setLocalDescription(d: { type: string; sdp: string }) {
    if (this.connectionState === 'closed') throw new Error('closed');
    this.localDescription = d;
    this.signalingState = d.type === 'offer' ? 'have-local-offer' : 'stable';
  }
  async setRemoteDescription(d: { type: string; sdp: string }) {
    if (this.connectionState === 'closed') throw new Error('closed');
    this.remoteDescription = d;
    if (d.type === 'offer') {
      this.signalingState = 'have-remote-offer';
      this.addTransceiver('audio');
      this.addTransceiver('video');
      return;
    }
    this.signalingState = 'stable';
    this.connectionState = 'connecting';
    // The answer comes from pc `other`, made for my offer `forId`: only that pair connects.
    const [, other, forId] = d.sdp.split(':').map(Number);
    const peer = pcs.get(other!);
    if (forId !== this.id || !peer || peer.connectionState === 'closed') return;
    queueMicrotask(() => {
      for (const pc of [this, peer]) {
        if (pc.connectionState === 'closed') return;
      }
      for (const pc of [this, peer]) {
        pc.connectionState = 'connected';
        pc.onconnectionstatechange?.();
        pc.ontrack?.({ track: { kind: 'audio' } });
        pc.ontrack?.({ track: { kind: 'video' } });
      }
    });
  }
  async addIceCandidate() {}
  restartIce() {}
  close() {
    this.connectionState = 'closed';
    this.signalingState = 'closed';
  }
}

const track = () => ({ kind: 'audio', enabled: true, stop: () => {} });
const camStream = () => {
  const t = { kind: 'video', enabled: true, readyState: 'live', stop: () => {}, addEventListener: () => {} };
  return { getAudioTracks: () => [], getVideoTracks: () => [t], getTracks: () => [t] } as unknown as MediaStream;
};
const micStream = () => {
  const t = track();
  return { getAudioTracks: () => [t], getVideoTracks: () => [], getTracks: () => [t] } as unknown as MediaStream;
};

/** A fake room: who is in voice, relays signals (only between two people in voice), sends member lists. */
class Room {
  readonly voice = new Set<string>();
  readonly people = new Map<string, P2pVoice>();
  /** Lists are muted while true (two voice changes the room's list never showed apart). */
  quiet = false;
  /** How long a signal or a list takes to arrive (ms). */
  delay = 5;
  /** Remote cameras each person has now (`from` → whether a picture is there). */
  readonly videos = new Map<string, Set<string>>();
  /** VC5: a connection's person (name; the server's person key `pk` when set). Default: every id is its own person. */
  readonly who = new Map<string, { name: string; pk?: string }>();
  /** Remote voices each connection plays now (`from` ids). */
  readonly heard = new Map<string, Set<string>>();
  /** VC6: every signal sent (in order), people whose camera is on, and the "reconnecting the camera…" calls. */
  readonly sent: { from: string; to: string; data: Signal }[] = [];
  readonly cams = new Set<string>();
  readonly repairing = new Map<string, Set<string>>();
  /** VC6: signals are dropped while true (the room's own connection is down too). */
  drop = false;

  add(id: string): P2pVoice {
    this.videos.set(id, new Set());
    this.heard.set(id, new Set());
    this.repairing.set(id, new Set());
    const voice = new P2pVoice({
      getMic: async () => micStream(),
      getCam: async () => camStream(),
      onRepair: (from: string, on: boolean) => {
        if (on) this.repairing.get(id)!.add(from);
        else this.repairing.get(id)!.delete(from);
      },
      signal: (to: string, data: Signal) => {
        if (!this.voice.has(id) || !this.voice.has(to) || this.drop) return;
        this.sent.push({ from: id, to, data });
        setTimeout(() => {
          if (this.voice.has(id) && this.voice.has(to)) void this.people.get(to)?.receive(id, data).catch(() => {});
        }, this.delay);
      },
      announce: (on: boolean, _mic?: boolean, cam?: boolean) => {
        if (on) this.voice.add(id);
        else this.voice.delete(id);
        if (on && cam) this.cams.add(id);
        else this.cams.delete(id);
        this.list();
      },
      onRemote: (from: string, stream: MediaStream | null) => {
        if (stream) this.heard.get(id)!.add(from);
        else this.heard.get(id)!.delete(from);
      },
      onRemoteVideo: (from: string, stream: MediaStream | null) => {
        if (stream) this.videos.get(id)!.add(from);
        else this.videos.get(id)!.delete(from);
      },
    });
    this.people.set(id, voice);
    return voice;
  }

  list(): void {
    if (this.quiet) return;
    const members: Member[] = [...this.people.keys()].map((id) => ({ id, name: id, ...this.who.get(id), ...(this.voice.has(id) ? { voice: { mic: true, ...(this.cams.has(id) ? { cam: true } : {}) } } : {}) }) as Member);
    setTimeout(() => {
      for (const [id, voice] of this.people) voice.sync(members, id);
    }, this.delay);
  }

  /** Every pair in voice has one connected link each way and sees the other's camera. */
  linked(): boolean {
    const ids = [...this.voice];
    for (const a of ids) {
      const states = new Map(this.people.get(a)!.peerStates().map((p) => [p.id, p.state]));
      for (const b of ids) {
        if (a === b) continue;
        if (states.get(b) !== 'connected' || !this.videos.get(a)!.has(b)) return false;
      }
    }
    return true;
  }

  states(): Record<string, string> {
    return Object.fromEntries([...this.people].map(([id, v]) => [id, v.peerStates().map((p) => `${p.id}:${p.state}`).join(',')]));
  }
}

const settle = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('P2pVoice: leave and rejoin (card VC2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('RTCPeerConnection', FakePc);
    vi.stubGlobal('MediaStream', class {
      constructor(readonly tracks: unknown[]) {}
    });
    pcs.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function pair(): Promise<{ room: Room; alex: P2pVoice; sam: P2pVoice }> {
    const room = new Room();
    // "a" < "b": Alex makes the offers, Sam answers.
    const alex = room.add('a');
    const sam = room.add('b');
    room.list();
    await alex.join();
    await sam.join();
    await settle(100);
    expect(room.linked()).toBe(true);
    return { room, alex, sam };
  }

  it('two people connect and see each other', async () => {
    await pair();
  });

  it('the answerer leaves and joins again before the offer reached them: connects again within seconds', async () => {
    const { room, alex, sam } = await pair();
    // Sam leaves and joins again; the room's list never shows Sam out of voice (both changes in one list).
    room.quiet = true;
    sam.leave();
    await settle(1);
    await sam.join();
    room.quiet = false;
    room.list();
    await settle(ASK_AFTER_MS + 500);
    expect(room.states()).toBeTruthy();
    expect(room.linked()).toBe(true);
    void alex;
  });

  it("the offerer's offer for an old session is never answered: the link is rebuilt, not left new/new", async () => {
    const { room, alex, sam } = await pair();
    // Sam leaves; Alex sees Sam leave and come back; Alex's offer goes out while Sam is between leave and join (the room
    // drops it), then Sam is back: the old code kept that unanswered connection forever.
    sam.leave();
    await settle(20);
    room.delay = 50;
    const joined = sam.join();
    await settle(1);
    await joined;
    await settle(CONNECT_TIMEOUT_MS / 3);
    expect(room.linked()).toBe(true);
    void alex;
  });

  it("an answer made for the offerer's previous connection is not applied to the new one", async () => {
    const room = new Room();
    const alex = room.add('a');
    const sam = room.add('b');
    room.list();
    await sam.join();
    await alex.join();
    // Alex's first offer is on its way; Alex leaves and joins again at once, so Sam's answer to it arrives after
    // Alex's second offer went out (the room's lists in between are muted: Sam never sees Alex out).
    room.quiet = true;
    room.delay = 30;
    await settle(5);
    alex.leave();
    await alex.join();
    room.quiet = false;
    room.list();
    await settle(ASK_AFTER_MS + 1000);
    expect(room.linked()).toBe(true);
  });

  it('20 quick leave → rejoin rounds (either side, random timings) always end connected', async () => {
    const { room, alex, sam } = await pair();
    let seed = 7;
    let slowest = 0;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let round = 0; round < 20; round++) {
      const who = rand() < 0.5 ? alex : sam;
      room.delay = 2 + Math.floor(rand() * 60);
      room.quiet = rand() < 0.4;
      who.leave();
      await settle(Math.floor(rand() * 80));
      await who.join();
      room.quiet = false;
      room.list();
      let waited = 0;
      while (!room.linked() && waited < 30000) {
        await settle(250);
        waited += 250;
      }
      if (!room.linked()) throw new Error(`round ${round}: ${JSON.stringify(room.states())}`);
      slowest = Math.max(slowest, waited);
    }
    // Never the 15 s watchdog: the ask (or the returning list) rebuilds it within a few seconds.
    expect(slowest).toBeLessThan(CONNECT_TIMEOUT_MS);
  });

  it('CI7: my answer is for a connection the offerer dropped (theirs: none, mine: new): I ask again, no 15 s wait', async () => {
    const { room, alex, sam } = await pair();
    // Sam leaves and joins again, the room's lists never show it; Sam waits for Alex's offer.
    room.quiet = true;
    sam.leave();
    await sam.join();
    room.quiet = false;
    // Alex calls (as after an ask); Sam answers, but Alex has already dropped that connection and makes no other call
    // (the order CI's "flash join" rounds ended in: Sam "new/new", Alex none).
    (alex as unknown as { asked(from: string): void }).asked('b');
    await settle(room.delay + 1);
    (alex as unknown as { close(id: string): void }).close('b');
    await settle(room.delay * 2);
    expect(sam.peerStates()).toEqual([{ id: 'a', state: 'new', ice: 'new' }]);
    expect(alex.peerStates()).toEqual([]);
    // Sam asks once its connection has not started for STUCK_AFTER_MS; Alex calls again and they connect.
    let waited = 0;
    while (!room.linked() && waited < CONNECT_TIMEOUT_MS) {
      await settle(250);
      waited += 250;
    }
    expect(room.linked()).toBe(true);
    expect(waited).toBeLessThan(STUCK_AFTER_MS + 1000);
  });
});


describe('P2pVoice: in voice without a microphone (card VOICE-LISTEN)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('RTCPeerConnection', FakePc);
    vi.stubGlobal('MediaStream', class {
      constructor(readonly tracks: unknown[]) {}
    });
    pcs.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** "a" calls, "b" answers: the one who only listens is `who`, the other one talks. */
  async function listening(who: 'a' | 'b'): Promise<{ room: Room; kim: P2pVoice }> {
    const room = new Room();
    const both = { a: room.add('a'), b: room.add('b') };
    room.list();
    for (const id of ['a', 'b'] as const) await both[id].join(true, id === who);
    await settle(100);
    expect(room.linked()).toBe(true);
    return { room, kim: both[who] };
  }
  type Line = { receiver: { track: { kind: string } }; sender: { track: { enabled: boolean } | null }; direction: string };
  /** My sound line to the other one. */
  const line = (voice: P2pVoice) => {
    const [peer] = (voice as unknown as { peers: Map<string, { pc: FakePc }> }).peers.values();
    return (peer!.pc.transceivers as Line[]).find((t) => t.receiver.track.kind === 'audio')!;
  };

  it.each(['a', 'b'] as const)('%s listens, then talks: on the same connection, without leaving voice', async (who) => {
    const { room, kim } = await listening(who);
    expect(kim).toMatchObject({ listening: true, micEnabled: false, microphone: null });
    const sent = room.sent.length;
    const leave = vi.spyOn(room.voice, 'delete');
    await kim.speak();
    expect(kim).toMatchObject({ listening: false, micEnabled: false });
    expect(line(kim)).toMatchObject({ direction: 'sendrecv', sender: { track: { enabled: false } } });
    kim.setMic(true);
    expect(line(kim).sender.track!.enabled).toBe(true);
    await settle(100);
    expect(leave).not.toHaveBeenCalled();
    expect(room.sent.length).toBe(sent);
  });

  it('without a microphone nothing can be turned on', async () => {
    const { kim } = await listening('b');
    kim.setMic(true);
    expect(kim.micEnabled).toBe(false);
  });

  it('no microphone there: it says so, and I go on listening', async () => {
    const { room, kim } = await listening('a');
    (kim as unknown as { options: { getMic: () => Promise<MediaStream> } }).options.getMic = () => Promise.reject(new DOMException('none', 'NotFoundError'));
    await expect(kim.speak()).rejects.toThrow('none');
    expect(kim).toMatchObject({ active: true, listening: true });
    expect(room.linked()).toBe(true);
  });

  it('I left while the microphone opened: it is closed again', async () => {
    const { kim } = await listening('a');
    const stream = micStream();
    const stop = vi.spyOn(stream.getTracks()[0]!, 'stop');
    (kim as unknown as { options: { getMic: () => Promise<MediaStream> } }).options.getMic = async () => stream;
    const going = kim.speak();
    kim.leave();
    await going;
    expect(stop).toHaveBeenCalled();
    expect(kim).toMatchObject({ active: false, microphone: null });
  });
});

describe('P2pVoice: never links two connections of one person (card VC5)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('RTCPeerConnection', FakePc);
    vi.stubGlobal('MediaStream', class {
      constructor(readonly tracks: unknown[]) {}
    });
    pcs.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const ids = (voice: P2pVoice) => voice.peerStates().map((p) => p.id).sort();

  it('Alex in voice from two tabs: the tabs never link or play each other, both hear Sam, Sam hears both', async () => {
    const room = new Room();
    room.who.set('a', { name: 'Alex', pk: 'p1' });
    room.who.set('b', { name: 'Alex', pk: 'p1' });
    room.who.set('c', { name: 'Sam', pk: 'p2' });
    const tab1 = room.add('a');
    const tab2 = room.add('b');
    const sam = room.add('c');
    room.list();
    await tab1.join();
    await tab2.join();
    await sam.join();
    await settle(ASK_AFTER_MS + 500);
    expect(ids(tab1)).toEqual(['c']);
    expect(ids(tab2)).toEqual(['c']);
    expect(ids(sam)).toEqual(['a', 'b']);
    expect([...room.heard.get('a')!]).toEqual(['c']);
    expect([...room.heard.get('b')!]).toEqual(['c']);
    expect([...room.heard.get('c')!].sort()).toEqual(['a', 'b']);
  });

  it('same name and avatar without a person key (an older server) counts as the same person too', async () => {
    const room = new Room();
    room.who.set('a', { name: 'Alex' });
    room.who.set('b', { name: 'Alex' });
    const tab1 = room.add('a');
    const tab2 = room.add('b');
    room.list();
    await tab1.join();
    await tab2.join();
    await settle(ASK_AFTER_MS * 3);
    expect(ids(tab1)).toEqual([]);
    expect(ids(tab2)).toEqual([]);
  });

  it("a reload: the old tab's seat is still held in voice while the new one joins: no link between them", async () => {
    const room = new Room();
    room.who.set('a', { name: 'Alex', pk: 'p1' });
    room.who.set('c', { name: 'Sam', pk: 'p2' });
    room.who.set('d', { name: 'Alex', pk: 'p1' });
    const old = room.add('a');
    const sam = room.add('c');
    room.list();
    await old.join();
    await sam.join();
    await settle(100);
    // The reloaded tab arrives while the old seat is still listed in voice (seat grace).
    const fresh = room.add('d');
    room.list();
    await fresh.join();
    await settle(ASK_AFTER_MS + 500);
    expect(ids(fresh)).toEqual(['c']);
    expect(ids(old)).toEqual(['c']);
    expect(room.heard.get('d')!.has('a')).toBe(false);
  });

  it("an offer or ask from my own other connection (an older version still calls) is ignored", async () => {
    const room = new Room();
    room.who.set('a', { name: 'Alex', pk: 'p1' });
    room.who.set('b', { name: 'Alex', pk: 'p1' });
    const tab1 = room.add('a');
    const tab2 = room.add('b');
    room.list();
    await tab1.join();
    await tab2.join();
    await settle(50);
    await tab2.receive('a', { ask: true });
    await tab2.receive('a', { sdp: { type: 'offer', sdp: 'offer:0:0' } });
    await settle(50);
    expect(ids(tab2)).toEqual([]);
  });

  it('SEC8-1: an offer or ask from someone not in the member list (a removed person) is never answered', async () => {
    const room = new Room();
    const alex = room.add('a');
    room.list();
    await alex.join();
    await settle(50);
    await alex.receive('z', { ask: true });
    await alex.receive('z', { sdp: { type: 'offer', sdp: 'offer:0:0' } });
    await settle(ASK_AFTER_MS + 500);
    expect(ids(alex)).toEqual([]);
    expect(room.heard.get('z')?.size ?? 0).toBe(0);
  });
});


describe('P2pVoice: a frozen camera heals by itself (card VC6)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('RTCPeerConnection', FakePc);
    vi.stubGlobal('MediaStream', class {
      constructor(readonly tracks: unknown[]) {}
    });
    pcs.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function pair(): Promise<{ room: Room; alex: P2pVoice; sam: P2pVoice }> {
    const room = new Room();
    const alex = room.add('a');
    const sam = room.add('b');
    room.list();
    await alex.join();
    await sam.join();
    await settle(100);
    expect(room.linked()).toBe(true);
    return { room, alex, sam };
  }
  const pcOf = (voice: P2pVoice, id: string) => (voice as unknown as { peers: Map<string, { pc: FakePc }> }).peers.get(id)!.pc;
  const offers = (room: Room) => room.sent.filter((s) => 'sdp' in s.data && s.data.sdp.type === 'offer');
  const lose = (pc: FakePc, state: RTCPeerConnectionState) => {
    pc.connectionState = state;
    pc.onconnectionstatechange?.();
  };

  it('ICE "disconnected": an ICE restart on the same connection, no rebuild (voice and cameras stay)', async () => {
    const { room, alex, sam } = await pair();
    const before = [pcOf(alex, 'b').id, pcOf(sam, 'a').id];
    const sent = offers(room).length;
    lose(pcOf(alex, 'b'), 'disconnected');
    lose(pcOf(sam, 'a'), 'disconnected');
    await settle(ICE_RESTART_AFTER_MS + 200);
    // Alex (the offerer) renegotiated once (Sam's heal within the debounce did not start a second one).
    expect(offers(room).length).toBe(sent + 1);
    expect(room.sent.some((s) => s.from === 'b' && 'heal' in s.data)).toBe(true);
    expect([pcOf(alex, 'b').id, pcOf(sam, 'a').id]).toEqual(before);
    expect(room.linked()).toBe(true);
    await settle(ICE_RESTART_WAIT_MS + 1000);
    expect([pcOf(alex, 'b').id, pcOf(sam, 'a').id]).toEqual(before);
  });

  it('an ICE restart that does not bring the link back is followed by a rebuild of that pair only', async () => {
    const { room, alex, sam } = await pair();
    const before = pcOf(alex, 'b').id;
    room.drop = true;
    lose(pcOf(alex, 'b'), 'failed');
    lose(pcOf(sam, 'a'), 'failed');
    await settle(ICE_RESTART_WAIT_MS + 500);
    room.drop = false;
    let waited = 0;
    while (!room.linked() && waited < 20000) {
      await settle(250);
      waited += 250;
    }
    expect(room.linked()).toBe(true);
    expect(pcOf(alex, 'b').id).not.toBe(before);
    // Nobody left voice.
    expect([...room.voice].sort()).toEqual(['a', 'b']);
  });

  it('a stalled picture walks the ladder: ICE restart, video restart, rebuild, then rests (no loop)', async () => {
    const { room, alex, sam } = await pair();
    await alex.setCam(true);
    // Past the heal debounce of the renegotiation the camera's start made.
    await settle(4000);
    const look = (stalled: boolean) => (sam as unknown as { runRepair(id: string, s: boolean, l: unknown): void }).runRepair('a', stalled, { stepRepair, freshRepair });
    const heals = () => room.sent.filter((s) => s.from === 'b' && 'heal' in s.data).map((s) => (s.data as { heal: number }).heal);
    room.sent.length = 0;
    look(true);
    expect(heals()).toEqual([]);
    look(true);
    expect(heals()).toEqual([1]);
    expect(room.repairing.get('b')!.has('a')).toBe(true);
    await settle(200);
    // Alex got the heal: Alex resets its copy for Sam and renegotiates (an ICE restart) on the same connection.
    expect(offers(room).length).toBe(1);
    await settle(STEP_WAIT_MS);
    look(true);
    expect(heals()).toEqual([1, 2]);
    await settle(STEP_WAIT_MS);
    const pc = pcOf(alex, 'b').id;
    look(true);
    // Sam answers Alex: the rebuild is an ask, and Alex makes the connection again.
    expect(room.sent.some((s) => s.from === 'b' && 'ask' in s.data)).toBe(true);
    await settle(500);
    expect(pcOf(alex, 'b').id).not.toBe(pc);
    expect(room.linked()).toBe(true);
    await settle(STEP_WAIT_MS);
    look(true);
    expect(room.repairing.get('b')!.has('a')).toBe(false);
    // Resting: more stalled looks do nothing for REST_MS[0].
    const count = room.sent.length;
    for (let i = 0; i < 5; i++) {
      await settle(5000);
      look(true);
    }
    expect(room.sent.length).toBe(count);
    expect(sam.repairStates()[0]).toMatchObject({ step: 0, runs: 1 });
  });

  it('a frame coming back ends the repair at once ("reconnecting the camera…" goes)', async () => {
    const { room, alex, sam } = await pair();
    await alex.setCam(true);
    await settle(100);
    const look = (stalled: boolean) => (sam as unknown as { runRepair(id: string, s: boolean, l: unknown): void }).runRepair('a', stalled, { stepRepair, freshRepair });
    look(true);
    look(true);
    expect(room.repairing.get('b')!.has('a')).toBe(true);
    look(false);
    expect(room.repairing.get('b')!.has('a')).toBe(false);
    expect(sam.repairStates()[0]).toMatchObject({ step: 0, runs: 0 });
  });

  it('camera off → on: every friend gets a fresh copy (pause forgotten) and the connection is renegotiated', async () => {
    const { room, alex, sam } = await pair();
    await alex.setCam(true);
    await settle(100);
    expect(await alex.labCamFreeze()).toBe(true);
    expect(alex.repairStates()[0]!.paused).toBe(true);
    const pc = pcOf(alex, 'b').id;
    await alex.setCam(false);
    room.sent.length = 0;
    await alex.setCam(true);
    await settle(200);
    expect(alex.repairStates()[0]!.paused).toBe(false);
    expect(room.sent.some((s) => s.from === 'a' && 'heal' in s.data)).toBe(true);
    expect(offers(room).length).toBe(1);
    expect(pcOf(alex, 'b').id).toBe(pc);
    expect(room.linked()).toBe(true);
    void sam;
  });

  it('the answerer turning its camera on asks the offerer to renegotiate (one offer, same connection)', async () => {
    const { room, alex, sam } = await pair();
    room.sent.length = 0;
    const pc = pcOf(sam, 'a').id;
    await sam.setCam(true);
    await settle(200);
    expect(room.sent.some((s) => s.from === 'b' && 'heal' in s.data)).toBe(true);
    expect(offers(room).map((s) => s.from)).toEqual(['a']);
    expect(pcOf(sam, 'a').id).toBe(pc);
    expect(room.linked()).toBe(true);
    void alex;
  });

  it('SEC8-10: a burst of heals from a friend resets my camera copy once, not each time', async () => {
    const { alex } = await pair();
    await alex.setCam(true);
    await settle(200);
    type Tr = { receiver: { track: { kind: string } }; sender: { replaceTrack: (t: unknown) => Promise<void> } };
    const sender = (pcOf(alex, 'b').getTransceivers() as Tr[]).find((t) => t.receiver.track.kind === 'video')!.sender;
    const replace = vi.spyOn(sender, 'replaceTrack');
    const c = (alex as unknown as { peers: Map<string, { c: string | null }> }).peers.get('b')!.c ?? undefined;
    for (let i = 0; i < 6; i++) await alex.receive('b', { heal: 2, ...(c ? { c } : {}) });
    await settle(50);
    // Level 2 = replaceTrack(null) then the track again: one reset is two calls.
    expect(replace.mock.calls.length).toBe(2);
    await settle(HEAL_DEBOUNCE_MS + 100);
    await alex.receive('b', { heal: 2, ...(c ? { c } : {}) });
    await settle(50);
    expect(replace.mock.calls.length).toBe(4);
  });

  it('a heal for another connection (an old c) is ignored', async () => {
    const { room, alex } = await pair();
    room.sent.length = 0;
    await alex.receive('b', { heal: 1, c: 'zzz' });
    await settle(50);
    expect(offers(room)).toEqual([]);
  });
});
