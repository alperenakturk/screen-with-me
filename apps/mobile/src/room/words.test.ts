import type { Member } from '@swm/shared/protocol';
import type { RoomState } from '../core/room-store.ts';
import { setLanguage } from '../texts/index.ts';
import { describe, expect, it } from 'vitest';
import { cameWords, lineWords, mayOf, mayRemove, noticeWords, noWords, rowWords, stateWords, timeWords, pictureWords } from './words.ts';

const sam: Member = { id: 'sam', name: 'Sam' };

describe('the words of a room', () => {
  it('writes a time', () => {
    expect([-1, 0, 5.9, 65, 3700].map(timeWords)).toEqual(['0:00', '0:00', '0:05', '1:05', '1:01:40']);
  });

  it('writes the small lines, with "you" where it is me', () => {
    const at = { id: 'l', at: 1 };
    const opened = { ...at, kind: 'opened', item: 'i1', title: 'Night train', from: null } as const;
    expect([
      lineWords({ ...at, kind: 'came', who: sam }, 'me'), lineWords({ ...at, kind: 'host', who: sam }, 'sam'), lineWords({ ...at, kind: 'host', who: sam }, 'me'),
      lineWords({ ...opened, who: sam }, 'me'), lineWords({ ...opened, who: sam }, 'sam'), lineWords({ ...opened, who: null }, 'me'), lineWords({ ...opened, who: sam, title: null }, 'me'),
    ]).toEqual(['Sam came in', 'You are the host now', 'Sam is the host now', 'Sam started “Night train”', 'You started “Night train”', 'Next from the queue: “Night train”', 'Sam started a video']);
  });

  it('says who came into voice and who left it', () => {
    const line = (on: boolean) => lineWords({ id: 'l', at: 1, kind: 'voice', who: sam, on }, 'me');
    expect([line(true), line(false)]).toEqual(['Sam joined voice', 'Sam left voice']);
  });

  it('promises new videos at once only where the queue has room for them', () => {
    const queue = (n: number, feed = false) => Array.from({ length: n }, (_, i) => ({ id: `${i}`, by: 'Sam', title: null, media: { kind: 'youtube', id: 'x' }, ...(feed ? { feed } : {}) })) as unknown as RoomState['queue'];
    expect([cameWords('shorts', queue(0)), cameWords('shorts', queue(2)), cameWords('videos', queue(1)), cameWords('shorts', queue(8, true))]).toEqual([
      'New Shorts are coming into the queue', 'New Shorts are coming into the queue', 'New videos are coming into the queue', 'New Shorts are coming into the queue',
    ]);
    expect([cameWords('shorts', queue(3)), cameWords('videos', queue(2))]).toEqual(Array(2).fill('New ones come by themselves when the queue runs low'));
  });

  it('says that a phone was never here, not who it is', () => {
    expect(lineWords({ id: 'l', at: 1, kind: 'came', who: { ...sam, first: true } }, 'me')).toBe('Sam came in, for the first time');
    expect(lineWords({ id: 'l', at: 1, kind: 'left', who: { ...sam, first: true } }, 'me')).toBe('Sam left');
    const door = { kind: 'door', id: 'k', name: 'Max', more: 0, first: true } as const;
    expect(noticeWords(door, 'me')).toBe('Max is at the door, for the first time');
    expect(noticeWords({ ...door, more: 2 }, 'me')).toBe('Max is at the door, for the first time. 2 more waiting');
  });

  it('says from where a video goes on, and who changed the queue', () => {
    const at = { id: 'l', at: 1, who: sam, item: 'i1', title: 'Night train' } as const;
    expect(lineWords({ ...at, kind: 'opened', from: 2470 }, 'me')).toBe('Sam started “Night train”. It goes on from 41:10.');
    const q = { ...at, kind: 'queued', count: 1 } as const;
    expect([
      lineWords({ ...q, what: 'add' }, 'me'), lineWords({ ...q, what: 'add' }, 'sam'), lineWords({ ...q, what: 'add', title: null }, 'me'), lineWords({ ...q, what: 'add', count: 4 }, 'me'),
      lineWords({ ...q, what: 'remove' }, 'me'), lineWords({ ...q, what: 'remove', title: null }, 'sam'), lineWords({ ...q, what: 'move' }, 'me'), lineWords({ ...q, what: 'move' }, 'sam'),
    ]).toEqual([
      'Sam put “Night train” in the queue', 'You put “Night train” in the queue', 'Sam put a video in the queue', 'Sam put 4 videos in the queue',
      'Sam took “Night train” out of the queue', 'You took a video out of the queue', 'Sam changed the order of the queue', 'You changed the order of the queue',
    ]);
  });

  it('says who pinned which moment', () => {
    const line = { id: 'l', at: 1, kind: 'pin', who: sam, item: 'i1', second: 253.4, note: null } as const;
    expect([lineWords(line, 'me'), lineWords(line, 'sam'), lineWords({ ...line, note: 'the squirrel!' }, 'me')]).toEqual(['Sam pinned 4:13', 'You pinned 4:13', 'Sam pinned 4:13: “the squirrel!”']);
  });

  it('says who switched the party lights', () => {
    const line = { id: 'l', at: 1, kind: 'party', who: sam } as const;
    expect([lineWords({ ...line, on: true }, 'me'), lineWords({ ...line, on: true }, 'sam'), lineWords({ ...line, on: false }, 'me'), lineWords({ ...line, on: false }, 'sam')])
      .toEqual(['Sam turned the party lights on', 'You turned the party lights on', 'Sam turned the party lights off', 'You turned the party lights off']);
  });

  it('offers no "remove" for the host whose place I hold', () => {
    expect([mayRemove(sam), mayRemove({ ...sam, away: true }), mayRemove({ ...sam, away: true, owner: true })]).toEqual([true, true, false]);
  });

  it('says what somebody is busy with; a host with a locked phone is still the host', () => {
    const room = { waiting: ['sam'], hostId: 'alex', blocked: [] };
    expect(stateWords(sam, room)).toBe('Video loading');
    expect(stateWords({ ...sam, slow: true }, { ...room, waiting: [] })).toBe('Video loading');
    expect(stateWords({ ...sam, first: true }, { ...room, waiting: [] })).toBe('First time here');
    expect(stateWords({ ...sam, ad: true }, room)).toBe('Advert');
    expect(stateWords({ ...sam, away: true, owner: true }, room)).toBe('Host, Away');
    expect(stateWords({ ...sam, id: 'alex' }, room)).toBe('Host');
    expect(stateWords(sam, { waiting: [], hostId: null, blocked: [] })).toBe('');
    expect(stateWords({ ...sam, away: true }, { ...room, blocked: [sam.id] })).toBe('Blocked, Away');
  });

  it('says who is in voice, who talks and whom I cannot hear', () => {
    const room = { waiting: [], hostId: null, blocked: [] };
    const talks = { ...sam, voice: { mic: true } };
    const said = (m: Member, talking: string[] = [], unreached: string[] = []) => stateWords(m, room, { talking, unreached });
    expect(said(sam)).toBe('');
    expect(said(talks)).toBe('In voice');
    expect(said(talks, ['sam'])).toBe('Talking');
    expect(said({ ...sam, voice: { mic: false } })).toBe('Listening');
    expect(said(talks, [], ['sam'])).toBe('In voice, not connected to you');
    expect(stateWords(talks, { ...room, hostId: 'sam' })).toBe('Host, In voice');
    expect(stateWords(talks, { ...room, blocked: ['sam'] })).toBe('Blocked');
  });

  it('knows who may do what', () => {
    const settings = { waitForAll: true, hostOnly: true, lockQueue: true, noReactions: true };
    expect(mayOf({ settings, hostId: 'sam', me: 'me' })).toEqual({ host: false, steer: false, queue: false, feed: false, react: false });
    expect(mayOf({ settings, hostId: 'me', me: 'me' })).toMatchObject({ host: true, steer: true, queue: true });
    // Adding one is not starting a row of them.
    expect(mayOf({ settings: { waitForAll: true, feedHostOnly: true }, hostId: 'sam', me: 'me' })).toMatchObject({ queue: true, feed: false });
    expect(mayOf({ settings: { waitForAll: true }, hostId: null, me: null })).toEqual({ host: false, steer: true, queue: true, feed: true, react: true });
  });

  it('says what keeps the queue filled: a topic in my language, no words of somebody I blocked', () => {
    const row = { kind: 'shorts', label: 'Hayvanlar', source: { kind: 'pool', pool: 'animals' }, by: 'sam', paused: false, steers: 0 } as const;
    const typed = { ...row, kind: 'videos', label: 'lofi', source: { kind: 'topic', q: 'lofi' } } as const;
    const open = { settings: { waitForAll: true }, hostId: 'alex' };
    expect(rowWords({ ...open, feed: null, blocked: [] })).toBeNull();
    expect(rowWords({ ...open, feed: row, blocked: ['sam'] })).toBe('Animals: new Shorts keep coming');
    expect(rowWords({ ...open, feed: typed, blocked: [] })).toBe('lofi: new videos keep coming');
    expect(rowWords({ ...open, feed: typed, blocked: ['sam'] })).toBe('new videos keep coming');
    expect(rowWords({ ...open, feed: { ...row, paused: true }, blocked: [] })).toBe('Animals: no new ones for now');
    // Sam's phone fills it, and only the host may add.
    expect(rowWords({ settings: { waitForAll: true, lockQueue: true }, hostId: 'alex', feed: row, blocked: [] })).toBe('Animals: waits, only the host adds here');
    expect(rowWords({ settings: { waitForAll: true, lockQueue: true }, hostId: 'sam', feed: row, blocked: [] })).toBe('Animals: new Shorts keep coming');
  });

  it('has a sentence for every "no", and none for what the app asks again by itself', () => {
    expect([noWords('not_host'), noWords('queue_full'), noWords('table_own')]).toEqual(['Only the host can do that here', 'The queue is full', 'That did not work']);
    expect(noWords('join_busy')).toBeNull();
  });
});

describe('a picture told in words', () => {
  it('beside words it is only a note, alone it is a sentence about whoever sent it', () => {
    expect(pictureWords('From my garden', false)).toBe('(picture)');
    expect(pictureWords('From my garden', true)).toBe('(picture)');
    expect([pictureWords('', false), pictureWords('', true)]).toEqual(['sent a picture', 'sent a picture']);
    setLanguage('tr');
    expect([pictureWords('', false), pictureWords('', true), pictureWords('Bak', false)]).toEqual(['bir resim yolladı', 'bir resim yolladın', '(resim)']);
    setLanguage('en');
  });
});
