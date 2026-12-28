import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeedInfo } from '@swm/shared/feed';
import type { ClientMessage, Member, QueueItem } from '@swm/shared/protocol';
import type { SearchAnswer } from '@swm/shared/youtube-search';
import { createRoomStore, type RoomStore } from './room-store.ts';
import { createFeedRunner, type FeedRunner } from './shorts-feed.ts';

const alex: Member = { id: 'a', name: 'Alex' };
const sam: Member = { id: 's', name: 'Sam' };
const vid = (n: number) => `short-${String(n).padStart(5, '0')}`;
const page = (from: number, to: number, next?: string): SearchAnswer => ({
  items: Array.from({ length: to - from }, (_, i) => ({ id: vid(from + i), title: 't', channel: 'c', duration: 20, live: false, short: true })), ...(next ? { next } : {}),
});
const item = (id: string, video: string, feed = false): QueueItem => ({ id, title: null, by: 'Sam', media: { kind: 'youtube', id: video, short: true }, ...(feed ? { feed } : {}) });

let store: RoomStore;
let runner: FeedRunner;
let sent: ClientMessage[];
let ended: string[];
let ask: ReturnType<typeof vi.fn<(source: FeedInfo['source'], kind: FeedInfo['kind'], page: string | null) => Promise<SearchAnswer>>>;
let asleep: boolean;
let line: boolean;
let played: string[];
let count: number;
const kinds = () => sent.map((m) => m.t);
const queued = () => store.get().queue.map((i) => (i.media as { id: string }).id);
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const says = (...[m]: Parameters<RoomStore['receive']>) => { store.receive(m); runner.look(); };
const queue = (list: QueueItem[]) => says({ t: 'queue', queue: list, change: null });
const topic = { kind: 'pool', pool: 'animals' } as const;
const feed = (part: Partial<FeedInfo> = {}): FeedInfo => ({ kind: 'shorts', label: 'Animals', source: topic, paused: false, by: 'a', steers: 0, ...part });

/** The room's side: what it does with each message, a moment later. */
function room(message: ClientMessage) {
  if (message.t === 'feed') says({ t: 'feed', feed: message.feed && { ...message.feed, by: 'a', steers: 0 } });
  if (message.t === 'feed-played') runner.played(played);
  if (message.t === 'enqueue') queue([...store.get().queue, item(`q${++count}`, (message.media as { id: string }).id, message.feed)]);
  if (message.t === 'dequeue') queue(store.get().queue.filter((i) => i.id !== message.id));
}
function welcome(extra: object = {}) {
  says({ t: 'welcome', you: 'a', state: { item: item('i1', vid(99)), paused: false, position: 0, rate: 1, updatedAt: 0 }, queue: [], members: [alex, sam], hostId: 's', chat: [], ...extra });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.999);
  sent = []; ended = []; played = []; asleep = false; line = true; count = 0;
  ask = vi.fn(async (_s, _k, p) => (p === null ? page(0, 20, 'two') : page(20, 30)));
  store = createRoomStore(() => Date.now());
  runner = createFeedRunner({
    room: () => store.get(), asleep: () => asleep, ask, ended: (why) => ended.push(why),
    send: (m) => { if (line) { sent.push(m); setTimeout(() => room(m), 40); } return line; },
  });
});
afterEach(() => { runner.rest(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('running a row', () => {
  it('asks what the room has played, fills up slowly, and again when it runs low', async () => {
    welcome();
    played = [vid(0), vid(3)];
    expect(runner.start('Animals', topic)).toBe(true);
    await later(1000);
    expect(kinds().slice(0, 2)).toEqual(['feed', 'feed-played']);
    expect(ask).toHaveBeenCalledWith(topic, 'shorts', null);
    expect(sent.find((m) => m.t === 'enqueue')).toEqual({ t: 'enqueue', media: { kind: 'youtube', id: vid(1), short: true }, feed: true });
    expect(queued().length).toBeLessThan(5);
    await later(6000);
    expect(queued()).toEqual([1, 2, 4, 5, 6, 7, 8, 9].map(vid));
    // Three wait: enough. Two: the rest of the same page, without asking again.
    queue(store.get().queue.slice(-3));
    await later(6000);
    expect(queued()).toHaveLength(3);
    queue(store.get().queue.slice(-2));
    await later(6000);
    expect([queued().length, ask.mock.calls.length]).toEqual([10, 1]);
  });

  it('goes on with the next page, never brings the same one twice, and says when it is over', async () => {
    ask.mockImplementation(async (_s, _k, p) => (p === null ? page(0, 6, 'two') : page(3, 9)));
    welcome({ feed: feed() });
    const seen = new Set<string>();
    for (let i = 0; i < 12 && !ended.length; i++) { await later(5000); for (const id of queued()) { expect(seen.has(id)).toBe(false); seen.add(id); } queue([]); }
    expect([...seen]).toEqual(Array.from({ length: 9 }, (_, i) => vid(i)));
    expect([ended, ask.mock.calls.length]).toEqual([['feed_end'], 2]);
    expect(sent.at(-1)).toEqual({ t: 'feed', feed: null });
  });

  it('gives up after three pages with nothing new', async () => {
    ask.mockImplementation(async () => page(0, 4, 'more'));
    played = [0, 1, 2, 3].map(vid);
    welcome({ feed: feed() });
    await later(10_000);
    expect([ask.mock.calls.length, ended]).toEqual([3, ['feed_end']]);
  });

  it('a busy server is asked again half a minute later; a used-up day ends the row, once, even when the room will not let me stop it', async () => {
    ask.mockResolvedValueOnce({ error: 'busy' }).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ error: 'quota' });
    welcome({ feed: feed() });
    await later(29_000);
    expect(ask).toHaveBeenCalledTimes(1);
    await later(2000);
    expect(ask).toHaveBeenCalledTimes(2);
    line = false;
    await later(31_000);
    expect([ask.mock.calls.length, ended]).toEqual([3, ['feed_quota']]);
    line = true;
    queue([]);
    await later(60_000);
    expect([ask.mock.calls.length, ended]).toEqual([3, ['feed_quota']]);
  });

  it('stopped, paused, handed to somebody else or changed in the middle: nothing more comes from the old one', async () => {
    for (const next of [null, feed({ paused: true }), feed({ by: 's' })]) {
      welcome({ feed: feed() });
      await later(700);
      const before = kinds().filter((t) => t === 'enqueue').length;
      expect(before).toBeGreaterThan(0);
      says({ t: 'feed', feed: next });
      await later(8000);
      expect(kinds().filter((t) => t === 'enqueue')).toHaveLength(before);
      sent = [];
    }
    let answer!: (a: SearchAnswer) => void;
    ask.mockImplementationOnce(() => new Promise((done) => { answer = done; }));
    welcome({ feed: feed() });
    await later(100);
    says({ t: 'feed', feed: null });
    answer(page(0, 20));
    await later(5000);
    expect(kinds()).not.toContain('enqueue');
  });

  it('another topic: what the old one queued goes, what a person added stays', async () => {
    welcome({ queue: [item('q1', vid(50), true), item('q2', vid(51)), item('q3', vid(52), true)] });
    runner.start('Music', { kind: 'pool', pool: 'music' });
    await later(8000);
    expect(sent.filter((m) => m.t === 'dequeue')).toEqual([{ t: 'dequeue', id: 'q1' }, { t: 'dequeue', id: 'q3' }]);
    expect(queued()).toEqual([51, 0, 1, 2, 3, 4, 5, 6, 7].map(vid));
  });

  it('what the room played after it gave me the list does not come back', async () => {
    welcome({ feed: feed(), queue: [1, 2, 3].map((n) => item(`q${n}`, vid(n))) });
    await later(500);
    says({ t: 'state', state: { item: item('i2', vid(1)), paused: false, position: 0, rate: 1, updatedAt: 0 }, action: 'next', by: sam });
    says({ t: 'state', state: { item: item('i3', vid(2)), paused: false, position: 0, rate: 1, updatedAt: 0 }, action: 'next', by: sam });
    queue([item('q3', vid(3))]);
    await later(6000);
    expect(queued()).toEqual([3, 0, 4, 5, 6, 7, 8, 9, 10].map(vid));
  });

  it('long videos come too, fewer at a time', async () => {
    welcome();
    expect(runner.start('Music', topic, 'videos')).toBe(true);
    expect(sent.at(-1)).toMatchObject({ t: 'feed', feed: { kind: 'videos' } });
    await later(5000);
    expect(ask).toHaveBeenCalledWith(topic, 'videos', null);
    expect(store.get().queue).toHaveLength(3);
    expect(sent.find((m) => m.t === 'enqueue')).toEqual({ t: 'enqueue', media: { kind: 'youtube', id: vid(0) }, feed: true });
  });

  it('is held for everybody without ending, and goes on with the same', async () => {
    welcome({ feed: feed() });
    await later(5000);
    const had = store.get().queue.length;
    expect(runner.pause(true)).toBe(true);
    expect(sent.at(-1)).toEqual({ t: 'feed', feed: { kind: 'shorts', label: 'Animals', source: topic, paused: true } });
    await later(100);
    queue([]);
    await later(5000);
    expect(store.get().queue).toHaveLength(0);
    expect(runner.pause(false)).toBe(true);
    await later(5000);
    expect(store.get().queue.length).toBe(had);
    // Everybody may hold it, also where only the host starts one; not where only the host adds.
    says({ t: 'settings', settings: { waitForAll: true, feedHostOnly: true } });
    expect(runner.pause(true)).toBe(true);
    says({ t: 'settings', settings: { waitForAll: true, lockQueue: true } });
    expect(runner.pause(false)).toBe(false);
    says({ t: 'settings', settings: { waitForAll: true } });
    says({ t: 'feed', feed: null });
    expect(runner.pause(true)).toBe(false);
  });

  it('waits while only the host may add, and goes on after that', async () => {
    welcome({ feed: feed(), settings: { waitForAll: true, lockQueue: true } });
    await later(5000);
    expect(ask).not.toHaveBeenCalled();
    expect([runner.start('Music', topic), runner.stop()]).toEqual([false, false]);
    says({ t: 'settings', settings: { waitForAll: true, feedHostOnly: true } });
    await later(5000);
    expect(queued()).toHaveLength(8);
    expect([runner.start('Music', topic), runner.stop()]).toEqual([false, false]);
  });

  it('asks nothing while the phone sleeps, and begins anew on a new line', async () => {
    welcome({ feed: feed() });
    await later(700);
    asleep = true;
    runner.rest();
    const before = sent.length;
    await later(60_000);
    expect(sent).toHaveLength(before);
    asleep = false;
    welcome({ feed: feed() });
    await later(6000);
    expect(kinds().slice(before)).toEqual(['feed-played', ...Array(8).fill('enqueue')]);
  });
});

describe('somebody else runs it', () => {
  it('leaves it alone while they are in the room, also when they are away', async () => {
    welcome({ feed: feed({ by: 's' }), members: [alex, { ...sam, away: true }] });
    await later(5000);
    expect(sent).toEqual([]);
  });

  it('they left: the first one here goes on, asking once at a time', async () => {
    line = false;
    welcome({ feed: feed({ by: 'x' }) });
    queue([]);
    line = true;
    await later(3100);
    queue([]);
    queue([]);
    expect(kinds()).toEqual(['feed']);
    await later(5000);
    expect(queued()).toHaveLength(8);
    sent = [];
    says({ t: 'feed', feed: null });
    says({ t: 'members', members: [{ id: '0', name: 'Kim' }, alex], hostId: 'a' });
    says({ t: 'feed', feed: feed({ by: 'x' }) });
    await later(5000);
    expect(sent).toEqual([]);
  });

  it('a row of long videos too: two wait, three at a time', async () => {
    welcome({ feed: feed({ kind: 'videos' }) });
    await later(5000);
    expect(queued()).toHaveLength(3);
    expect(sent.find((m) => m.t === 'enqueue')).toMatchObject({ media: { kind: 'youtube', id: vid(0) } });
    expect(sent.find((m) => m.t === 'enqueue')).not.toMatchObject({ media: { short: true } });
  });
});
