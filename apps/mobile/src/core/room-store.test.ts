import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Member, PlaybackState, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { createBlocks } from '@swm/shared/blocks';
import { createRoomStore, pinsNow, type RoomStore } from './room-store.ts';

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
const kinds = () => store.get().lines.map((l) => (l.kind === 'said' ? l.text : `${l.kind}:${('who' in l ? l.who : null)?.name ?? ''}`));

describe('flying emojis switched off on this phone', () => {
  const flies = (by: Member) => store.receive({ t: 'reaction', by, emoji: '😂' } as ServerMessage);
  it('mine is still seen, those of others are not; switched on again they come', () => {
    let on = false;
    store = createRoomStore(() => time++, undefined, () => on);
    store.receive(welcome());
    flies(sam);
    flies(alex);
    expect(store.get().reactions.map((r) => r.by)).toEqual(['a']);
    on = true;
    flies(sam);
    expect(store.get().reactions.map((r) => r.by)).toEqual(['a', 's']);
  });
});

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

  it('tells who came into voice and who left it, but not of me, nor what the first list says', () => {
    const voice = { mic: true };
    store.receive(welcome({ members: [alex, { ...sam, voice }] }));
    const now = (...members: Member[]) => store.receive({ t: 'members', members, hostId: 'a' });
    now(alex, sam);
    now({ ...alex, voice }, sam);
    now({ ...alex, voice }, { ...sam, voice: { mic: false } });
    now({ ...alex, voice }, { ...sam, voice });
    now(alex, { ...sam, voice }, { ...kim, voice });
    now(alex, { ...sam, voice });
    expect(kinds()).toEqual(['voice:Sam', 'voice:Sam', 'came:Kim', 'left:Kim']);
    expect(store.get().lines.flatMap((l) => (l.kind === 'voice' ? [l.on] : []))).toEqual([false, true]);
  });

  it('says at once that the owner is back while the stand-in is away', () => {
    store.receive(welcome({ you: 'k', members: [alex, sam, kim] }));
    store.receive({ t: 'members', members: [sam, kim], hostId: 's', ownerAway: true });
    store.receive({ t: 'members', members: [{ ...sam, away: true }, kim], hostId: 'k', ownerAway: true });
    expect(kinds()).toEqual(['left:Alex', 'host:Sam']);
    store.receive({ t: 'members', members: [{ ...sam, away: true }, kim, alex], hostId: 'a' });
    expect(kinds().slice(2)).toEqual(['came:Alex', 'host:Alex']);
  });

  it('knows whom the host removed, until another host has the list', () => {
    expect(store.get().bans).toEqual([]);
    store.receive({ t: 'bans', bans: [{ id: 'b1', name: 'Pat', avatar: 'chef' }] });
    expect(store.get().bans).toEqual([{ id: 'b1', name: 'Pat', avatar: 'chef' }]);
    store.receive(welcome());
    expect(store.get().bans).toEqual([]);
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

describe('the queue in the chat', () => {
  beforeEach(() => store.receive(welcome()));
  const queued = (kind: 'add' | 'remove' | 'move', it: QueueItem, by: Member) => store.receive({ t: 'queue', queue: [it], change: { kind, item: it, by } });
  const lines = () => store.get().lines.map((l) => (l.kind === 'queued' ? [l.what, l.who.name, l.count, l.title] : l.kind));

  it('says who put what into it, took it out or moved it', () => {
    queued('add', item('q1', 'Night trains'), sam);
    queued('remove', item('q1', 'Night trains'), alex);
    queued('move', item('q2'), sam);
    expect(lines()).toEqual([['add', 'Sam', 1, 'Night trains'], ['remove', 'Alex', 1, 'Night trains'], ['move', 'Sam', 1, null]]);
    store.receive({ t: 'queue', queue: [], change: null });
    expect(lines()).toHaveLength(3);
  });

  it('counts what one person puts in at once in one line', () => {
    for (const n of [1, 2, 3]) queued('add', item(`q${n}`, `Video ${n}`), sam);
    queued('add', item('q4', 'Video 4'), alex);
    time += 5000;
    queued('add', item('q5', 'Video 5'), alex);
    expect(lines()).toEqual([['add', 'Sam', 3, 'Video 1'], ['add', 'Alex', 1, 'Video 4'], ['add', 'Alex', 1, 'Video 5']]);
  });

  it('gets its title when that comes later, and is quiet about Shorts and the room itself', () => {
    queued('add', item('q1'), sam);
    store.receive({ t: 'title', itemId: 'q1', title: 'Found later' });
    queued('add', item('s1', 'A Short', true), sam);
    queued('add', item('q2', 'By itself'), system);
    expect(lines()).toEqual([['add', 'Sam', 1, 'Found later']]);
  });

  it('says from where a video goes on that the room knew', () => {
    store.receive({ t: 'state', state: { ...at(item('v', 'Long one')), position: 2470 }, action: 'load', by: sam, resumed: 2470 });
    expect(store.get().lines.at(-1)).toMatchObject({ kind: 'opened', title: 'Long one', from: 2470 });
    store.receive({ t: 'state', state: at(item('w', 'New one')), action: 'load', by: sam });
    expect(store.get().lines.at(-1)).toMatchObject({ kind: 'opened', from: null });
  });
});

describe('chat', () => {
  beforeEach(() => store.receive(welcome({ chat: [said('1', sam, 'one'), said('2', alex, 'two')], chatMore: 7 })));

  it('says who took a line back: whoever wrote it, or the host', () => {
    store.receive({ t: 'chat-deleted', message: { ...said('1', sam, ''), deleted: { by: sam } } });
    store.receive({ t: 'chat', message: said('3', sam, 'three', 2000) });
    store.receive({ t: 'chat-deleted', message: { ...said('3', sam, ''), deleted: { by: alex } } });
    expect(store.get().lines.map((l) => l.kind === 'said' && l.deleted)).toEqual(['self', false, 'host']);
  });

  it('keeps the pictures of the chat, the newest twelve, and lets a deleted one go', () => {
    const data = (n: number) => `data:image/webp;base64,AAA${n}`;
    const id = (n: number) => String(n).padStart(12, '0');
    for (let n = 1; n <= 13; n++) store.receive({ t: 'chat-image', id: id(n), data: data(n) });
    expect(store.get().pictures.size).toBe(12);
    expect(store.get().pictures.get(id(13))).toBe(data(13));
    expect(store.get().pictures.has(id(1))).toBe(false);
    store.receive({ t: 'chat', message: { ...said('9', sam, '', 2000), image: id(13) } });
    store.receive({ t: 'chat-deleted', message: { ...said('9', sam, ''), deleted: { by: sam } } });
    expect(store.get().pictures.has(id(13))).toBe(false);
    // Never anything but a picture, whatever the room sends.
    store.receive({ t: 'chat-image', id: id(14), data: 'https://example.com/a.png' });
    store.receive({ t: 'chat-image', id: '../x', data: data(1) });
    expect([store.get().pictures.has(id(14)), store.get().pictures.has('../x')]).toEqual([false, false]);
  });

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
    expect(store.get().lines[0]).toMatchObject({ id: '1', deleted: 'self', text: '' });
    expect(store.get().lines[2]).toMatchObject({ id: '3', picture: 'abc' });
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
  it('says who holds my hand, anew with every word, until they let go', () => {
    store.receive(welcome());
    expect(store.get().touch).toBeNull();
    store.receive({ t: 'touch', by: 's', on: true });
    const first = store.get().touch;
    expect(first?.by).toBe('s');
    store.receive({ t: 'touch', by: 's', on: true });
    expect(store.get().touch?.key).not.toBe(first?.key);
    store.receive({ t: 'touch', by: 's', on: false });
    expect(store.get().touch).toBeNull();
  });

  it('knows the room\'s own emojis and which are mine; only a picture becomes one, and they come anew with every welcome', () => {
    const data = 'data:image/webp;base64,AAAA';
    store.receive(welcome());
    store.receive({ t: 'sticker', sticker: { id: '0123456789ab', data }, mine: true });
    store.receive({ t: 'sticker', sticker: { id: '0123456789ac', data: 'data:image/gif;base64,AAAA' } });
    store.receive({ t: 'sticker', sticker: { id: '0123456789ad', data: 'https://example.com/a.png' } });
    store.receive({ t: 'sticker', sticker: { id: 'nonsense', data } });
    expect([...store.get().stickers]).toEqual([['0123456789ab', { data, mine: true }], ['0123456789ac', { data: 'data:image/gif;base64,AAAA', mine: false }]]);
    store.receive({ t: 'sticker-removed', id: '0123456789ab' });
    expect([...store.get().stickers.keys()]).toEqual(['0123456789ac']);
    store.receive(welcome());
    expect(store.get().stickers.size).toBe(0);
  });

  it('shows reactions with the person they come from; one of the room\'s own with its picture, a stand-in where it is not known', () => {
    store.receive(welcome());
    store.receive({ t: 'sticker', sticker: { id: '0123456789ab', data: 'data:image/webp;base64,AAAA' } });
    store.receive({ t: 'reaction', emoji: '😂', by: sam });
    store.receive({ t: 'reaction', sticker: 'abc', by: kim });
    store.receive({ t: 'reaction', sticker: '0123456789ab', by: kim });
    expect(store.get().reactions.map((r) => [r.by, r.emoji, r.picture])).toEqual([['s', '😂', null], ['k', '🖼️', null], ['k', '🖼️', 'data:image/webp;base64,AAAA']]);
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

describe('choosing a video together', () => {
  const round = { id: 'r1', by: 'Sam', cards: [{ id: 'aaaaaaaaaaa', title: 'One' }, { id: 'bbbbbbbbbbb', title: 'Two' }], in: ['s'] };
  beforeEach(() => store.receive(welcome()));

  it('keeps the round and what I said, which the room does not repeat', () => {
    store.receive({ t: 'both', both: round });
    expect(store.get().both).toEqual({ round, mine: null });
    store.receive({ t: 'both', both: { ...round, in: ['s', 'a'] }, mine: '--' });
    store.answered('r1', 1, true);
    expect(store.get().both?.mine).toBe('-y');
    store.answered('r1', 1, false);
    store.answered('another', 0, true);
    store.answered('r1', 7, true);
    expect(store.get().both?.mine).toBe('-n');
  });

  it('is over with the card everybody wanted, and with a new line until the room says it again', () => {
    store.receive({ t: 'both', both: round, mine: '--' });
    store.receive({ t: 'both', both: null, found: round.cards[1]! });
    expect(store.get()).toMatchObject({ both: null, agreed: { card: round.cards[1] } });
    const first = store.get().agreed!.key;
    store.receive({ t: 'both', both: null, found: round.cards[1]! });
    expect(store.get().agreed!.key).not.toBe(first);
    store.receive({ t: 'both', both: round, mine: '--' });
    store.receive(welcome());
    expect(store.get().both).toBeNull();
  });
});

describe('people I blocked', () => {
  const plain = () => { const data = new Map<string, string>(); return { get: (k: string) => data.get(k) ?? null, set: (k: string, v: string) => void data.set(k, v), clear: () => data.clear() }; };
  const setup = () => {
    const blocks = createBlocks(plain()).room('friday123');
    store = createRoomStore(() => time++, blocks);
    store.receive(welcome({ members: [alex, sam, kim], chat: [said('1', sam, 'one', 1), said('2', kim, 'two', 2)] }));
    return blocks;
  };

  it('leaves out what they write and send, but not what they do in the room', () => {
    const blocks = setup();
    blocks.add(sam);
    expect(kinds()).toEqual(['two']);
    expect(store.get().blocked).toEqual(['s']);
    store.receive({ t: 'chat', message: said('3', sam, 'three', 3) });
    store.receive({ t: 'chat', message: { ...said('4', sam, 'only you', 4), to: alex } });
    store.receive({ t: 'chat', message: { ...said('5', alex, 'I to them', 5), to: sam } });
    store.receive({ t: 'reaction', emoji: '😂', by: sam });
    store.receive({ t: 'reaction', emoji: '😂', by: kim });
    store.receive({ t: 'touch', by: 's', on: true });
    expect(store.get().touch).toBeNull();
    expect(kinds()).toEqual(['two', 'I to them']);
    expect(store.get().reactions.map((r) => r.by)).toEqual(['k']);
    store.receive({ t: 'state', state: at(item('v', 'A film')), action: 'load', by: sam });
    store.receive({ t: 'members', members: [alex, kim], hostId: 'a' });
    expect(kinds().slice(2)).toEqual(['opened:Sam', 'left:Sam']);
    expect(store.get().blocked).toEqual([]);
  });

  it('brings their words back with "Undo", but no old reaction', () => {
    const blocks = setup();
    store.receive({ t: 'reaction', emoji: '😂', by: sam });
    blocks.add(sam);
    expect(store.get().reactions).toEqual([]);
    store.receive({ t: 'chat', message: said('3', sam, 'three', 3) });
    store.receive({ t: 'reaction', emoji: '❤️', by: sam });
    blocks.remove(sam);
    expect(kinds()).toEqual(['one', 'two', 'three']);
    expect([store.get().reactions, store.get().blocked]).toEqual([[], []]);
  });

  it('keeps them out under a new name, and in older messages', () => {
    const blocks = setup();
    blocks.add({ ...sam, pk: 'p1' });
    store.receive({ t: 'members', members: [alex, kim, { ...sam, name: 'Nobody', pk: 'p2' }], hostId: 'a' });
    store.receive({ t: 'chat', message: said('6', { id: 's9', name: 'Nobody', pk: 'p2' }, 'me again', 6) });
    store.receive({ t: 'chat-older', page: 0, messages: [said('0', { id: 'old', name: 'Sam', pk: 'p1' }, 'long ago', 0)] });
    expect(kinds()).toEqual(['two']);
    expect(store.get().blocked).toEqual(['s']);
  });

  it('learns from the messages too who is who', () => {
    const [first, second] = [{ ...sam, pk: 'p1' }, { ...sam, name: 'Nobody', pk: 'p2' }];
    const blocks = setup();
    blocks.add(first);
    // My phone was away meanwhile; only the messages connect the two.
    store.receive(welcome({ members: [alex, { ...second, id: 's9' }], chat: [said('7', second, 'seven', 7), said('8', { ...second, id: 's9' }, 'eight', 8)] }));
    store.receive({ t: 'reaction', emoji: '😂', by: { ...second, id: 's9' } });
    expect([kinds(), store.get().reactions, store.get().blocked]).toEqual([[], [], ['s9']]);
    // Blocked only now: what is already there counts as well, in whatever order it stands.
    const late = createBlocks(plain()).room('friday123');
    store = createRoomStore(() => time++, late);
    store.receive(welcome({ members: [alex, second], chat: [said('1', { ...first, id: 'o' }, 'one', 1), said('2', first, 'two', 2), said('3', second, 'three', 3), said('4', kim, 'four', 4)] }));
    late.add(second);
    expect(kinds()).toEqual(['four']);
    store.receive({ t: 'chat-older', page: 0, messages: [said('0', { id: 'o', name: 'Zed', pk: 'p0' }, 'zero', 0)] });
    expect(kinds()).toEqual(['four']);
  });

  it('tells the screens at once, gives them the same lines while nothing changed, and is quiet once closed', () => {
    const blocks = setup();
    const heard = vi.fn();
    store.subscribe(heard);
    blocks.add(sam);
    expect(heard).toHaveBeenCalledTimes(1);
    const { lines, blocked } = store.get();
    store.link('open');
    expect(store.get().lines).toBe(lines);
    expect(store.get().blocked).toBe(blocked);
    store.close();
    blocks.remove(sam);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('knows what somebody said last, blocked or not, for a report', () => {
    const blocks = setup();
    store.receive({ t: 'chat', message: { ...said('3', sam, '', 3), image: 'x' } as never });
    store.receive({ t: 'chat', message: { ...said('4', sam, 'gone', 4), deleted: { by: sam } } as never });
    store.receive({ t: 'chat', message: { ...said('5', sam, 'only you', 5), to: alex } });
    blocks.add(sam);
    expect(store.linesBy(sam, 5)).toEqual(['one', '🖼️', 'only you']);
    expect(store.linesBy(sam, 1)).toEqual(['only you']);
    expect(store.linesBy(alex, 5)).toEqual([]);
  });

  it('writes down who switched the party lights, and nothing for any other setting', () => {
    store.receive(welcome());
    store.receive({ t: 'settings', settings: { waitForAll: true, name: 'Friday crew' } } as ServerMessage);
    expect(store.get().lines).toEqual([]);
    store.receive({ t: 'settings', settings: { waitForAll: true, party: true }, by: sam } as ServerMessage);
    expect(store.get().settings.party).toBe(true);
    expect(store.get().lines).toMatchObject([{ kind: 'party', who: sam, on: true }]);
    store.receive({ t: 'settings', settings: { waitForAll: true }, by: sam } as ServerMessage);
    expect(store.get().lines).toMatchObject([{ on: true }, { kind: 'party', on: false }]);
  });

  it('says a new pin in the chat, not the ones an old video brings back, and shows only those of the video that is on', () => {
    store.receive(welcome({ state: at(item('i1'), true) }));
    const pin = (id: string, second: number, by = sam) => ({ id, at: second, by: { id: by.id, name: by.name } });
    store.receive({ t: 'pins', pins: { itemId: 'i1', pins: [pin('p1', 0)] } });
    expect(store.get().lines).toMatchObject([{ kind: 'pin', who: { name: 'Sam' }, item: 'i1', second: 0, note: null }]);
    store.receive({ t: 'pins', pins: { itemId: 'i1', pins: [pin('p1', 0), pin('p2', 90), pin('p3', 200)] } });
    expect(store.get().lines).toHaveLength(1);
    expect(pinsNow(store.get()).map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    store.receive({ t: 'pins', pins: { itemId: 'i1', pins: [pin('p2', 90)] } });
    expect([store.get().lines.length, pinsNow(store.get()).length]).toEqual([1, 1]);
    store.receive({ t: 'state', state: at(item('i2')), action: 'next', by: system });
    expect(pinsNow(store.get())).toEqual([]);
  });

  it('says when a film time is set or taken away, and once it is that time', () => {
    store.receive(welcome({ settings: { waitForAll: true, startsAt: Date.now() + 60_000 } }));
    expect(store.get().lines).toEqual([]);
    const settings = (startsAt?: number) => store.receive({ t: 'settings', settings: { waitForAll: true, ...(startsAt === undefined ? {} : { startsAt }) } });
    settings(9e12);
    settings(9e12);
    settings();
    settings(1);
    settings();
    expect(store.get().lines.map((l) => l.kind === 'film' && [l.start !== null, l.begun])).toEqual([[true, false], [false, false], [true, false], [false, true]]);
  });
});
