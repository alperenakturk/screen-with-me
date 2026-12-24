import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Member, PlaybackState, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { createRoomStore, type RoomStore } from './room-store.ts';

const alex: Member = { id: 'a', name: 'Alex', avatar: 'chef' };
const sam: Member = { id: 's', name: 'Sam', avatar: 'elf' };
const kim: Member = { id: 'k', name: 'Kim' };
const system: Member = { id: 'system', name: '' };
const item = (id: string, title: string | null = null, short = false): QueueItem => ({ id, title, by: 'Alex', media: { kind: 'youtube', id: 'dQw4w9WgXcQ', ...(short ? { short: true as const } : {}) } });
const at = (it: QueueItem | null, paused = false): PlaybackState => ({ item: it, paused, position: 0, rate: 1, updatedAt: 0 });
const welcome = (extra: Partial<Extract<ServerMessage, { t: 'welcome' }>> = {}): ServerMessage => ({ t: 'welcome', you: 'a', state: at(null), queue: [], members: [alex, sam], hostId: 'a', chat: [], ...extra });
const said = (id: string, by: Member, text: string, when = 1) => ({ id, by, text, at: when });

let store: RoomStore;
let time: number;
beforeEach(() => { time = 1000; store = createRoomStore(() => time++); });
const kinds = () => store.get().lines.map((l) => (l.kind === 'said' ? l.text : `${l.kind}:${l.who?.name ?? ''}`));

describe('coming in', () => {
  it('starts outside and is in with the welcome', () => {
    expect(store.get()).toMatchObject({ place: 'joining', me: null, members: [] });
    store.receive(welcome({ owner: true, chatMore: 3, settings: { waitForAll: true, name: 'Friday crew' }, waiting: ['s'], queue: [item('q1')] }));
    expect(store.get()).toMatchObject({ place: 'in', me: 'a', owner: true, hostId: 'a', older: 3, waiting: ['s'], settings: { name: 'Friday crew' } });
    expect(store.get().queue).toHaveLength(1);
    expect(kinds()).toEqual([]);
  });

  it('waits at the door, and is let in', () => {
    store.receive({ t: 'knock-wait', hostHere: false });
    expect(store.get()).toMatchObject({ place: 'door', hostHere: false });
    store.receive(welcome());
    expect(store.get().place).toBe('in');
  });

  it('says why it is over, and nothing changes that', () => {
    for (const [code, ended] of [['kicked', 'removed'], ['room_full', 'full'], ['room_ip_full', 'full'], ['version', 'outdated'], ['knock_busy', 'full']] as const) {
      const s = createRoomStore(() => 1);
      s.receive({ t: 'error', code });
      expect(s.get(), code).toMatchObject({ place: 'ended', ended });
      s.receive(welcome());
      expect(s.get().place).toBe('ended');
    }
  });
});

describe('people', () => {
  beforeEach(() => store.receive(welcome()));

  it('tells who came, who left and who is host now', () => {
    store.receive({ t: 'members', members: [alex, sam, kim], hostId: 'a' });
    store.receive({ t: 'members', members: [alex, kim], hostId: 'k' });
    expect(kinds()).toEqual(['came:Kim', 'left:Sam', 'host:Kim']);
  });

  it('keeps quiet when a host locks the phone and comes back', () => {
    store.receive({ t: 'members', members: [{ ...alex, away: true, owner: true }, sam], hostId: 's' });
    expect(store.get()).toMatchObject({ hostId: 's' });
    store.receive({ t: 'members', members: [alex, sam], hostId: 'a' });
    expect(kinds()).toEqual([]);
    store.receive({ t: 'members', members: [{ ...alex, away: true, owner: true }, sam], hostId: 's' });
    store.receive({ t: 'members', members: [sam], hostId: 's' });
    expect(kinds()).toEqual(['left:Alex', 'host:Sam']);
  });

  it('says at once that the owner is back while the stand-in is away', () => {
    store.receive(welcome({ you: 'k', members: [alex, sam, kim] }));
    store.receive({ t: 'members', members: [sam, kim], hostId: 's', ownerAway: true });
    store.receive({ t: 'members', members: [{ ...sam, away: true }, kim], hostId: 'k', ownerAway: true });
    expect(kinds()).toEqual(['left:Alex', 'host:Sam']);
    store.receive({ t: 'members', members: [{ ...sam, away: true }, kim, alex], hostId: 'a' });
    expect(kinds().slice(2)).toEqual(['came:Alex', 'host:Alex']);
  });

  it('says removed, not left, about somebody the host removed', () => {
    store.receive({ t: 'kicked', who: sam, by: alex });
    store.receive({ t: 'members', members: [alex], hostId: 'a' });
    expect(kinds()).toEqual(['removed:Sam']);
    // The server's own order: first the list without them, then why.
    store.receive({ t: 'members', members: [alex, kim], hostId: 'a' });
    store.receive({ t: 'members', members: [alex], hostId: 'a' });
    store.receive({ t: 'kicked', who: kim, by: alex });
    expect(kinds()).toEqual(['removed:Sam', 'came:Kim', 'removed:Kim']);
  });

  it('a new connection is not news', () => {
    store.receive({ t: 'members', members: [alex, sam, kim], hostId: 'a' });
    store.receive(welcome({ you: 'a', members: [alex, kim], chat: [said('1', sam, 'hi', 5)] }));
    expect(kinds()).toEqual(['hi', 'came:Kim']);
  });
});

describe('chat', () => {
  beforeEach(() => store.receive(welcome({ chat: [said('1', sam, 'one'), said('2', alex, 'two')], chatMore: 7 })));

  it('adds new messages once and older ones in front', () => {
    store.receive({ t: 'chat', message: said('3', sam, 'three', 2000) });
    store.receive({ t: 'chat', message: said('3', sam, 'three', 2000) });
    store.receive({ t: 'chat-older', page: 7, messages: [said('0', sam, 'zero', 0)], more: 6 });
    expect(kinds()).toEqual(['zero', 'one', 'two', 'three']);
    expect(store.get().older).toBe(6);
    store.receive({ t: 'chat-older', page: 6, messages: [] });
    expect(store.get().older).toBeNull();
  });

  it('keeps private messages over a new connection: the room does not send them again', () => {
    store.receive({ t: 'chat', message: { ...said('p', sam, 'only you', 3000), to: alex } });
    store.receive(welcome({ chat: [said('1', sam, 'one'), said('4', sam, 'four', 4000)] }));
    expect(kinds()).toEqual(['one', 'only you', 'four']);
  });

  it('shows that something was deleted or was a picture', () => {
    store.receive({ t: 'chat-deleted', message: { ...said('1', sam, ''), deleted: { by: sam } } });
    store.receive({ t: 'chat', message: { ...said('3', sam, '', 9), image: 'abc' } });
    expect(store.get().lines[0]).toMatchObject({ id: '1', deleted: true, text: '' });
    expect(store.get().lines[2]).toMatchObject({ id: '3', picture: true });
  });

  it('remembers the reactions on a message', () => {
    store.receive({ t: 'chat-reacts', list: [{ id: '1', r: [{ k: '👍', n: 2, me: true }] }] });
    expect(store.get().reacts.get('1')).toEqual([{ k: '👍', n: 2, me: true }]);
    store.receive({ t: 'chat-reacts', list: [{ id: '1', r: [] }] });
    expect(store.get().reacts.has('1')).toBe(false);
  });

  it('never grows without end', () => {
    for (let i = 0; i < 1500; i++) store.receive({ t: 'chat', message: said(`m${i}`, sam, `m${i}`, 5000 + i) });
    expect(store.get().lines).toHaveLength(1000);
    expect(kinds().at(-1)).toBe('m1499');
    // The page before the oldest one we still have would leave a hole.
    expect(store.get().older).toBeNull();
  });
});

describe('what plays', () => {
  beforeEach(() => store.receive(welcome()));

  it('says who started a video, with the title that comes later', () => {
    store.receive({ t: 'state', state: at(item('i1')), action: 'load', by: sam });
    expect(store.get().lines).toMatchObject([{ kind: 'opened', who: sam, title: null }]);
    store.receive({ t: 'title', itemId: 'i1', title: 'Night train' });
    expect(store.get().lines).toMatchObject([{ kind: 'opened', title: 'Night train' }]);
    expect(store.get().playback!.item!.title).toBe('Night train');
  });

  it('is quiet about Shorts: they come by the dozen', () => {
    store.receive({ t: 'state', state: at(item('i1', 'a', true)), action: 'load', by: sam });
    expect(kinds()).toEqual([]);
  });

  it('knows who paused, until something else happens', () => {
    store.receive({ t: 'state', state: at(item('i1'), true), action: 'pause', by: sam });
    expect(store.get().last).toEqual({ action: 'pause', by: sam });
    store.receive({ t: 'state', state: at(item('i1')), action: 'play', by: system });
    expect(store.get().last).toEqual({ action: 'play', by: null });
  });

  it('knows that the last video is over', () => {
    store.receive({ t: 'state', state: at(item('i1'), true), action: 'pause', by: system, ended: true });
    expect(store.get().finished).toBe(true);
    store.receive({ t: 'state', state: at(item('i1')), action: 'play', by: sam });
    expect(store.get().finished).toBe(false);
  });

  it('gives titles to the queue too', () => {
    store.receive({ t: 'queue', queue: [item('q1'), item('q2')], change: null });
    store.receive({ t: 'title', itemId: 'q2', title: 'Two' });
    expect(store.get().queue.map((q) => q.title)).toEqual([null, 'Two']);
  });
});

describe('the rest', () => {
  it('shows reactions with the person they come from, a stand-in for the room\'s own pictures', () => {
    store.receive(welcome());
    store.receive({ t: 'reaction', emoji: '😂', by: sam });
    store.receive({ t: 'reaction', sticker: 'abc', by: kim });
    expect(store.get().reactions.map((r) => [r.by, r.emoji])).toEqual([['s', '😂'], ['k', '🖼️']]);
    for (let i = 0; i < 50; i++) store.receive({ t: 'reaction', emoji: '😂', by: sam });
    expect(store.get().reactions.length).toBeLessThanOrEqual(12);
    expect(new Set(store.get().reactions.map((r) => r.key)).size).toBe(store.get().reactions.length);
  });

  it('hands an error over once each time it comes', () => {
    store.receive(welcome());
    store.receive({ t: 'error', code: 'rate_limited' });
    const first = store.get().notice;
    store.receive({ t: 'error', code: 'rate_limited' });
    expect(store.get().notice).toMatchObject({ code: 'rate_limited' });
    expect(store.get().notice!.key).not.toBe(first!.key);
  });

  it('never changes a state somebody holds, and tells nobody about a message it does not know', () => {
    store.receive(welcome());
    const before = store.get();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    store.receive({ t: 'something-new', a: 1 } as unknown as ServerMessage);
    expect(store.get()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    store.receive({ t: 'chat', message: said('1', sam, 'hi') });
    expect(before.lines).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    store.receive({ t: 'chat', message: said('2', sam, 'hi') });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
