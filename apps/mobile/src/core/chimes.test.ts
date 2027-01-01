import type { Member } from '@swm/shared/protocol';
import { beforeEach, describe, expect, it } from 'vitest';
import { CHIMES, chimeOf, createRing, LOUDNESS, loudOf } from './chimes.ts';
import { createRoomStore, type RoomState, type RoomStore } from './room-store.ts';

const alex: Member = { id: 'a', name: 'Alex' };
const sam: Member = { id: 's', name: 'Sam' };
const kim: Member = { id: 'k', name: 'Kim' };
const short = (id: string) => ({ id, title: null, by: 'Alex', media: { kind: 'youtube' as const, id: 'dQw4w9WgXcQ', short: true as const } });
const at = (item: ReturnType<typeof short> | null) => ({ item, paused: false, position: 0, rate: 1, updatedAt: 0 });

let store: RoomStore;
const after = (act: () => void) => { const before: RoomState = store.get(); act(); return chimeOf(before, store.get(), 10); };
beforeEach(() => {
  let time = 1;
  store = createRoomStore(() => time++);
  store.link('open');
  store.receive({ t: 'welcome', you: 'a', state: at(null), queue: [], members: [alex, sam], hostId: 'a', chat: [{ id: '0', by: sam, text: 'old', at: 1 }] });
});

describe('what is heard', () => {
  it('is somebody who comes and somebody who goes', () => {
    expect(after(() => store.receive({ t: 'members', members: [alex, sam, kim], hostId: 'a' }))).toBe('join');
    expect(after(() => store.receive({ t: 'members', members: [alex, kim], hostId: 'a' }))).toBe('leave');
  });
  it('is a word and an emoji from the others, never my own', () => {
    expect(after(() => store.receive({ t: 'chat', message: { id: '1', by: sam, text: 'hi', at: 2 } }))).toBe('message');
    expect(after(() => store.receive({ t: 'chat', message: { id: '2', by: alex, text: 'hi', at: 3 } }))).toBeNull();
    expect(after(() => store.receive({ t: 'reaction', emoji: '😂', by: sam }))).toBe('reaction');
    expect(after(() => store.receive({ t: 'reaction', emoji: '😂', by: alex }))).toBeNull();
  });
  it('is the next Short, not the first one', () => {
    expect(after(() => store.receive({ t: 'state', state: at(short('1')), action: 'load', by: sam }))).toBeNull();
    expect(after(() => store.receive({ t: 'state', state: at(short('2')), action: 'next', by: sam }))).toBe('next_short');
  });
  it('is nothing of what was there when I came in, or came back', () => {
    const fresh = createRoomStore(() => 1);
    const before = fresh.get();
    fresh.receive({ t: 'welcome', you: 'a', state: at(short('1')), queue: [], members: [alex, sam], hostId: 'a', chat: [{ id: '0', by: sam, text: 'old', at: 1 }] });
    expect(chimeOf(before, fresh.get(), 1)).toBeNull();
    const line = store.get();
    store.link('reconnecting');
    store.receive({ t: 'welcome', you: 'a2', state: at(null), queue: [], members: [{ ...alex, id: 'a2' }, sam, kim], hostId: 'a2', chat: [{ id: '0', by: sam, text: 'old', at: 1 }, { id: '9', by: sam, text: 'while I was gone', at: 5 }] });
    expect(chimeOf(line, store.get(), 10)).toBeNull();
  });
});

describe('how loud and how often', () => {
  it('is quiet beside a film', () => {
    for (const chime of CHIMES) expect(loudOf(chime, true, 'full'), chime).toBeLessThan(loudOf(chime, false, 'full'));
    expect(loudOf('message', true, 'low')).toBeGreaterThan(0);
  });
  it('is as loud as I want it, each step louder than the one before, off is silent', () => {
    for (const film of [true, false]) {
      const steps = LOUDNESS.map((step) => loudOf('join', film, step));
      expect(steps[0]).toBe(0);
      for (const [i, one] of steps.slice(1).entries()) expect(one).toBeGreaterThan(steps[i]!);
    }
    expect(loudOf('join', false, 'full')).toBe(1);
  });
  it('is one sound for many people who come at once, and never a storm', () => {
    const ring = createRing();
    expect([ring('join', 0), ring('join', 500), ring('join', 3100)]).toEqual([true, false, true]);
    const busy = createRing();
    expect((['join', 'leave', 'message', 'reaction', 'next_short', 'error'] as const).map((chime, i) => busy(chime, i * 10))).toEqual([true, true, true, false, false, false]);
  });
});
