import { freshIds, type FeedInfo, type FeedKind, type FeedSource } from '@swm/shared/feed';
import type { ClientMessage, Media, QueueItem } from '@swm/shared/protocol';
import type { SearchAnswer } from '@swm/shared/youtube-search';
import type { RoomState } from './room-store.ts';

/**
 * A row of videos that never ends: the room says what it follows (`RoomState.feed`), and the phone or tab of one person
 * (`by`) keeps the queue filled. The same rules as on the site (apps/web/src/ui/shorts-feed.ts), because both take turns
 * in one room: who runs it may leave, and somebody else goes on.
 * One difference: a row started while a film plays fills the queue behind it at once, so whoever picked it sees that it works.
 */
export const LOW: Record<FeedKind, number> = { shorts: 3, videos: 2 };
/** Added at a time; the rest of the page waits. */
const ROUND: Record<FeedKind, number> = { shorts: 8, videos: 3 };
/** So many pages in a row with nothing new are the end: each one costs a call. */
const EMPTY_MAX = 3;
/** The server takes about four commands a second from one person. */
const STEP_MS = 300;
/** Until what was sent last stands in the queue, it only looks short. */
const ARRIVE_MS = 2000;
const AGAIN_MS = 30_000;
const NEXT_PAGE_MS = 500;
/** So long another try to take it over waits for the room's answer. */
const CLAIM_MS = 3000;

export type FeedEnd = 'feed_end' | 'feed_quota' | 'feed_off';
export interface FeedOptions {
  room(): RoomState;
  /** The app is out of sight, or this room is over. */
  asleep(): boolean;
  send(message: ClientMessage): boolean;
  ask(source: FeedSource, kind: FeedKind, page: string | null): Promise<SearchAnswer>;
  /** It ended by itself, here is why. */
  ended(why: FeedEnd): void;
}
export interface Feed {
  /** Starts a row for the room, or changes the one that runs. `false`: I may not, or there is no line. */
  start(label: string, source: FeedSource, kind?: FeedKind): boolean;
  /** Nothing new for now, or on with the same. Whoever may add may do this, whoever started it. */
  pause(on: boolean): boolean;
  stop(): boolean;
}
export interface FeedRunner extends Feed {
  /** After every change in the room. */
  look(): void;
  /** What the room has played, as asked for. */
  played(ids: readonly string[]): void;
  /** Lets go of everything, for example because the line is new. */
  rest(): void;
}

/** What the one who runs it knows. */
interface Run {
  key: string;
  /** What the room has played before; `null`: it was asked, and has not said yet. */
  played: ReadonlySet<string> | null;
  /** What I have found or seen in the room since. */
  found: Set<string>;
  /** Of the last page, not added yet. */
  rest: string[];
  page: string | null;
  last: boolean;
  empty: number;
  loading: boolean;
  /** Not before then. */
  after: number;
  over: boolean;
}

const keyOf = ({ kind, label, source }: FeedInfo) => JSON.stringify([kind, label, source]);
const idOf = (item: QueueItem | null | undefined) => (item?.media.kind === 'youtube' ? item.media.id : '');

type Rights = Pick<RoomState, 'settings' | 'hostId' | 'me'>;
/** May this phone add to the queue? */
export const mayAdd = ({ settings, hostId, me }: Rights) => settings.lockQueue !== true || (me !== null && hostId === me);
/** May it start a row, change it or stop it? */
export const mayFeed = (room: Rights) => mayAdd(room) && (room.settings.feedHostOnly !== true || room.hostId === room.me);

export function createFeedRunner({ room, asleep, send, ask, ended }: FeedOptions): FeedRunner {
  let run: Run | null = null;
  /** Goes out one by one. */
  let out: ClientMessage[] = [];
  let step: ReturnType<typeof setTimeout> | undefined;
  let again: ReturnType<typeof setTimeout> | undefined;
  let claimed = -Infinity;

  function drip() {
    if (step !== undefined) return;
    const message = out.shift();
    if (!message) return;
    send(message);
    step = setTimeout(() => { step = undefined; drip(); }, STEP_MS);
  }
  /** What was still to be added is no longer wanted; what is to go still goes. */
  function forget() {
    run = null;
    clearTimeout(again);
    out = out.filter((m) => m.t !== 'enqueue');
  }
  function lookAt(time: number) {
    clearTimeout(again);
    again = setTimeout(look, Math.max(0, time - Date.now()) + 20);
  }
  function add(mine: Run, kind: FeedKind, ids: string[]) {
    const now = ids.slice(0, ROUND[kind]);
    mine.rest = ids.slice(ROUND[kind]);
    out.push(...now.map((id): ClientMessage => ({ t: 'enqueue', media: { kind: 'youtube', id, ...(kind === 'shorts' ? { short: true } : {}) } satisfies Media, feed: true })));
    mine.after = Date.now() + out.length * STEP_MS + ARRIVE_MS;
    drip();
    lookAt(mine.after);
  }
  function end(mine: Run, why: FeedEnd) {
    // The room may not let me stop it; then it is over for me all the same.
    mine.over = true;
    send({ t: 'feed', feed: null });
    ended(why);
  }

  function look() {
    const state = room();
    const { feed, me } = state;
    if (asleep() || !feed || feed.paused || me === null || state.place !== 'in') return forget();
    if (feed.by !== me) {
      forget();
      // Whoever ran it has left: the first one who is here goes on with it.
      const here = state.members.filter((m) => !m.away).map((m) => m.id).sort();
      if (state.members.some((m) => m.id === feed.by) || here[0] !== me || !mayAdd(state) || Date.now() - claimed < CLAIM_MS) return;
      claimed = Date.now();
      send({ t: 'feed', feed: { kind: feed.kind, label: feed.label, source: feed.source, paused: false } });
      return;
    }
    if (run?.key !== keyOf(feed)) {
      forget();
      const { source } = feed;
      run = { key: keyOf(feed), played: null, found: new Set(source.kind === 'like' || source.kind === 'chanOf' ? [source.id] : []), rest: [], page: null, last: false, empty: 0, loading: false, after: 0, over: false };
      send({ t: 'feed-played' });
    }
    const mine = run!;
    const inRoom = new Set([...state.queue.map(idOf), idOf(state.playback?.item)]);
    // What the room plays from now on is not in the list it gave me.
    for (const id of inRoom) mine.found.add(id);
    if (!mine.played || mine.loading || mine.over) return;
    if (Date.now() < mine.after) return lookAt(mine.after);
    if (state.queue.length >= LOW[feed.kind] || !mayAdd(state)) return;
    const known = mine.rest.filter((id) => !inRoom.has(id));
    if (known.length) return add(mine, feed.kind, known);
    if (mine.last) return end(mine, 'feed_end');
    void fetch(mine, feed);
  }

  async function fetch(mine: Run, { source, kind }: FeedInfo) {
    mine.loading = true;
    const answer = await ask(source, kind, mine.page).catch((): SearchAnswer => ({ error: 'failed' }));
    mine.loading = false;
    if (run !== mine) return;
    if ('error' in answer) {
      if (answer.error === 'quota' || answer.error === 'off') return end(mine, answer.error === 'quota' ? 'feed_quota' : 'feed_off');
      mine.after = Date.now() + AGAIN_MS;
      return lookAt(mine.after);
    }
    const fresh = freshIds(answer.items.map((item) => item.id), new Set([...mine.played!, ...mine.found]));
    // A day's collection is the same for every room; each one plays it in its own order.
    if (source.kind === 'pool' || ((source.kind === 'channel' || source.kind === 'chanOf') && source.order === 'random')) shuffle(fresh);
    for (const id of fresh) mine.found.add(id);
    mine.page = answer.next ?? null;
    mine.last = mine.page === null;
    if (fresh.length) {
      mine.empty = 0;
      return add(mine, kind, fresh);
    }
    if (mine.last || ++mine.empty >= EMPTY_MAX) return end(mine, 'feed_end');
    mine.after = Date.now() + NEXT_PAGE_MS;
    lookAt(mine.after);
  }

  return {
    look,
    played(ids) {
      if (run) run.played = new Set(ids);
      look();
    },
    rest() {
      forget();
      out = [];
      clearTimeout(step);
      step = undefined;
    },
    pause(paused) {
      const { feed, ...state } = room();
      return feed !== null && mayAdd(state) && send({ t: 'feed', feed: { kind: feed.kind, label: feed.label, source: feed.source, paused } });
    },
    start(label, source, kind = 'shorts') {
      const state = room();
      if (!mayFeed(state) || !send({ t: 'feed', feed: { kind, label, source, paused: false } })) return false;
      forget();
      // What the row before has queued goes again; what plays now stays.
      out = state.queue.filter((item) => item.feed).map(({ id }) => ({ t: 'dequeue', id }));
      drip();
      return true;
    },
    stop: () => mayFeed(room()) && send({ t: 'feed', feed: null }),
  };
}

function shuffle(list: string[]): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
}
