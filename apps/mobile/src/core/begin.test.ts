import type { Member, PlaybackState, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { onceIn } from './begin.ts';
import { createRoomStore } from './room-store.ts';

const kim: Member = { id: 'k', name: 'Kim' };
const item: QueueItem = { id: 'q', title: null, by: 'Kim', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } };
const welcome = (on: QueueItem | null, queue: QueueItem[] = []): ServerMessage => ({
  t: 'welcome', you: 'k', state: { item: on, paused: true, position: 0, rate: 1, updatedAt: 0 } satisfies PlaybackState, queue, members: [kim], hostId: 'k', chat: [],
});
function setup() {
  const store = createRoomStore(() => 0);
  const acts: string[] = [];
  onceIn(store, () => acts.push(store.get().place));
  return { store, acts };
}

describe('what a room begins with', () => {
  it('begins as soon as I am in, and only once', () => {
    const { store, acts } = setup();
    expect(acts).toEqual([]);
    store.receive(welcome(null));
    store.receive(welcome(null));
    expect(acts).toEqual(['in']);
  });

  it('does not begin where something is on or waits already', () => {
    for (const message of [welcome(item), welcome(null, [item])]) {
      const { store, acts } = setup();
      store.receive(message);
      store.receive(welcome(null));
      expect(acts).toEqual([]);
    }
  });

  it('does not begin where I was turned away', () => {
    const { store, acts } = setup();
    store.receive({ t: 'error', code: 'room_full' });
    store.receive(welcome(null));
    expect(acts).toEqual([]);
  });
});
