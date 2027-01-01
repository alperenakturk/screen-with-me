import { RoomConnection, type RoomConnectionOptions } from '@swm/shared/connection';
import { ServerClock } from '@swm/shared/clock';
import {
  AWAY_CLOSE_CODE, cleanChatText, expectedPosition, fitRate, isShortMedia, LEFT_CLOSE_CODE,
  type Avatar, type ClientMessage, type PlaybackState, type Reaction as Emoji, type ServerMessage,
} from '@swm/shared/protocol';
import { SyncEngine } from '@swm/shared/sync-engine';
import { createBridge, type Bridge, type PlayerView } from '../player/bridge.ts';
import type { PlayerMessage } from '../player/messages.ts';
import type { RoomBlocks } from '@swm/shared/blocks';
import type { Film } from '../player/film-page.ts';
import { reactOf } from './emojis.ts';
import { pageName, playableOf } from './playable.ts';
import { pour, type Pourable } from './pour.ts';
import { createRoomStore, type RoomStore, type Way } from './room-store.ts';
import { createFeedRunner, type Feed, type FeedOptions } from './shorts-feed.ts';
import type { RoomLive } from './live.ts';
import type { RoomVoice } from './voice.ts';

/** The part of `RoomConnection` the session uses, so a test can play the server. */
export type Line = Pick<RoomConnection, 'connect' | 'close' | 'reconnect' | 'send' | 'setAway' | 'setIdentity'>;

export interface RoomSessionOptions {
  origin: string;
  roomId: string;
  name: string;
  avatar: Avatar;
  /** This phone's id for this room (identity.ts). Never shown, never logged. */
  cid: string;
  /** Who I was here before the app was closed: with it the room gives me my seat back. */
  prev?: string;
  /** I have just made this room: the name it gets. It is saved at once. */
  create?: string;
  /** Whom this phone leaves out in this room. */
  blocks?: RoomBlocks;
  /** Does this phone show the emojis others send? */
  flying?(): boolean;
  /** Does the film get quieter here while somebody talks? */
  quieter?(): boolean;
  /** Who I am in the room now, to be kept for the next start. */
  onSeat(memberId: string): void;
  /** Asks for more videos of the row that keeps the queue filled. */
  feed?: FeedOptions['ask'];
  /** Talking in the room, where this phone can. While somebody does, the line stays open although the phone is locked. */
  voice?(room: { store: RoomStore; send(message: ClientMessage): boolean }): RoomVoice;
  /** Shared screens, where this phone can. While others see mine, the line stays open as well. */
  live?(room: { store: RoomStore; send(message: ClientMessage): boolean }): RoomLive;
  connect?(options: RoomConnectionOptions): Line;
}

/** Being in one room: the line to it, its clock, its state and the engine that keeps the player with the others. */
export interface RoomSession {
  store: RoomStore;
  engine: SyncEngine;
  /** `null`: this phone, or this version, has no voice. */
  voice: RoomVoice | null;
  /** The same for a shared screen. */
  live: RoomLive | null;
  send(message: ClientMessage): boolean;
  /** The video to put up first and its second; later ones the session asks for itself, as long as the same page can show them. `film`: it is not YouTube's. `null`: nothing this phone can play. */
  first(): { videoId: string; start: number; film: Film | null } | null;
  /** The player's page is on the screen with this video (`null`: it is gone). */
  view(view: PlayerView, videoId: string, start: number): void;
  view(view: null): void;
  message(message: PlayerMessage): void;
  /** A finger went down on the player: a pause right after somebody's jump may be this person's. */
  touched(): void;
  /** "Play for everyone". */
  play(): void;
  /** An invitation is on its way: the next video waits for the friend. */
  invited(): void;
  /** Yes or no to a card of "Pick together"; it can be changed. `false`: nothing was sent. */
  answer(card: number, yes: boolean): boolean;
  /** On, for everyone. The video here stops at once; without an answer from the room it soon plays on. `false`: nothing was sent. */
  next(): boolean;
  /** Back. The room says nothing where there is nothing to go back to: unless I am `sure`, the video plays on until it answers. */
  prev(sure: boolean): boolean;
  /** For a video that plays somewhere else: pause for everyone, and the second it is at. */
  pause(): void;
  position(): number;
  /** To this second, for everybody. */
  jump(second: number): void;
  /** Everybody to where my own video is ("Sync everyone to me"). `false`: no video runs here to go by. */
  gather(): boolean;
  /** Takes the video off this phone; the room goes on. It is back with `joinVideo`, with a video I put on, or when nothing is on any more. */
  leaveVideo(): void;
  joinVideo(): void;
  /** So fast for everybody, or as near to it as the video allows. */
  speed(rate: number): void;
  /** An emoji for the whole room. Too soon after my last one it stays here, and the answer is how many seconds the host wants between two; else 0. */
  react(emoji: string): number;
  /** For the diagnostics page: the room's clock against this phone's (ms), and what YouTube's page said last. */
  facts(): { offset: number; rtt: number | null; player: number | null; report: Bridge['last'] };
  /** The videos I voted for since I came in: the server tells how many votes there are, never whose. */
  voted(): ReadonlySet<string>;
  /** The row that keeps the queue filled with Shorts. */
  feed: Feed;
  /** Many videos in one go, one after the other; it goes on when the sheet is closed and ends when I leave. */
  pour(videos: readonly Pourable[], how: 'load' | 'enqueue'): void;
  /** Votes, or takes my vote back; what I voted for then. */
  vote(id: string): ReadonlySet<string>;
  /** YouTube's page did not come up, or broke: `player.problem` says so and the page goes. */
  failed(): void;
  /** "Try again" after a problem with the video. */
  again(): void;
  /** Another name or face from now on, also after the line was away. */
  rename(name: string, avatar: Avatar): void;
  /** The app went out of sight, or is back. */
  away(on: boolean): void;
  /** The phone's own picture chooser lies over the app. That is out of sight too, but whoever chooses comes back with something for the room. */
  choosing(on: boolean): void;
  /** "Try again" while there is no line to the room. */
  retry(): void;
  leave(): void;
}

const BUSY_TRIES = 5;
const BUSY_MS = 2000;
const BUSY_SPREAD_MS = 1000;
/** So often a video that does not start is asked for again before we say so. */
const OPEN_TRIES = 2;
/** So long the room may take to say what comes after "next" or "back". */
const MOVE_MS = 2500;
/** Where there may be nothing before this one: so long after the answer should have come, nothing will. */
const UNSURE_MS = 1000;
/** A page that broke while nobody looked may say so only now. */
const BACK_MS = 3000;
/** So long the line waits for somebody who chooses a picture. */
const CHOOSE_MS = 120_000;
/** YouTube's numbers for: no such video, gone or private, and not allowed outside YouTube. */
const REFUSED = [2, 100, 101, 150];

export function createRoomSession(options: RoomSessionOptions): RoomSession {
  const clock = new ServerClock();
  const store = createRoomStore(() => clock.now(), options.blocks, options.flying);
  const voice = options.voice?.({ store, send: (message) => line.send(message) }) ?? null;
  const live = options.live?.({ store, send: (message) => line.send(message) }) ?? null;
  /** Something of mine goes on while nobody looks at the app. */
  const busyHere = () => chooser !== undefined || (voice !== null && voice.get().on !== 'no') || live?.holds() === true;
  /** Runs while the picture chooser is open. */
  let chooser: ReturnType<typeof setTimeout> | undefined;
  const rest = () => { if (hidden && !gone && !busyHere()) line.close(AWAY_CLOSE_CODE); };
  let { create } = options;
  /** Which page is on the screen (playable.ts). */
  let page: string | null = null;
  let voted: ReadonlySet<string> = new Set();
  let reactedAt = -Infinity;
  /** Lists still on their way into the queue. */
  const pouring: (() => void)[] = [];
  let hidden = false;
  let gone = false;
  /** The item the page shows, or was asked to show. */
  let shown: string | null = null;
  /** The page has it; the engine may have the player. */
  let ready = false;
  /** The page was told to start it as soon as it is there. */
  let starts = false;
  let attached = false;
  let tries = 0;
  /** When the state we follow was made (server time). */
  let followed = 0;
  /** The page broke while the app was out of sight; when it is back there comes a new one. */
  let broken = false;
  let backAt = -Infinity;
  /** What I said and the room has not shown yet. */
  let pending: { text: string; to: string | null; picture: boolean; on: number }[] = [];
  /** Which line it is, counted: what I say on a new one before the room has answered is on its way, not lost. */
  let lines = 0;
  /** I moved the room, and the video here stands until it has answered. */
  let stands = false;
  let moveTimer: ReturnType<typeof setTimeout> | undefined;
  let busy = 0;
  let busyTimer: ReturnType<typeof setTimeout> | undefined;

  const engine = new SyncEngine({
    clock,
    send: (message) => void line.send(message),
    fastStart: true,
    pastEnd: true,
    onAutoplayBlocked: () => store.player({ blocked: true }),
    onAutoplayCleared: () => store.player({ blocked: false }),
    onStuck: () => openAgain(),
    onEnded(itemId, past) {
      if (past) return void line.send({ t: 'next', from: itemId, end: true, past: true });
      const { playback, queue, settings } = store.get();
      const loop = settings.loop === true && playback?.item != null && isShortMedia(playback.item.media);
      if (settings.autoNext !== false || loop || queue.length === 0) line.send({ t: 'next', from: itemId, end: true });
      else store.player({ over: true });
    },
  });
  const bridge = createBridge({
    now: () => Date.now(),
    onOpened() { ready = true; detach(); settle(); },
    onLost: () => openAgain(),
    onShows: (shows) => { if (store.get().player.shows !== shows) store.player({ shows }); },
    onRefused: (code) => problem(REFUSED.includes(code) ? 'refused' : 'stuck'),
  });

  const feed = createFeedRunner({
    room: () => store.get(), asleep: () => gone || hidden, send: (message) => line.send(message),
    ask: options.feed ?? (() => Promise.resolve({ error: 'off' })), ended: (why) => store.tell(why),
  });

  // Not for my own words: a microphone that takes the film for my voice would turn it down and up without end.
  voice?.subscribe(() => { const { on, talking } = voice.get(); bridge.soft(on === 'yes' && talking.some((id) => id !== store.get().me) && options.quieter?.() === true); });

  function detach() { attached = false; engine.detach(); }
  /** Where the room is now. Without the server's clock a wrong phone clock could be hours off. */
  const at = (playback: PlaybackState) => Math.max(0, clock.synced ? expectedPosition(playback, clock.now()) : playback.position);

  function first() {
    const { playback } = store.get();
    const video = playableOf(playback?.item?.media);
    return video && { videoId: video.name, start: at(playback!), film: video.film };
  }

  /** Whoever's player gets there first asks for the next one; nobody did anything then. */
  function atEnd() {
    const { playback } = store.get();
    const length = ready ? bridge.getDuration() : 0;
    return playback !== null && length > 0 && at(playback) >= length - 1.5;
  }

  /** Brings page and engine to where the room is. Called after everything that may have changed one of them. */
  function settle() {
    const { playback, player } = store.get();
    const video = first();
    // A film the page here cannot show gets a page of its own; the screen puts it up.
    if (page === null || hidden || gone || !video || player.problem || player.left || stands || pageName(video.videoId) !== page) return detach();
    if (playback!.item!.id !== shown) {
      detach();
      shown = playback!.item!.id;
      ready = false;
      const wait = playback!.paused ? 0 : engine.holdLeft();
      starts = !playback!.paused;
      bridge.show(video.videoId, video.start, starts && wait === 0, wait);
    } else if (!ready && starts && playback!.paused) {
      starts = false;
      bridge.pause();
    } else if (ready && !attached) {
      attached = true;
      engine.attach(bridge);
    }
  }

  function move(way: Way, sure: boolean): boolean {
    const { playback, player } = store.get();
    const from = playback?.item?.id;
    if (gone || !from || player.moving || !line.send({ t: way, from })) return false;
    store.player({ moving: way });
    stands = sure;
    if (sure) {
      detach();
      bridge.pause();
    }
    moveTimer = setTimeout(stay, sure ? MOVE_MS : Math.min(MOVE_MS, UNSURE_MS + 2 * (clock.rtt ?? 0)));
    return true;
  }
  /** The room has answered, or will not. */
  function moved() {
    clearTimeout(moveTimer);
    stands = false;
    store.player({ moving: null });
  }
  /** It did not go along: the video here goes on where the room is. */
  function stay(refused = false) {
    const { moving } = store.get().player;
    if (!moving) return;
    // The room says nothing where there is nothing to go back to; it remembers fewer than this phone.
    if (moving === 'prev' && !refused) store.tell('first');
    moved();
    settle();
  }

  function openAgain() {
    if (++tries > OPEN_TRIES) return problem('stuck');
    shown = null;
    settle();
  }

  /** Another page in the place of a broken one, without a word: `first` says where it begins. */
  function newPage() {
    broken = false;
    page = null;
    ready = false;
    shown = null;
    detach();
    store.player({ page: store.get().player.page + 1 });
  }

  function problem(problem: 'refused' | 'stuck') {
    store.player({ problem, blocked: false });
    detach();
    bridge.pause();
    // Nobody waits for a video that will not come.
    line.send({ t: 'ready', ready: true });
  }

  function follow(state: PlaybackState) {
    const item = state.item?.id ?? null;
    if (item !== engine.getState()?.item?.id) {
      detach();
      tries = 0;
      store.player({ blocked: false, problem: null, over: false });
      moved();
    }
    // The same state once more (the line was away) starts nothing.
    if (!state.paused && state.updatedAt !== followed) store.player({ over: false });
    followed = state.updatedAt;
    engine.receive(state);
    settle();
  }

  /** The room refused what I did. Its state as of now, because the engine takes an older one for a late echo. */
  function undo() {
    const { playback } = store.get();
    if (!playback) return;
    const now = clock.now();
    engine.receive(clock.synced && playback.updatedAt <= now ? { ...playback, position: expectedPosition(playback, now), updatedAt: now } : playback);
  }

  function stop() {
    clearTimeout(busyTimer);
    feed.rest();
    moved();
    detach();
    bridge.pause();
  }

  /** What the room did not take. Words go back into the field; a picture is chosen again, so that is said. */
  function back(those: typeof pending) {
    if (those.some(({ picture }) => picture)) store.tell('picture_unsent');
    const text = those.map((one) => one.text).filter(Boolean).join(' ');
    if (text) store.unsent(text, those[0]!.to);
  }

  function onMessage(message: ServerMessage) {
    if (gone) return;
    const seat = store.get().me;
    const had = message.t === 'welcome' ? new Set(store.get().lines.map(({ id }) => id)) : null;
    store.receive(message, message.t === 'state' && message.action === 'next' && !store.get().player.moving && atEnd());
    voice?.message(message);
    live?.message(message);
    switch (message.t) {
      case 'welcome':
        busy = 0;
        feed.rest();
        options.onSeat(message.you);
        if (create !== undefined && message.owner && !message.settings?.saved) line.send({ t: 'settings', saved: true, name: create });
        create = undefined;
        {
          const before = engine.getState();
          follow(message.state);
          // It kept what I did while the line was down, as if the room had yet to answer. The room never heard of it.
          if (before && engine.getState() === before) undo();
        }
        {
          // The line died with something I had said on it: what the room does not know was not said.
          // Whether a private word arrived nobody can tell; it is not sent twice.
          const old = pending.filter(({ on }) => on !== lines);
          const lost = old.filter(({ text, to, picture }) => to === null && !message.chat.some((m) => (m.by.id === message.you || m.by.id === seat) && m.text === cleanChatText(text) && (!picture || (m.image !== undefined && !had?.has(m.id)))));
          if (old.some(({ to }) => to !== null)) store.tell('private_unsure');
          pending = pending.filter(({ on }) => on === lines);
          back(lost);
        }
        break;
      case 'chat':
        if (message.message.by.id === store.get().me) pending.shift();
        break;
      case 'state':
        if (!message.state.item || (message.by.id === store.get().me && message.state.item.id !== engine.getState()?.item?.id)) store.player({ left: false });
        follow(message.state);
        break;
      case 'feed-played':
        feed.played(message.ids);
        break;
      case 'error': {
        const secret = pending.find(({ to }) => to !== null);
        const no = message.code === 'rate_limited' ? pending[0] : message.code === 'private_gone' ? secret : undefined;
        if (no) { pending = pending.filter((one) => one !== no); back([no]); }
        if (message.code === 'not_host' || message.code === 'rate_limited') { undo(); stay(true); }
        if (message.code === 'join_busy') {
          line.close();
          if (++busy > BUSY_TRIES) store.receive({ t: 'error', code: 'room_full' });
          else busyTimer = setTimeout(() => line.connect(), BUSY_MS + Math.random() * BUSY_SPREAD_MS);
        }
        if (store.get().place === 'ended') { gone = true; stop(); line.close(); }
        break;
      }
    }
    feed.look();
  }

  const line = (options.connect ?? ((o) => new RoomConnection(o)))({
    serverUrl: options.origin, roomId: options.roomId, name: options.name, avatar: options.avatar, cid: options.cid, clock, onMessage,
    onStatus: (status) => { if (status === 'open') lines++; store.link(status); }, handover: false, ...(options.prev ? { prev: options.prev } : {}),
  });
  line.connect();
  // "Leave voice" on the locked phone, or my screen no longer shown: from then on I am away like everybody else.
  for (const part of [voice, live]) part?.subscribe(rest);

  return {
    store,
    engine,
    voice,
    live,
    send(message) {
      if (gone || !line.send(message)) return false;
      if (message.t === 'chat') pending.push({ text: message.text, to: message.to ?? null, picture: message.image !== undefined, on: lines });
      return true;
    },
    first,
    view(next: PlayerView | null, videoId: string = '', start: number = 0) {
      page = next && pageName(videoId);
      ready = false;
      detach();
      store.player({ shows: null });
      if (!next) {
        shown = null;
        bridge.view(null);
        // The engine may have said that I am still loading. Nobody waits for a page that is gone.
        if (!gone) line.send({ t: 'ready', ready: true });
        return;
      }
      bridge.view(next, videoId, start);
      // The room may have gone on while the page was being made.
      shown = first()?.videoId === videoId ? store.get().playback!.item!.id : null;
      settle();
    },
    touched: bridge.touched,
    message(message) {
      bridge.message(message);
      if (engine.hasStarted()) tries = 0;
    },
    play() {
      const { playback, finished } = store.get();
      if (gone || !playback?.item || !playback.paused) return;
      const length = bridge.getDuration();
      const over = finished || (length > 0 && playback.position >= length - 1);
      // The room first: everybody starts at the same moment, however long this phone needs to load.
      line.send({ t: 'play', position: over ? 0 : playback.position, at: clock.now() });
    },
    answer(card, yes) {
      const id = store.get().both?.round.id;
      if (gone || !id || !line.send({ t: 'both', op: 'say', id, card, yes })) return false;
      store.answered(id, card, yes);
      return true;
    },
    invited() {
      // A film time is a start of its own.
      if (!gone && store.get().settings.startsAt === undefined) line.send({ t: 'expect' });
    },
    pause() {
      const { playback } = store.get();
      if (!gone && playback?.item && !playback.paused) line.send({ t: 'pause', position: at(playback), at: clock.now() });
    },
    next: () => move('next', true),
    prev: (sure) => move('prev', sure),
    position() {
      const { playback } = store.get();
      return playback ? at(playback) : 0;
    },
    jump(second) {
      if (!gone && store.get().playback?.item) line.send({ t: 'seek', position: second, at: clock.now() });
    },
    gather() {
      if (gone || !attached) return false;
      engine.syncEveryoneToMe();
      return true;
    },
    leaveVideo() {
      if (gone || !store.get().playback?.item) return;
      // The engine lets go first: our own pause must never reach the room.
      detach();
      bridge.pause();
      store.player({ left: true, blocked: false, over: false });
    },
    joinVideo() {
      tries = 0;
      store.player({ left: false, problem: null });
      settle();
    },
    speed(wanted) {
      const { playback } = store.get();
      if (gone || !playback?.item) return;
      const rate = fitRate(playback.item.media, wanted);
      if (rate !== playback.rate) line.send({ t: 'rate', rate, position: at(playback), at: clock.now() });
    },
    react(emoji) {
      const gap = store.get().settings.reactionGap ?? 0;
      if (Date.now() - reactedAt < gap * 1000) return gap;
      if (!gone && line.send({ t: 'react', ...reactOf(emoji) })) reactedAt = Date.now();
      return 0;
    },
    facts: () => ({ offset: clock.offsetMs, rtt: clock.rtt, player: page ? bridge.getTime() : null, report: bridge.last }),
    feed,
    pour(videos, how) {
      if (!gone) pouring.push(pour(videos, how, (message) => line.send(message)));
    },
    voted: () => voted,
    vote(id) {
      const up = !voted.has(id);
      if (gone || !line.send({ t: 'vote', id, up })) return voted;
      voted = new Set(up ? [...voted, id] : [...voted].filter((one) => one !== id));
      return voted;
    },
    failed() {
      if (hidden) broken = true;
      else if (Date.now() - backAt < BACK_MS) newPage();
      else problem('stuck');
    },
    again() {
      tries = 0;
      shown = null;
      store.player({ problem: null });
      settle();
    },
    rename(name, avatar) {
      if (gone) return;
      line.setIdentity(name, avatar);
      line.send({ t: 'rename', name, avatar });
    },
    away(on) {
      if (gone || hidden === on) return;
      hidden = on;
      if (on) {
        // The engine lets go first: our own pause must never reach the room.
        stop();
        voice?.away(true);
        live?.away(true);
        line.setAway(true);
        if (!busyHere()) line.close(AWAY_CLOSE_CODE);
        return;
      }
      voice?.away(false);
      line.setAway(false);
      backAt = Date.now();
      if (broken) newPage();
      live?.away(false);
      if (store.get().link === 'closed') line.connect();
      else settle();
    },
    choosing(on) {
      clearTimeout(chooser);
      // What was chosen comes a moment before the app is seen again: not away yet.
      chooser = setTimeout(() => { chooser = undefined; rest(); }, on ? CHOOSE_MS : BACK_MS);
    },
    retry() {
      if (gone) return;
      clearTimeout(busyTimer);
      line.reconnect();
    },
    leave() {
      if (gone) return;
      gone = true;
      stop();
      for (const end of pouring) end();
      clearTimeout(chooser);
      live?.close();
      voice?.close();
      store.close();
      engine.destroy();
      bridge.destroy();
      line.close(LEFT_CLOSE_CODE);
    },
  };
}
