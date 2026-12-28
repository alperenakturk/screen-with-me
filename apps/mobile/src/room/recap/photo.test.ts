import type { Member } from '@swm/shared/protocol';
import { describe, expect, it, vi } from 'vitest';
import { fitted, inFrame, isLate, poseOf, shotOf, type Asked } from './photo.ts';

const me: Member = { id: 'm', name: 'Kim', avatar: 'chef' };
const sam: Member = { id: 's', name: 'Sam', avatar: 'elf', pk: 'sam' };
const jo: Member = { id: 'j', name: 'Jo' };
const asked = (over: Partial<Asked> = {}): Asked => ({ people: [me, sam, jo], members: [me, sam, jo], me: 'm', mine: null, poses: {}, cams: new Map([['m', 'at-m'], ['s', 'at-s']]), blocked: [], ...over });
const names = (a: Asked) => inFrame(a).map((p) => `${p.name}:${p.cam ?? 'face'}`);

describe('who is in the group photo, and how', () => {
  it('a camera that is on, else the face; whoever said "not me" is not there at all', () => {
    expect(names(asked())).toEqual(['Kim:at-m', 'Sam:at-s', 'Jo:face']);
    expect(names(asked({ poses: { s: 'avatar', j: 'out' } }))).toEqual(['Kim:at-m', 'Sam:face']);
  });

  it('what I chose counts at once, before the room has said it back', () => {
    expect(names(asked({ mine: 'out', poses: { m: 'cam' } }))).toEqual(['Sam:at-s', 'Jo:face']);
    expect(poseOf(me, asked({ mine: 'avatar' }))).toBe('avatar');
    expect(poseOf(me, asked({ cams: new Map() }))).toBe('avatar');
  });

  it('a camera I do not see is no picture in my copy', () => {
    expect(names(asked({ cams: new Map([['m', 'at-m']]), poses: { s: 'cam' } }))).toEqual(['Kim:at-m', 'Sam:face', 'Jo:face']);
  });

  it('nobody\'s camera is used once the moment everybody smiled for is over: who opens the recap later sees faces', () => {
    expect([isLate(10_000, 9_000), isLate(10_000, 10_900), isLate(10_000, 13_000)]).toEqual([false, false, true]);
    expect(inFrame(asked({ poses: { m: 'cam', s: 'cam', j: 'out' } }), true).map((p) => `${p.name}:${p.cam ?? 'face'}`)).toEqual(['Kim:face', 'Sam:face']);
  });

  it('whom I blocked is not in it', () => {
    expect(names(asked({ blocked: ['s'] }))).toEqual(['Kim:at-m', 'Jo:face']);
  });

  it('somebody with two tabs is one person, and the more careful answer counts', () => {
    const second: Member = { ...sam, id: 's2' };
    expect(names(asked({ members: [me, sam, second, jo], poses: { s: 'cam', s2: 'out' } }))).toEqual(['Kim:at-m', 'Jo:face']);
    expect(names(asked({ members: [me, sam, second, jo], poses: { s: 'cam', s2: 'avatar' } }))).toEqual(['Kim:at-m', 'Sam:face', 'Jo:face']);
  });
});

describe('taking it', () => {
  it('takes one picture of every camera; one that does not answer is a face', async () => {
    const grab = vi.fn(async (at: string) => (at === 'at-m' ? 'data:m' : null));
    expect((await shotOf(inFrame(asked()), grab, 50)).map((p) => [p.name, p.picture])).toEqual([['Kim', 'data:m'], ['Sam', null], ['Jo', null]]);
    expect(grab).toHaveBeenCalledTimes(2);
  });
  it('does not wait for a camera that hangs, or trip over one that fails', async () => {
    const grab = (at: string) => (at === 'at-m' ? new Promise<string>(() => {}) : Promise.reject(new Error('gone')));
    expect((await shotOf(inFrame(asked()), grab, 30)).map((p) => p.picture)).toEqual([null, null, null]);
  });
  it('a camera too slow for the click is there as it was a second before', async () => {
    const kept = new Map<string, string>();
    const slow = (ms: number, what: string) => () => new Promise<string>((done) => { setTimeout(() => done(what), ms); });
    // Too late for its own second, but not for the next one.
    expect((await shotOf(inFrame(asked()), slow(60, 'data:one'), 20, kept)).map((p) => p.picture)).toEqual([null, null, null]);
    await new Promise((done) => { setTimeout(done, 70); });
    expect((await shotOf(inFrame(asked()), slow(200, 'data:two'), 20, kept)).map((p) => p.picture)).toEqual(['data:one', 'data:one', null]);
    // Whoever changed their mind meanwhile is a face, or gone.
    const changed = inFrame(asked({ mine: 'avatar', poses: { s: 'out' } }));
    expect((await shotOf(changed, slow(200, 'data:two'), 20, kept)).map((p) => [p.name, p.picture])).toEqual([['Kim', null], ['Jo', null]]);
  });
});

describe('words that have to fit', () => {
  it('become smaller first, then end with "…"', () => {
    expect(fitted('Kim', { size: 40, max: 300 })).toEqual({ s: 'Kim', size: 40 });
    const long = fitted('A very long name of a room', { size: 74, max: 600, least: 40 });
    expect(long.s).toBe('A very long name of a room');
    expect(long.size).toBeLessThan(74);
    const cut = fitted('W'.repeat(80), { size: 74, max: 600, least: 40 });
    expect(cut.size).toBe(40);
    expect(cut.s).toMatch(/^W+…$/);
    expect(cut.s.length).toBeLessThan(20);
  });
});
