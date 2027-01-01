import { describe, expect, it } from 'vitest';
import { jumpOf, type Jump, type JumpRoom } from './jump.ts';
import type { Member, PlaybackState } from './protocol.ts';

const sam: Member = { id: 's', name: 'Sam', avatar: 'detective' };
const kim: Member = { id: 'm', name: 'Kim', avatar: 'chef' };
const NOW = 1_000_000;
const item = (id: string, short = false) => ({ id, media: { kind: 'youtube', id: 'aqz-KE-bpKQ', ...(short ? { short: true } : {}) }, title: null, by: 'Sam' });
const at = (position: number, over: Partial<PlaybackState> = {}) => ({ item: item('i'), paused: true, position, rate: 1, updatedAt: NOW, ...over }) as PlaybackState;
const room = (playback: PlaybackState | null, last: JumpRoom['last'] = null): JumpRoom => ({ playback, last });
const seek = (from: PlaybackState | null, to: PlaybackState, by: Member | null, before: Jump | null = null, now = NOW) => jumpOf(room(from), room(to, { action: 'seek', by }), before, now);

describe('a jump that can be undone', () => {
  it('says who went where, and from where', () => {
    expect(seek(at(100), at(760), sam)).toEqual({ by: sam, from: 100, to: 760, at: NOW });
    expect(seek(at(100, { paused: false, updatedAt: NOW - 10_000 }), at(20, { paused: false }), kim)).toMatchObject({ by: kim, from: 110, to: 20 });
  });

  it('is none: a tiny one, a new video, a Short, the room itself, a pause', () => {
    expect(seek(at(100), at(103), sam)).toMatchObject({ small: true });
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

  it('one press of an arrow key (5 s) asks nothing; three of them are a jump, back to where the first began', () => {
    // (The clocks of two computers never agree to the last millisecond.)
    for (const to of [104.9, 105, 105.4, 95, 94.6]) expect(seek(at(100), at(to), sam)).toMatchObject({ small: true });
    const first = seek(at(100), at(105), sam)!;
    const second = seek(at(105), at(110), sam, first, NOW + 300)!;
    expect(second).toEqual({ by: sam, from: 100, to: 110, at: NOW + 300 });
    expect(seek(at(110), at(115), sam, second, NOW + 600)).toEqual({ by: sam, from: 100, to: 115, at: NOW + 600 });
  });

  it('small steps add up however small they are, but only one person\'s', () => {
    const first = seek(at(100), at(102), sam)!;
    const second = seek(at(102), at(104), sam, first, NOW + 300)!;
    expect(second).toMatchObject({ from: 100, small: true });
    expect(seek(at(104), at(107), sam, second, NOW + 600)).toEqual({ by: sam, from: 100, to: 107, at: NOW + 600 });
    expect(seek(at(104), at(107), kim, second, NOW + 600)).toMatchObject({ by: kim, from: 104, small: true });
  });

  it('the way back is none, whoever takes it', () => {
    const first = seek(at(100), at(760), sam)!;
    expect(seek(at(762), at(100), kim, first, NOW + 2000)).toBeNull();
    expect(seek(at(762), at(101), sam, first, NOW + 2000)).toBeNull();
  });
});
