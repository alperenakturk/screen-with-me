import type { Member } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { AGAIN_MS, BEAT_MS, GONE_MS, handOf, heldOf, untilBeat } from './touch.ts';

const me: Member = { id: 'me', name: 'Kim' };
const sam: Member = { id: 's', name: 'Sam' };
const alex: Member = { id: 'a', name: 'Alex' };
const nobody = () => false;

describe('whose hand I can hold', () => {
  it('is the other one, in a room of exactly two', () => {
    expect(handOf([me, sam], 'me', nobody)).toBe('s');
    expect(handOf([me], 'me', nobody)).toBeNull();
    expect(handOf([me, sam, alex], 'me', nobody)).toBeNull();
  });
  it('is nobody whose phone is locked, and nobody I have blocked', () => {
    expect(handOf([me, { ...sam, away: true }], 'me', nobody)).toBeNull();
    expect(handOf([{ ...me, away: true }, sam], 'me', nobody)).toBeNull();
    expect(handOf([me, sam], 'me', (m) => m.id === 's')).toBeNull();
  });
  it('is nobody before I am in', () => {
    expect(handOf([sam, alex], 'me', nobody)).toBeNull();
    expect(handOf([me, sam], null, nobody)).toBeNull();
  });
});

it('knows who holds', () => {
  expect([heldOf(false, false), heldOf(true, false), heldOf(false, true), heldOf(true, true)]).toEqual(['none', 'mine', 'theirs', 'both']);
});

describe('the beat', () => {
  it('falls on the same moment of the room for both, whenever each of them began', () => {
    const [mine, theirs] = [1_798_440_000_123, 1_798_440_000_698];
    expect((mine + untilBeat(mine)) % BEAT_MS).toBe(0);
    expect((theirs + untilBeat(theirs)) % BEAT_MS).toBe(0);
  });
  it('is never due at once: the one before has just been', () => {
    expect(untilBeat(BEAT_MS * 5)).toBe(BEAT_MS);
    expect(untilBeat(BEAT_MS * 5 - 1)).toBe(1);
  });
  it('ends when a word gets lost twice', () => {
    expect(GONE_MS).toBeGreaterThan(AGAIN_MS * 2);
  });
});
