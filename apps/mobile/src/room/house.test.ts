import type { Member, PlaybackState } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { createRoomStore, type RoomState } from '../core/room-store.ts';
import { houseLit } from './house.ts';

const sam: Member = { id: 's', name: 'Sam' };
const playback = (over: Partial<PlaybackState> = {}): PlaybackState => ({
  item: { id: 'i', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Sam' }, paused: true, position: 5, rate: 1, updatedAt: 0, ...over,
} as PlaybackState);
const room = (over: Partial<RoomState> = {}): RoomState => ({ ...createRoomStore(() => 0).get(), place: 'in', me: 'm', hostId: 's', members: [sam], playback: playback(), ...over });
const hold = (why: string) => room({ playback: playback({ hold: { why, by: 'Sam' } } as Partial<PlaybackState>) });

describe('the lights of the house', () => {
  it('stay as they are while somebody chooses a video with cards', () => {
    const both = { round: { id: 'r1', by: 'Sam', cards: [], in: ['s'] }, mine: '--' };
    expect(houseLit(room({ both }), false, null)).toBe(houseLit(room(), false, null));
  });

  it('come on when somebody pauses, says why, or the film is over or still to come', () => {
    expect(houseLit(room(), false, null)).toBe(true);
    expect(houseLit(hold('tea'), false, null)).toBe(true);
    expect(houseLit(room({ finished: true }), false, null)).toBe(true);
    expect(houseLit(room({ settings: { ...room().settings, startsAt: 9e12 } }), false, null)).toBe(true);
    // Somebody knocks meanwhile: the pause goes on.
    expect(houseLit(room({ knocks: [{ id: 'k', name: 'Alex' }] as RoomState['knocks'] }), false, null)).toBe(true);
  });

  it('stay off while it plays, loads, waits for somebody, counts down or the line is gone', () => {
    expect(houseLit(room({ playback: playback({ paused: false }) }), false, null)).toBe(false);
    expect(houseLit(room({ waiting: ['s'] }), false, null)).toBe(false);
    expect(houseLit(hold('friend'), false, null)).toBe(false);
    expect(houseLit(room(), false, 2)).toBe(false);
    expect(houseLit(room(), true, null)).toBe(false);
    expect(houseLit(room({ playback: null }), false, null)).toBe(false);
  });
});
