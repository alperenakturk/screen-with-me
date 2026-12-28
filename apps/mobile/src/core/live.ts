import { LIVE_MAX_VIEWERS, type ClientMessage, type LiveKind, type Member, type ServerMessage, type Signal } from '@swm/shared/protocol';
import type { RoomStore } from './room-store.ts';

/**
 * A shared screen in the room (card APP42), with the site's own engine (`shared/live-p2p.ts`), so app and browser see each
 * other's: one at a time, straight from phone to phone, at most four watch. Here is what the app decides around it: whose
 * can be watched, when it ends, and what happens while nobody looks at the app. Nothing here knows a phone; `LivePhone` does.
 */
export interface LiveEngine {
  readonly broadcasting: LiveKind | null;
  readonly isWatching: boolean;
  /** Fails with the code `ERR_DECLINED` where I said no to the phone. */
  start(kind: LiveKind): Promise<void>;
  stop(): void;
  watch(): void;
  stopWatching(): void;
  resume(): void;
  sync(members: Member[], myId: string | null): void;
  receive(from: string, data: Signal): Promise<void>;
}
/** What the engine needs from us. */
export interface LiveWires {
  signal(to: string, data: Signal): void;
  announce(on: boolean, kind?: LiveKind): void;
  watch(on: boolean): void;
  onStream(stream: MediaStream | null): void;
  onEnded(): void;
  /** They see mine from now on. */
  onSeen(id: string): void;
  onFailed(id: string): void;
}
export interface LivePhone {
  /** This phone can show its own screen. */
  canShare: boolean;
  engine(wires: LiveWires): Promise<LiveEngine>;
  /** What the screen needs to draw a picture. */
  address(stream: MediaStream): string;
  /** Does sound come with it? */
  sound(stream: MediaStream): boolean;
  /** 1 = as it comes, 0 = silent. */
  volume(stream: MediaStream, how: number): void;
  /** Its sound comes out of the loudspeaker, next to nobody's ear. */
  hear(on: boolean): void;
  /** Tells me who sees mine, wherever I am on this phone. Android sends a picture only when something moves on the screen: this does. */
  seen(name: string): void;
  /** Our clocks go on while I show something else on this phone. */
  show(on: boolean): void;
}

/** `over`: they ended it. `cut`: my own ended with the line. `share_failed`: it did not start. */
export type LiveProblem = 'full' | 'failed' | 'over' | 'busy' | 'host' | 'stopped' | 'cut' | 'share_failed';

export interface LiveState {
  /** Whose screen I could watch now. */
  who: string | null;
  /** What they show. On the website somebody can show a camera to the whole room as well. */
  what: LiveKind;
  /** So many watch it, or mine. */
  viewers: number;
  /** Do I watch? `coming`: no picture yet. */
  on: 'no' | 'coming' | 'yes';
  /** Whose I watch; kept while their line stumbles. */
  from: { id: string; name: string } | null;
  picture: string | null;
  /** `off`: I do not want to hear it. */
  sound: 'none' | 'on' | 'off';
  /** My own screen. */
  mine: 'no' | 'coming' | 'yes';
  /** May I show mine? `no`: this phone or this room has no such thing. */
  may: 'yes' | 'no' | 'busy' | 'host';
  /** `key` tells two of the same kind apart. */
  problem: { key: number; code: LiveProblem; name: string } | null;
}

export interface RoomLive {
  get(): LiveState;
  subscribe(listener: () => void): () => void;
  watch(): Promise<void>;
  /** I have seen enough. */
  stop(): void;
  mute(on: boolean): void;
  share(): Promise<void>;
  unshare(): void;
  /** The room said something; its state has heard it already. */
  message(message: ServerMessage): void;
  /** Nobody looks at the app. Watching stops, because pictures nobody sees cost data; my own screen goes on. */
  away(on: boolean): void;
  /** My screen is seen, or about to be: the line must stay open although nobody looks at the app. */
  holds(): boolean;
  close(): void;
}

/** A picture that has not come after this long will not. */
const PATIENCE_MS = 25_000;
const NOT: Pick<LiveState, 'on' | 'from' | 'picture' | 'sound'> = { on: 'no', from: null, picture: null, sound: 'none' };

export function createRoomLive({ store, send, phone }: { store: RoomStore; send(message: ClientMessage): boolean; phone: LivePhone }): RoomLive {
  let state: LiveState = { ...NOT, who: null, what: 'screen', viewers: 0, mine: 'no', may: 'no', problem: null };
  let engine: LiveEngine | null = null;
  let making: Promise<LiveEngine> | null = null;
  let offered = false;
  /** Who I was in the room when it last said so. */
  let seat: string | null = null;
  let count = 0;
  /** Each move on with every coming and going, so a slower one before it does not win. */
  let watched = 0;
  let shared = 0;
  /** I end it myself, so nothing is said about it. */
  let quiet = false;
  let hidden = false;
  /** I was watching when the app went out of sight. */
  let back = false;
  let closed = false;
  let stream: MediaStream | null = null;
  let patience: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  const change = (part: Partial<LiveState>) => {
    const next = { ...state, ...part };
    if ((Object.keys(next) as (keyof LiveState)[]).every((key) => next[key] === state[key])) return;
    state = next;
    for (const listener of [...listeners]) listener();
  };
  const problem = (code: LiveProblem, name = '') => ({ problem: { key: ++count, code, name } });

  /** The room as the engine may know it: whoever I blocked shows nothing and sees nothing. */
  const known = (): Member[] => {
    const { members, blocked } = store.get();
    return members.map((m) => { if (!blocked.includes(m.id)) return m; const { live: _, watching: __, ...rest } = m; return rest; });
  };
  const streamer = () => (offered ? known().find((m) => m.live && m.id !== store.get().me) : undefined);

  function look() {
    const { me, hostId, settings, blocked } = store.get();
    const now = known();
    const who = streamer();
    const busy = offered && store.get().members.some((m) => m.live && m.id !== me);
    change({
      who: who?.id ?? null,
      what: who?.live ?? state.what,
      viewers: now.filter((m) => m.watching).length,
      may: !offered || !phone.canShare ? 'no' : settings.liveHostOnly && hostId !== me ? 'host' : busy ? 'busy' : 'yes',
    });
    if (state.from && blocked.includes(state.from.id)) return over();
    engine?.sync(now, me);
  }

  const wires: LiveWires = {
    signal: (to, data) => void send({ t: 'live-signal', to, data }),
    announce: (on, kind) => void send(on && kind ? { t: 'live', on, kind } : { t: 'live', on: false }),
    watch: (on) => void send({ t: 'live-watch', on }),
    onStream(next) {
      if (!next) { if (!quiet) over('over'); return; }
      if (state.on === 'no') return;
      clearTimeout(patience);
      stream = next;
      const off = state.sound === 'off';
      phone.volume(next, off ? 0 : 1);
      change({ on: 'yes', picture: phone.address(next), sound: !phone.sound(next) ? 'none' : off ? 'off' : 'on' });
    },
    onEnded: () => unshare(),
    onSeen(id) {
      const who = state.mine === 'yes' ? known().find((m) => m.id === id) : undefined;
      if (who) phone.seen(who.name);
    },
    onFailed: () => { if (state.on === 'coming') over('failed'); },
  };
  const load = () => (making ??= phone.engine(wires).then((made) => (engine = made), (why) => { making = null; throw why; }));

  /** No more watching. `why`: it was not me who wanted that. */
  function over(why?: LiveProblem) {
    if (state.on === 'no') return;
    const name = state.from?.name;
    watched++;
    clearTimeout(patience);
    stream = null;
    quiet = true;
    engine?.stopWatching();
    quiet = false;
    phone.hear(false);
    change({ ...NOT, ...(why ? problem(why, name) : {}) });
  }

  async function watch() {
    if (state.on !== 'no' || state.mine !== 'no' || hidden || closed) return;
    const who = streamer();
    if (!who) return;
    if (state.viewers >= LIVE_MAX_VIEWERS) return change(problem('full'));
    const mine = ++watched;
    phone.hear(true);
    change({ on: 'coming', from: { id: who.id, name: who.name }, problem: null });
    patience = setTimeout(() => over('failed'), PATIENCE_MS);
    try {
      const made = await load();
      if (mine !== watched) return;
      made.sync(known(), store.get().me);
      made.watch();
    } catch { if (mine === watched) over('failed'); }
  }
  /** Back in the app, or in another seat: what I watched is asked for again, if it is still there. */
  function again() {
    if (!back || hidden) return;
    back = false;
    void watch();
  }

  function unshare(why?: LiveProblem) {
    if (state.mine === 'no') return;
    shared++;
    engine?.stop();
    phone.show(false);
    change({ mine: 'no', ...(why ? problem(why) : {}) });
  }

  async function share() {
    if (state.may === 'no' || state.mine !== 'no' || closed) return;
    if (state.may !== 'yes') return change(problem(state.may));
    over();
    const mine = ++shared;
    phone.show(true);
    change({ mine: 'coming', problem: null });
    let made: LiveEngine | null = null;
    try {
      made = await load();
      if (mine !== shared) return;
      await made.start('screen');
      if (mine !== shared) return made.stop();
      change({ mine: 'yes' });
      look();
    } catch (why) {
      if (mine === shared) unshare((why as { code?: unknown } | null)?.code === 'ERR_DECLINED' ? undefined : 'share_failed');
    }
  }

  const unwatch = store.subscribe(look);

  return {
    get: () => state,
    subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); },
    watch,
    stop() { back = false; over(); },
    mute(on) {
      if (!stream || state.sound === 'none') return;
      phone.volume(stream, on ? 0 : 1);
      change({ sound: on ? 'off' : 'on' });
    },
    share,
    unshare: () => unshare(),
    message(message) {
      switch (message.t) {
        case 'welcome': {
          offered = message.voice === true;
          const same = seat === message.you;
          seat = message.you;
          if (engine && same && (engine.isWatching || engine.broadcasting)) engine.resume();
          else if (state.on !== 'no') { back = true; over(); }
          if (!same && state.mine === 'yes') unshare('cut');
          look();
          return again();
        }
        case 'live-signal':
          if (!store.get().blocked.includes(message.from)) void engine?.receive(message.from, message.data).catch(() => {});
          return;
        case 'error':
          if (message.code === 'live_full') over('full');
          else if (message.code === 'live_busy') unshare('busy');
          else if (message.code === 'live_host') unshare('host');
          else if (message.code === 'live_stopped') unshare('stopped');
          else if (store.get().place === 'ended') { over(); unshare(); }
      }
    },
    away(on) {
      hidden = on;
      if (on && state.on !== 'no') { back = true; over(); }
      // With a new line the room says first who is here ("welcome").
      else if (!on && store.get().link === 'open') again();
    },
    holds: () => state.mine !== 'no',
    close() {
      closed = true;
      over();
      unshare();
      unwatch();
      listeners.clear();
    },
  };
}
