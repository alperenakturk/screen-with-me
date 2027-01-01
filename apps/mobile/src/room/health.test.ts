import { describe, expect, it } from 'vitest';
import { healthOf, type Facts } from './health.ts';

const well: Facts = { link: 'open', rtt: 80, playable: true, paused: false, video: { blocked: false, problem: null, over: false }, room: 60, here: 60.2, loading: false, quiet: false, wordAgo: 300 };
const found = (part: Partial<Facts>) => healthOf({ ...well, ...part }).map(({ part: name, state, fix }) => (fix ? `${name} ${state} ${fix}` : `${name} ${state}`));

describe('something is wrong', () => {
  it('looks at line, video, togetherness and sound in turn', () => {
    expect(found({})).toEqual(['line good', 'video good', 'step good', 'sound good']);
  });

  it('stops at the first thing that is wrong: the rest hangs on it', () => {
    expect(found({ link: 'reconnecting' })).toEqual(['line off retry']);
    expect(found({ video: { blocked: false, problem: 'stuck', over: false }, here: null, quiet: true })).toEqual(['line good', 'video stuck again']);
  });

  it('a slow line is said, and the rest is still looked at', () => {
    expect(found({ rtt: 1500 })).toEqual(['line slow', 'video good', 'step good', 'sound good']);
    expect(found({ rtt: null })).toEqual(['line good', 'video good', 'step good', 'sound good']);
  });

  it('knows why there is no video', () => {
    expect(found({ playable: false })).toEqual(['line good', 'video none']);
    expect(found({ video: { blocked: false, problem: 'refused', over: false } })).toEqual(['line good', 'video refused']);
    expect(found({ video: { blocked: true, problem: null, over: false } })).toEqual(['line good', 'video tap']);
    expect(found({ video: { blocked: false, problem: null, over: true } })).toEqual(['line good', 'video over']);
  });

  it('whoever left the video is told so, not that it is broken', () => {
    expect(found({ video: { blocked: false, problem: null, over: false, left: true }, here: null })).toEqual(['line good', 'video left join']);
  });

  it('a video that still loads is not "behind"', () => {
    expect(found({ loading: true, here: 40 })).toEqual(['line good', 'video loading again']);
    expect(found({ loading: true, paused: true })).toEqual(['line good', 'video good', 'step good', 'sound good']);
  });

  it('a page that has not said a word for long is opened anew', () => {
    expect(found({ here: null })).toEqual(['line good', 'video silent again']);
    expect(found({ wordAgo: null })).toEqual(['line good', 'video silent again']);
    expect(found({ wordAgo: 6000 })).toEqual(['line good', 'video silent again']);
  });

  it('behind or ahead of the others, but only while it plays', () => {
    expect(found({ here: 55 })).toEqual(['line good', 'video good', 'step behind again']);
    expect(found({ here: 64 })).toEqual(['line good', 'video good', 'step ahead again']);
    expect(found({ here: 58.6 })).toEqual(['line good', 'video good', 'step good', 'sound good']);
    expect(found({ paused: true, here: 58 })).toEqual(['line good', 'video good', 'step good', 'sound good']);
    expect(healthOf({ ...well, here: 55 }).at(-1)?.seconds).toBe(5);
  });

  it('hears that the sound of the player is off', () => {
    expect(found({ quiet: true })).toEqual(['line good', 'video good', 'step good', 'sound off']);
  });
});
