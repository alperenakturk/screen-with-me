import type { Member, PlaybackState } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { createRoomStore, type RoomState } from '../core/room-store.ts';
import { jumpOf, type Jump } from './jump.ts';

const sam: Member = { id: 's', name: 'Sam', avatar: 'detective' };
const kim: Member = { id: 'm', name: 'Kim', avatar: 'chef' };
const NOW = 1_000_000;
const item = (id: string, short = false) => ({ id, media: { kind: 'youtube', id: 'aqz-KE-bpKQ', ...(short ? { short: true } : {}) }, title: null, by: 'Sam' });
const at = (position: number, over: Partial<PlaybackState> = {}) => ({ item: item('i'), paused: true, position, rate: 1, updatedAt: NOW, ...over }) as PlaybackState;
const room = (playback: PlaybackState | null, last: RoomState['last'] = null): RoomState => ({ ...createRoomStore(() => 0).get(), place: 'in', me: 'm', members: [sam, kim], playback, last });
const seek = (from: PlaybackState | null, to: PlaybackState, by: Member | null, before: Jump | null = null, now = NOW) => jumpOf(room(from), room(to, { action: 'seek', by }), before, now);

describe('a jump that can be undone', () => {
  it('says who went where, and from where', () => {
    expect(seek(at(100), at(760), sam)).toEqual({ by: sam, from: 100, to: 760, at: NOW });
    expect(seek(at(100, { paused: false, updatedAt: NOW - 10_000 }), at(20, { paused: false }), kim)).toMatchObject({ by: kim, from: 110, to: 20 });
  });

  it('is none: a tiny one, a new video, a Short, the room itself, a pause', () => {
    expect(seek(at(100), at(103), sam)).toBeNull();
    expect(seek(at(100), at(0, { item: item('other') } as Partial<PlaybackState>), sam)).toBeNull();
    expect(seek(null, at(300), sam)).toBeNull();
    expect(seek(at(2, { item: item('i', true) } as Partial<PlaybackState>), at(30, { item: item('i', true) } as Partial<PlaybackState>), sam)).toBeNull();
    expect(seek(at(100), at(760), null)).toBeNull();
    expect(jumpOf(room(at(100)), room(at(760), { action: 'pause', by: sam }), null, NOW)).toBeUndefined();
  });

  it('several in a row of one person are one: undo goes back to where it all began', () => {
    const first = seek(at(100), at(760), sam)!;
    expect(seek(at(760), at(500), sam, first, NOW + 3000)).toEqual({ by: sam, from: 100, to: 500, at: NOW + 3000 });
    expect(seek(at(760), at(500), kim, first, NOW + 3000)).toMatchObject({ by: kim, from: 760 });
    // Long after the first one it is a jump of its own.
    expect(seek(at(760), at(500), sam, first, NOW + 60_000)).toMatchObject({ from: 760 });
  });

  it('the way back is none, whoever takes it', () => {
    const first = seek(at(100), at(760), sam)!;
    expect(seek(at(762), at(100), kim, first, NOW + 2000)).toBeNull();
    expect(seek(at(762), at(101), sam, first, NOW + 2000)).toBeNull();
  });
});
