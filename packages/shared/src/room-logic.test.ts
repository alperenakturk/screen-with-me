import { describe, expect, it } from 'vitest';
import type { QueueItem } from './protocol.ts';
import { applyRoomAction, freshItem, freshRoom, initialRoom, replaceItem, setItemTitle, toFind, type RoomData } from './room-logic.ts';

const now = 2_000_000;
const item = (id: string): QueueItem => ({ id, media: { kind: 'youtube', id: 'dQw4w9WgXcQ' }, title: id, by: 'Ali' });

function roomWith(current: string | null, queue: string[]): RoomData {
  const room = initialRoom(now - 10_000);
  return {
    state: { ...room.state, item: current ? item(current) : null, paused: current === null, position: 5, updatedAt: now - 10_000 },
    queue: queue.map(item),
  };
}

const ids = (data: RoomData) => data.queue.map((q) => q.id);

describe('load', () => {
  it('starts the video immediately, playing from 0, keeping the speed', () => {
    const room = roomWith('a', ['b']);
    room.state.rate = 1.5;
    const update = applyRoomAction(room, { t: 'load', item: item('x') }, now);
    expect(update.stateAction).toBe('load');
    expect(update.data.state).toMatchObject({ paused: false, position: 0, rate: 1.5, updatedAt: now });
    expect(update.data.state.item?.id).toBe('x');
    expect(ids(update.data)).toEqual(['b']);
  });
});

describe('enqueue', () => {
  it('plays right away when nothing is playing', () => {
    const update = applyRoomAction(roomWith(null, []), { t: 'enqueue', item: item('x') }, now);
    expect(update.stateAction).toBe('load');
    expect(update.data.state.item?.id).toBe('x');
    expect(update.queueChanged).toBe(false);
  });

  it('adds to the end otherwise', () => {
    const update = applyRoomAction(roomWith('a', ['b']), { t: 'enqueue', item: item('c') }, now);
    expect(update.stateAction).toBeNull();
    expect(ids(update.data)).toEqual(['b', 'c']);
    expect(update.change).toMatchObject({ kind: 'add', item: { id: 'c' } });
  });

  it('refuses when the queue is full', () => {
    const full = roomWith('a', Array.from({ length: 100 }, (_, i) => `q${i}`));
    const update = applyRoomAction(full, { t: 'enqueue', item: item('z') }, now);
    expect(update.error).toBe('queue_full');
    expect(update.data.queue).toHaveLength(100);
  });
});

describe('queue editing', () => {
  it('removes an item', () => {
    const update = applyRoomAction(roomWith('a', ['b', 'c', 'd']), { t: 'dequeue', id: 'c' }, now);
    expect(ids(update.data)).toEqual(['b', 'd']);
    expect(update.change).toMatchObject({ kind: 'remove', item: { id: 'c' } });
  });

  it('moves an item, clamping the target', () => {
    const room = roomWith('a', ['b', 'c', 'd']);
    expect(ids(applyRoomAction(room, { t: 'move', id: 'd', to: 0 }, now).data)).toEqual(['d', 'b', 'c']);
    expect(ids(applyRoomAction(room, { t: 'move', id: 'b', to: 99 }, now).data)).toEqual(['c', 'd', 'b']);
  });

  it('ignores unknown ids', () => {
    const update = applyRoomAction(roomWith('a', ['b']), { t: 'dequeue', id: 'nope' }, now);
    expect(update.queueChanged).toBe(false);
    expect(update.stateAction).toBeNull();
  });

  it('jumps to a queued item', () => {
    const update = applyRoomAction(roomWith('a', ['b', 'c']), { t: 'jump', id: 'c' }, now);
    expect(update.data.state.item?.id).toBe('c');
    expect(ids(update.data)).toEqual(['b']);
  });
});

describe('next', () => {
  it('advances to the first queued item', () => {
    const update = applyRoomAction(roomWith('a', ['b', 'c']), { t: 'next', from: 'a' }, now);
    expect(update.stateAction).toBe('next');
    expect(update.data.state).toMatchObject({ paused: false, position: 0 });
    expect(update.data.state.item?.id).toBe('b');
    expect(ids(update.data)).toEqual(['c']);
  });

  it('applies only once when several players report the end', () => {
    const first = applyRoomAction(roomWith('a', ['b', 'c']), { t: 'next', from: 'a' }, now);
    const second = applyRoomAction(first.data, { t: 'next', from: 'a' }, now);
    expect(second.stateAction).toBeNull();
    expect(second.data.state.item?.id).toBe('b');
  });

  it('restart (loop) plays the ended video again, once', () => {
    const first = applyRoomAction(roomWith('a', ['b']), { t: 'restart', from: 'a' }, now);
    expect(first.stateAction).toBe('seek');
    expect(first.data.state).toMatchObject({ paused: false, position: 0, updatedAt: now });
    expect(first.data.state.item?.id).toBe('a');
    expect(ids(first.data)).toEqual(['b']);
    // İkinci oynatıcının "bitti"si yeniden başlamış videoyu bir daha sarmaz.
    expect(applyRoomAction(first.data, { t: 'restart', from: 'a' }, now + 500).stateAction).toBeNull();
  });

  it('prev goes back and puts the current item first in the queue', () => {
    const update = applyRoomAction(roomWith('b', ['c']), { t: 'prev', from: 'b', item: item('a') }, now);
    expect(update.stateAction).toBe('load');
    expect(update.data.state).toMatchObject({ paused: false, position: 0 });
    expect(update.data.state.item?.id).toBe('a');
    expect(ids(update.data)).toEqual(['b', 'c']);
    expect(applyRoomAction(roomWith('x', []), { t: 'prev', from: 'b', item: item('a') }, now).stateAction).toBeNull();
  });

  it('ROOM-IDLE: a place past the end empties the room when nothing is queued, plays the next one otherwise', () => {
    const empty = applyRoomAction(roomWith('a', []), { t: 'next', from: 'a', end: true, past: true }, now);
    expect(empty.stateAction).toBe('next');
    expect(empty.data.state).toMatchObject({ item: null, paused: true, position: 0, updatedAt: now });
    // A paused room past the end (it paused itself while empty) empties too; a plain "next" would change nothing there.
    const left = roomWith('a', []);
    const paused = applyRoomAction({ ...left, state: { ...left.state, paused: true, position: 9999 } }, { t: 'next', from: 'a', past: true }, now);
    expect(paused.data.state.item).toBeNull();
    const next = applyRoomAction(roomWith('a', ['b']), { t: 'next', from: 'a', past: true }, now);
    expect(next.data.state.item?.id).toBe('b');
    // "Auto next" off (`hold`, set by the server): the room empties and the queue stays.
    const held = applyRoomAction(roomWith('a', ['b']), { t: 'next', from: 'a', past: true, hold: true }, now);
    expect(held.data.state.item).toBeNull();
    expect(ids(held.data)).toEqual(['b']);
    // Only for the item it is about.
    expect(applyRoomAction(roomWith('a', []), { t: 'next', from: 'x', past: true }, now).stateAction).toBeNull();
  });

  it('pauses at the end when the queue is empty', () => {
    const update = applyRoomAction(roomWith('a', []), { t: 'next', from: 'a' }, now);
    expect(update.stateAction).toBe('pause');
    expect(update.data.state).toMatchObject({ paused: true, position: 15 });
    // QA6 (1): nobody pressed pause: the server tells it as the room's own stop, not "X paused".
    expect(update.queueEnded).toBe(true);
    // A second player's late "next" for the same item changes nothing (no second line, no second card).
    expect(applyRoomAction(update.data, { t: 'next', from: 'a' }, now).stateAction).toBeNull();
    // A user's own pause is no queue end.
    expect(applyRoomAction(roomWith('a', []), { t: 'pause', position: 3, at: now }, now).queueEnded).toBeUndefined();
  });
});

describe('setItemTitle', () => {
  it('fills the title of the playing item and queued items', () => {
    const room = roomWith('a', ['b']);
    expect(setItemTitle(room, 'a', 'Film')?.state.item?.title).toBe('Film');
    expect(setItemTitle(room, 'b', 'Dizi')?.queue[0]?.title).toBe('Dizi');
  });

  it('returns null when the item is gone', () => {
    expect(setItemTitle(roomWith('a', ['b']), 'zzz', 'X')).toBeNull();
  });
});

describe('playback', () => {
  it('uses the client timestamp, but only up to 2s in the past', () => {
    const room = roomWith('a', []);
    expect(applyRoomAction(room, { t: 'pause', position: 20, at: now - 150 }, now).data.state.updatedAt).toBe(now - 150);
    expect(applyRoomAction(room, { t: 'pause', position: 20, at: now - 60_000 }, now).data.state.updatedAt).toBe(now - 2000);
    expect(applyRoomAction(room, { t: 'pause', position: 20, at: now + 60_000 }, now).data.state.updatedAt).toBe(now);
  });

  it('applies play, pause, seek and rate', () => {
    const room = roomWith('a', []);
    room.state.paused = true;
    expect(applyRoomAction(room, { t: 'play', position: 5, at: now }, now).data.state).toMatchObject({ paused: false, position: 5 });
    expect(applyRoomAction(room, { t: 'seek', position: 99, at: now }, now).data.state).toMatchObject({ paused: true, position: 99 });
    expect(applyRoomAction(room, { t: 'rate', rate: 2, position: 11, at: now }, now).data.state).toMatchObject({ rate: 2, position: 11 });
  });

  it('ignores playback commands when nothing is loaded', () => {
    const update = applyRoomAction(roomWith(null, []), { t: 'play', position: 5, at: now }, now);
    expect(update.stateAction).toBeNull();
  });
});

describe('stored YouTube titles (card Y2: at most 30 days)', () => {
  const day = 24 * 60 * 60 * 1000;
  const now = 100 * day;
  const yt = (title: string | null, titleAt?: number): QueueItem => ({ id: `i${titleAt ?? 'x'}`, media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title, by: 'Alex', ...(titleAt === undefined ? {} : { titleAt }) });

  it('keeps a 29-day-old title and drops a 31-day-old one', () => {
    expect(freshItem(yt('Kept', now - 29 * day), now).title).toBe('Kept');
    const old = freshItem(yt('Old', now - 31 * day), now);
    expect(old.title).toBeNull();
    expect(old.titleAt).toBeUndefined();
  });

  it('drops a YouTube title of unknown age (stored before card Y2)', () => {
    expect(freshItem(yt('Unknown'), now).title).toBeNull();
  });

  it('leaves other kinds and empty titles alone', () => {
    const file: QueueItem = { id: 'f', media: { kind: 'html5', url: 'https://example.com/a.mp4' }, title: 'a.mp4', by: 'Alex' };
    expect(freshItem(file, now)).toBe(file);
    const none = yt(null);
    expect(freshItem(none, now)).toBe(none);
  });

  it('cleans the playing item and the queue, and returns the same room when nothing is stale', () => {
    const room = { state: { item: yt('Old', now - 40 * day), paused: true, position: 0, rate: 1, updatedAt: now }, queue: [yt('Fresh', now - day), yt('Old2', now - 31 * day)] };
    const next = freshRoom(room, now);
    expect(next.state.item?.title).toBeNull();
    expect(next.queue.map((q) => q.title)).toEqual(['Fresh', null]);
    expect(freshRoom(next, now)).toBe(next);
  });

  it('setItemTitle records when the title was looked up', () => {
    const room = { state: { item: yt(null), paused: true, position: 0, rate: 1, updatedAt: now }, queue: [] };
    expect(setItemTitle(room, room.state.item!.id, 'New', now)?.state.item).toMatchObject({ title: 'New', titleAt: now });
  });
});

describe('song lists (card MUS3)', () => {
  const song = (id: string, q = id): QueueItem => ({ id, media: { kind: 'song' }, title: null, by: 'Alex', song: { q } });

  it('a song still to find never starts an empty room and is never jumped to', () => {
    const empty = roomWith(null, []);
    const added = applyRoomAction(empty, { t: 'enqueue', item: song('s1') }, now);
    expect(added.data.state.item).toBeNull();
    expect(ids(added.data)).toEqual(['s1']);
    const jump = applyRoomAction({ ...roomWith('a', []), queue: [song('s1')] }, { t: 'jump', id: 's1' }, now);
    expect(jump.stateAction).toBeNull();
  });

  it('"next" plays the first item that can play; songs still to find stay in the queue', () => {
    const room = { ...roomWith('a', []), queue: [song('s1'), item('b'), song('s2')] };
    const next = applyRoomAction(room, { t: 'next', from: 'a' }, now);
    expect(next.data.state.item?.id).toBe('b');
    expect(ids(next.data)).toEqual(['s1', 's2']);
    const only = applyRoomAction({ ...roomWith('a', []), queue: [song('s1')] }, { t: 'next', from: 'a' }, now);
    expect(only.queueEnded).toBe(true);
    expect(ids(only.data)).toEqual(['s1']);
  });

  it('a pasted list goes to the end of the queue, as many as fit', () => {
    const full = { ...roomWith('a', []), queue: Array.from({ length: 99 }, (_, i) => item(`q${i}`)) };
    const added = applyRoomAction(full, { t: 'songs', items: [song('s1'), song('s2')] }, now);
    expect(ids(added.data).slice(-1)).toEqual(['s1']);
    expect(added.change?.kind).toBe('add');
    expect(applyRoomAction(added.data, { t: 'songs', items: [song('s3')] }, now).error).toBe('queue_full');
  });

  it('replaceItem puts a found song where it is (playing or queued), or says it is gone', () => {
    const room = { ...roomWith('a', []), queue: [song('s1')] };
    const found: QueueItem = { ...song('s1'), media: { kind: 'youtube', id: 'dQw4w9WgXcQ' }, title: 'Found' };
    expect(replaceItem(room, found)?.queue[0]).toBe(found);
    expect(toFind(replaceItem(room, found)!.queue[0])).toBe(false);
    expect(replaceItem(room, { ...found, id: 'gone' })).toBeNull();
  });
});

describe('a pause with a reason (card APP16)', () => {
  const playing = { ...roomWith('a', ['b']) };
  const held = applyRoomAction({ ...playing, state: { ...playing.state, paused: false, position: 40, updatedAt: now - 2000 } }, { t: 'hold', why: 'tea', by: 'Sam' }, now);

  it('stands where the video is, says why and who', () => {
    expect(held.stateAction).toBe('pause');
    expect(held.data.state).toMatchObject({ paused: true, position: 42, updatedAt: now, hold: { why: 'tea', by: 'Sam' } });
  });

  it('a video already paused gets the reason too; without a video nothing happens', () => {
    const paused = { ...playing, state: { ...playing.state, paused: true, position: 7 } };
    expect(applyRoomAction(paused, { t: 'hold', why: 'door', by: 'Alex' }, now).data.state).toMatchObject({ paused: true, position: 7, hold: { why: 'door', by: 'Alex' } });
    expect(applyRoomAction(initialRoom(now), { t: 'hold', why: 'door', by: 'Alex' }, now).stateAction).toBeNull();
  });

  it('"go" plays on from the same second, a little later for everybody', () => {
    const gone = applyRoomAction(held.data, { t: 'go', lead: 3000 }, now + 60_000);
    expect(gone.stateAction).toBe('play');
    expect(gone.data.state).toMatchObject({ paused: false, position: 42, updatedAt: now + 63_000 });
    expect(gone.data.state.hold).toBeUndefined();
    expect(applyRoomAction(gone.data, { t: 'go', lead: 3000 }, now + 60_100).stateAction).toBeNull();
  });

  it('play and a new video end it, moving about in the video does not', () => {
    expect(applyRoomAction(held.data, { t: 'play', position: 42, at: now }, now).data.state.hold).toBeUndefined();
    expect(applyRoomAction(held.data, { t: 'next', from: 'a' }, now).data.state.hold).toBeUndefined();
    expect(applyRoomAction(held.data, { t: 'seek', position: 10, at: now }, now).data.state.hold).toEqual({ why: 'tea', by: 'Sam' });
  });
});
