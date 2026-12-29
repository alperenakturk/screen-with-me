import type { Member, PlaybackState } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { countOf, nextLook } from './count.ts';

const sam: Member = { id: 's', name: 'Sam', avatar: 'detective' };
const kim: Member = { id: 'm', name: 'Kim', avatar: 'chef' };
const now = 1_000_000;
const film = (over: Partial<PlaybackState> = {}, media: object = { kind: 'youtube', id: 'aqz-KE-bpKQ' }) => ({
  item: { id: 'i', media, title: null, by: 'Sam' }, paused: false, position: 0, rate: 1, updatedAt: now + 3000, ...over,
} as PlaybackState);

describe('3-2-1 before a video starts', () => {
  it('counts the last three seconds, and before them says that the video is loading', () => {
    const at = (left: number) => countOf(film({ updatedAt: now + left }), [sam, kim], now);
    expect([at(8000), at(3001), at(3000), at(2001), at(2000), at(1), at(0), at(-500)]).toEqual(['load', 'load', 3, 3, 2, 1, null, null]);
  });

  it('counts in the middle of a video too, when somebody is back', () => {
    expect(countOf(film({ position: 700 }), [sam, kim], now)).toBe(3);
  });

  it('says nothing before the server has told the time, however wrong the phone is, and looks again at once', () => {
    expect(countOf(film(), [sam, kim], null)).toBeNull();
    expect(nextLook(film(), null)).toBeLessThanOrEqual(150);
    expect(nextLook(film({ paused: true }), null)).toBeNull();
    expect(nextLook(null, null)).toBeNull();
  });

  it('says nothing alone (that is only loading), for a Short, for a paused room, or beside a TV and people who are away', () => {
    expect(countOf(film(), [kim], now)).toBeNull();
    expect(countOf(film({}, { kind: 'youtube', id: 'aqz-KE-bpKQ', short: true }), [sam, kim], now)).toBeNull();
    expect(countOf(film({ paused: true }), [sam, kim], now)).toBeNull();
    expect(countOf(film(), [{ ...sam, away: true }, kim], now)).toBeNull();
    expect(countOf(film(), [{ ...sam, tv: true }, kim], now)).toBeNull();
    expect(countOf(null, [sam, kim], now)).toBeNull();
  });

  it('knows when to look again: at the next number, and once more at the start', () => {
    const look = (left: number) => nextLook(film({ updatedAt: now + left }), now);
    expect([look(8000), look(3000), look(2500), look(400)]).toEqual([5000, 1000, 500, 400]);
    expect([look(0), look(-10)]).toEqual([null, null]);
    expect(nextLook(film({ paused: true }), now)).toBeNull();
  });
});
