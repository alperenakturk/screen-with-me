import { describe, expect, it } from 'vitest';
import { faultOf, linkAnswer, movesOn } from './video-fault.ts';

describe('why a video does not play', () => {
  it('tells YouTube’s own reasons apart', () => {
    expect(faultOf('youtube', 101)).toEqual({ why: 'refused', sure: true });
    expect(faultOf('youtube', 150)).toEqual({ why: 'refused', sure: true });
    expect(faultOf('youtube', 100)).toEqual({ why: 'gone', sure: true });
    expect(faultOf('youtube', 2)).toEqual({ why: 'gone', sure: true });
    expect(faultOf('youtube', 5)).toEqual({ why: 'stuck', sure: false });
    expect(faultOf('youtube', 153)).toEqual({ why: 'stuck', sure: false });
  });
  it('a file fails for its own reasons', () => {
    expect(faultOf('html5')).toEqual({ why: 'file', sure: true });
    expect(faultOf('radio')).toEqual({ why: 'file', sure: true });
  });
  it('the others only say that something is wrong, and may play on', () => {
    for (const kind of ['vimeo', 'soundcloud', 'tiktok', 'twitch', 'live'] as const) expect(faultOf(kind, 0)).toEqual({ why: 'here', sure: false });
  });
});

describe('what the service says about a pasted link', () => {
  it('reads the answer’s number only', () => {
    expect([200, 400, 404, 401, 403, 429, 500].map(linkAnswer)).toEqual(['there', 'gone', 'gone', 'locked', 'locked', 'unknown', 'unknown']);
  });
});

describe('a video that plays after all', () => {
  const run = (...times: number[]) => {
    const step = movesOn();
    return times.map((t) => step(t));
  };
  it('small steps ahead, twice in a row', () => expect(run(10, 10.3, 10.6)).toEqual([false, false, true]));
  it('a jump is not playing', () => expect(run(0, 42, 42, 42)).toEqual([false, false, false, false]));
  it('one step is not enough', () => expect(run(10, 10.3, 10.3, 10.6)).toEqual([false, false, false, false]));
});
