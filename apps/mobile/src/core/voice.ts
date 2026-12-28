import { personOf, type ClientMessage, type Member, type ServerMessage, type Signal } from '@swm/shared/protocol';
import { SpeechDetector } from '@swm/shared/speech-detector';
import type { RoomStore } from './room-store.ts';

/**
 * Talking in the room (card APP37). The voices go straight from phone to phone with the site's own engine
 * (`shared/voice-p2p.ts`), so app and browser hear each other. Here is what the app decides around it: when the phone is
 * asked for its microphone, who is heard and how loud, who talks. Nothing here knows a phone; `VoicePhone` is that part.
 */
export interface VoiceEngine {
  readonly active: boolean;
  readonly micEnabled: boolean;
  join(mic?: boolean, listen?: boolean): Promise<void>;
  setMic(on: boolean): void;
  leave(): void;
  resume(): void;
  sync(members: Member[], myId: string | null): void;
  receive(from: string, data: Signal): Promise<void>;
  levels(): Map<string, number>;
}
/** What the engine needs from us. */
export interface Wires {
  signal(to: string, data: Signal): void;
  announce(on: boolean, mic?: boolean): void;
  onRemote(id: string, stream: MediaStream | null): void;
  onFailed(id: string): void;
}
export interface VoicePhone {
  /** May the app use the microphone? The phone asks the first time. `never`: only its settings can change that now. */
  allow(): Promise<'yes' | 'no' | 'never'>;
  engine(wires: Wires): Promise<VoiceEngine>;
  /** 1 = as it comes, 0 = silent. */
  volume(stream: MediaStream, how: number): void;
  /** How loud I am right now, 0 to 1. */
  mine(): number;
  /** The loudspeaker for talking, and nothing falls asleep while the phone is locked. */
  begin(mic: boolean): void;
  end(): void;
}

/** `no` / `never`: the phone does not let us use the microphone. `full`: eight are in. `off`: the room has none right now. `failed`: it did not start. */
export type VoiceProblem = 'no' | 'never' | 'full' | 'off' | 'failed';

export interface VoiceState {
  /** This room has voice. */
  offered: boolean;
  on: 'no' | 'coming' | 'yes';
  /** `none`: I only listen. */
  mic: 'on' | 'off' | 'none';
  /** Who talks now; whoever began first stands first and keeps the light. */
  talking: readonly string[];
  /** Friends in voice this phone found no way to. */
  unreached: readonly string[];
  /** `key` tells two of the same kind apart. */
  problem: { key: number; code: VoiceProblem } | null;
  /** How loud I want whom (`personOf`); whoever is not in it is as loud as they come. */
  volumes: ReadonlyMap<string, number>;
}

export interface RoomVoice {
  get(): VoiceState;
  subscribe(listener: () => void): () => void;
  /** Goes in, with the microphone or only to listen. */
  join(talk: boolean): Promise<void>;
  /** Opens or closes my microphone; whoever only listened is asked for it now. */
  mic(on: boolean): Promise<void>;
  leave(): void;
  volume(who: Member, how: number): void;
  volumeOf(who: Member): number;
  /** The room said something; its state has heard it already. */
  message(message: ServerMessage): void;
  /** Nobody looks at the app: nobody needs to see who talks. The voices go on. */
  away(on: boolean): void;
  close(): void;
}

/** So often we look who talks. */
const LOOK_MS = 250;
/** Two loud looks within a moment are a word, one is a click; between two words nobody loses the light. */
const SPEECH = { threshold: 0.02, minLoud: 2, window: 800, hold: 1000 };

const START: VoiceState = { offered: false, on: 'no', mic: 'none', talking: [], unreached: [], problem: null, volumes: new Map() };
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((one, i) => one === b[i]);

export function createRoomVoice({ store, send, phone }: { store: RoomStore; send(message: ClientMessage): boolean; phone: VoicePhone }): RoomVoice {
  let state = START;
  let engine: VoiceEngine | null = null;
  /** Moves on with every coming and going: a slower one before it must not win. */
  let turn = 0;
  let count = 0;
  /** Who I was in the room when the engine went in. */
  let seat: string | null = null;
  /** What the phone was told to stay awake for; it is told once, because out of sight Android lets nobody begin. */
  let awake: 'talk' | 'listen' | null = null;
  /** One way in at a time: two at once would open two microphones. */
  let entering: Promise<void> = Promise.resolve();
  let hidden = false;
  let looking: ReturnType<typeof setInterval> | undefined;
  let speech = new SpeechDetector(SPEECH);
  const streams = new Map<string, MediaStream>();
  const listeners = new Set<() => void>();

  const change = (part: Partial<VoiceState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };
  const problem = (code: VoiceProblem) => ({ problem: { key: ++count, code } });

  function begin(talk: boolean) {
    const now = talk ? 'talk' : 'listen';
    if (awake !== now) phone.begin(talk);
    awake = now;
  }
  function rest() { if (awake) phone.end(); awake = null; }

  const isBlocked = (id: string) => store.get().blocked.includes(id);
  const volumeOf = (who: Member) => state.volumes.get(personOf(who)) ?? 1;
  function loud(id: string) {
    const stream = streams.get(id);
    const who = store.get().members.find((m) => m.id === id);
    if (stream) phone.volume(stream, isBlocked(id) ? 0 : who ? volumeOf(who) : 1);
  }

  /** The engine hears who is in voice. Somebody I blocked is not, as far as it knows: it lets go of them within seconds. */
  function sync() {
    const { members, me, blocked } = store.get();
    // With another seat everything is made anew first ("welcome").
    if (!engine?.active || me !== seat) return;
    engine.sync(members.map((m) => { if (!blocked.includes(m.id)) return m; const { voice: _, ...rest } = m; return rest; }), me);
    const gone = state.unreached.filter((id) => members.some((m) => m.id === id && m.voice));
    if (!same(gone, state.unreached)) change({ unreached: gone });
  }

  function look() {
    const now = Date.now();
    const { members, me } = store.get();
    const levels = new Map(engine?.levels());
    if (me !== null) levels.set(me, state.mic === 'on' ? phone.mine() : 0);
    const talking = new Set<string>();
    for (const [id, level] of levels) {
      const open = id === me ? state.mic === 'on' : members.some((m) => m.id === id && m.voice?.mic) && !isBlocked(id);
      if (!open) { speech.forget(id); continue; }
      speech.push(id, level, now);
      if (speech.talking(id, now)) talking.add(id);
    }
    const next = [...state.talking.filter((id) => talking.delete(id)), ...talking];
    if (!same(next, state.talking)) change({ talking: next });
  }
  function watch() {
    clearInterval(looking);
    looking = state.on === 'yes' && !hidden ? setInterval(look, LOOK_MS) : undefined;
  }

  const wires: Wires = {
    signal: (to, data) => void send({ t: 'signal', to, data }),
    announce: (on, mic) => void send(on ? { t: 'voice', on, mic: mic === true } : { t: 'voice', on }),
    onRemote(id, stream) {
      if (stream) streams.set(id, stream); else streams.delete(id);
      loud(id);
    },
    onFailed: (id) => { if (!state.unreached.includes(id)) change({ unreached: [...state.unreached, id] }); },
  };

  /** Out, and everything of it is gone. `why`: it was not me who wanted that. */
  function out(why?: VoiceProblem) {
    turn++;
    const was = state.on;
    engine?.leave();
    streams.clear();
    speech = new SpeechDetector(SPEECH);
    if (was !== 'no' || why) change({ on: 'no', mic: 'none', talking: [], unreached: [], ...(why ? problem(why) : {}) });
    watch();
    rest();
  }

  /** The phone has said yes, or is not asked: only the engine is left. */
  function enter(talk: boolean, mic: boolean): Promise<void> {
    const mine = ++turn;
    begin(talk);
    return (entering = entering.then(() => start(mine, talk, mic)));
  }
  async function start(mine: number, talk: boolean, mic: boolean) {
    if (mine !== turn) return;
    try {
      engine ??= await phone.engine(wires);
      if (mine !== turn) return;
      seat = store.get().me;
      await engine.join(mic, !talk);
      // I have left while the microphone started.
      if (mine !== turn) return engine.leave();
      change({ on: 'yes', mic: !talk ? 'none' : engine.micEnabled ? 'on' : 'off', problem: null });
      sync();
      watch();
    } catch {
      if (mine === turn) out('failed');
    }
  }

  async function join(talk: boolean) {
    if (!state.offered || state.on !== 'no') return;
    const mine = ++turn;
    change({ on: 'coming', problem: null });
    if (talk) {
      const said = await phone.allow().catch(() => 'no' as const);
      if (mine !== turn) return;
      if (said !== 'yes') return out(said);
    }
    await enter(talk, talk);
  }

  const unwatch = store.subscribe(() => {
    if (state.on === 'no') return;
    for (const id of streams.keys()) if (isBlocked(id)) loud(id);
    sync();
  });

  return {
    get: () => state,
    subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); },
    join,
    async mic(on) {
      if (state.on !== 'yes' || !engine) return;
      if (state.mic !== 'none') {
        engine.setMic(on);
        return change({ mic: on ? 'on' : 'off' });
      }
      if (!on) return;
      const mine = turn;
      const said = await phone.allow().catch(() => 'no' as const);
      if (mine !== turn) return;
      if (said !== 'yes') return change(problem(said));
      engine.leave();
      await enter(true, true);
    },
    leave: () => out(),
    volume(who, how) {
      change({ volumes: new Map([...state.volumes, [personOf(who), how]]) });
      for (const m of store.get().members) if (personOf(m) === personOf(who)) loud(m.id);
    },
    volumeOf,
    message(message) {
      switch (message.t) {
        case 'welcome': {
          const offered = message.voice === true && message.voiceMode !== 'sfu';
          if (offered !== state.offered) change({ offered });
          if (state.on !== 'yes' || !engine) return;
          if (!offered) return out('off');
          // The room gave me my seat back: the ways to my friends still stand, only the room must hear again that I talk.
          if (seat === message.you) { engine.resume(); return sync(); }
          const { mic } = state;
          engine.leave();
          void enter(mic !== 'none', mic === 'on');
          return;
        }
        case 'signal':
          if (!isBlocked(message.from)) void engine?.receive(message.from, message.data).catch(() => {});
          return;
        case 'error':
          if (message.code === 'voice_full') out('full');
          else if (message.code === 'voice_unavailable') out('off');
          else if (store.get().place === 'ended') out();
      }
    },
    away(on) { hidden = on; watch(); },
    close() {
      out();
      unwatch();
      listeners.clear();
    },
  };
}
