import type { Member, PlaybackState, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { RECAP_READY_MS, type Recap, type RecapPerson, type RecapShow } from '@swm/shared/recap';
import { beforeEach, describe, expect, it } from 'vitest';
import { createBlocks } from '@swm/shared/blocks';
import { aged, gone, holding, letGo, partOf, stageOf, togetherSec, veiled } from './recap.ts';
import { createRoomStore, type RoomStore } from './room-store.ts';

const alex: Member = { id: 'a', name: 'Alex', avatar: 'chef', pk: 'alex' };
const sam: Member = { id: 's', name: 'Sam', avatar: 'elf', pk: 'sam' };
const person = (name: string, more: Partial<RecapPerson> = {}): RecapPerson => ({ name, chat: 0, reactions: 0, pins: 0, pauses: 0, seeks: 0, sad: 0, laugh: 0, ...more });
const recap: Recap = {
  id: 'r1', from: 1000, to: 9_000_000, watchSec: 7500, videoSec: 7500, videos: 2, titles: ['Night Train'], peak: 2, chat: 9, reactions: 4, pins: 0, pauses: 0, seeks: 0, emojis: [['😂', 4]],
  people: [person('Alex', { avatar: 'chef', chat: 2 }), person('Sam', { avatar: 'elf', chat: 7, reactions: 4, top: '😂', laugh: 4 })],
};
const show: RecapShow = {
  id: 'r1', at: 13_000, by: 'a', now: 10_000, recap, photo: { at: 33_000, take: 1 },
  facts: [{ kind: 'time' }, { kind: 'talker', person: recap.people[1]! }, { kind: 'summary' }],
};
const item: QueueItem = { id: 'q', title: 'Night Train', by: 'Alex', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } };
const playing: PlaybackState = { item, paused: false, position: 0, rate: 1, updatedAt: 0 };

let store: RoomStore;
const plain = () => { const kept = new Map<string, string>(); return { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() }; };
const enter = (more: object = {}) => store.receive({ t: 'welcome', you: 's', state: { ...playing, item: null }, queue: [], members: [alex, sam], hostId: 'a', chat: [], ...more } as ServerMessage);
beforeEach(() => { store = createRoomStore(() => 10_000); });

describe('the recap in the room', () => {
  it('is there for whoever comes in while it runs, and how far the evening is', () => {
    enter({ recapShow: show, recapStatus: { sec: 7500, at: 10_000, shown: true, since: 1000 } });
    expect(store.get()).toMatchObject({ recap: { id: 'r1', by: 'a' }, together: { sec: 7500, shown: true } });
    enter();
    expect(store.get()).toMatchObject({ recap: null, together: null });
  });

  it('begins and ends for everybody', () => {
    enter();
    store.receive({ t: 'recap-show', show });
    expect(store.get().recap?.facts).toHaveLength(3);
    store.receive({ t: 'recap-show', show: null, by: 'a' });
    expect(store.get().recap).toBeNull();
  });

  it('remembers how each wants to be seen, also through "one more"', () => {
    enter({ recapShow: { ...show, photo: { at: 33_000, take: 1, poses: { a: 'out' } } } });
    store.receive({ t: 'recap-pose', id: 's', pose: 'avatar' });
    expect(store.get().recap?.photo?.poses).toEqual({ a: 'out', s: 'avatar' });
    store.receive({ t: 'recap-photo', photo: { at: 60_000, take: 2, poses: { a: 'cam' } } });
    expect(store.get().recap?.photo).toEqual({ at: 60_000, take: 2, poses: { a: 'cam', s: 'avatar' } });
  });

  it('says nothing about poses and photos when no show runs', () => {
    enter();
    const before = store.get();
    store.receive({ t: 'recap-pose', id: 's', pose: 'avatar' });
    store.receive({ t: 'recap-photo', photo: { at: 1, take: 2 } });
    expect(store.get()).toBe(before);
  });

  it('tells the host who asks, until the show begins; whom I blocked asks nothing', () => {
    const blocks = createBlocks(plain()).room('friday123');
    store = createRoomStore(() => 10_000, blocks);
    enter();
    store.receive({ t: 'recap-ask', name: 'Alex' });
    expect(store.get().asked).toMatchObject({ name: 'Alex' });
    store.receive({ t: 'recap-show', show });
    expect(store.get().asked).toBeNull();
    store.receive({ t: 'recap-show', show: null });
    blocks.add(alex);
    store.receive({ t: 'recap-ask', name: 'Alex' });
    expect(store.get().asked).toBeNull();
  });

  it('keeps the earlier evenings, the newest first', () => {
    enter();
    expect(store.get().earlier).toEqual([]);
    store.receive({ t: 'recaps', recaps: [{ ...recap, id: 'old', to: 5 }, { ...recap, id: 'new', to: 9 }] });
    expect(store.get().earlier.map((r) => r.id)).toEqual(['new', 'old']);
  });
});

describe('how long we have been together', () => {
  const told = { sec: 100, at: 10_000, shown: false, since: 0 };
  it('goes on by itself while a video plays and somebody else is here', () => {
    expect(togetherSec({ together: told, playback: playing, members: [alex, sam] }, 40_000)).toBe(130);
    expect(togetherSec({ together: told, playback: { ...playing, paused: true }, members: [alex, sam] }, 40_000)).toBe(100);
    expect(togetherSec({ together: told, playback: playing, members: [alex, { ...sam, away: true }] }, 40_000)).toBe(100);
    expect(togetherSec({ together: null, playback: playing, members: [alex, sam] }, 40_000)).toBe(0);
    expect(RECAP_READY_MS).toBe(2 * 3_600_000);
  });
});

describe('where the show is', () => {
  const at = (now: number, more: Partial<Parameters<typeof partOf>[1]> = {}) => partOf(show, { now, mine: null, crowd: 2, ...more });
  it('counts down, then goes from scene to scene with the room', () => {
    expect(at(10_100)).toEqual({ kind: 'count', left: 3 });
    expect(at(12_900)).toEqual({ kind: 'count', left: 1 });
    expect(at(13_000)).toEqual({ kind: 'scene', scene: 0, done: 0 });
    expect(at(20_500)).toEqual({ kind: 'scene', scene: 1, done: 0.5 });
  });

  it('stays on the last scene until the photo begins', () => {
    expect(at(32_900)).toMatchObject({ kind: 'scene', scene: 2, done: 1 });
    expect(at(33_000)).toEqual({ kind: 'ready', left: 10 });
    expect(at(43_000)).toEqual({ kind: 'smile', left: 3 });
    expect(at(46_000)).toEqual({ kind: 'photo', take: 1 });
  });

  it('has no photo with fewer than two people, and none when it plays for me alone', () => {
    expect(at(46_000, { crowd: 1 })).toMatchObject({ kind: 'scene', scene: 2 });
    expect(partOf({ ...show, photo: undefined }, { now: 46_000, mine: null, crowd: 2 })).toMatchObject({ kind: 'scene', scene: 2 });
  });

  it('goes back and on for me alone, and brings me to the photo with the others', () => {
    expect(at(24_000, { mine: { scene: 0, at: 23_000, held: null } })).toEqual({ kind: 'scene', scene: 0, done: 0.2 });
    expect(at(29_000, { mine: { scene: 0, at: 23_000, held: null } })).toMatchObject({ kind: 'scene', scene: 1 });
    expect(at(29_000, { mine: { scene: 0, at: 23_000, held: 24_000 } })).toEqual({ kind: 'scene', scene: 0, done: 0.2 });
    expect(at(34_000, { mine: { scene: 0, at: 23_000, held: 24_000 } })).toMatchObject({ kind: 'ready' });
  });

  it('a tap goes one scene on or back, a resting finger holds it where it is', () => {
    const second = { kind: 'scene', scene: 1, done: 0.5 } as const;
    expect(gone(second, 1, 3, 100)).toEqual({ scene: 2, at: 100, held: null });
    expect(gone({ ...second, scene: 2 }, 1, 3, 100)).toEqual({ scene: 2, at: 100, held: null });
    expect(gone({ ...second, scene: 0 }, -1, 3, 100)).toEqual({ scene: 0, at: 100, held: null });
    const held = holding(second, 20_500);
    expect(at(25_000, { mine: held })).toEqual(second);
    expect(at(25_500, { mine: letGo(held, 25_000) })).toEqual({ kind: 'scene', scene: 1, done: 0.6 });
  });

  it('waits a moment before "one more" with the picture there is', () => {
    const again = { ...show, photo: { at: 80_000, take: 2 } };
    expect(partOf(again, { now: 78_000, mine: null, crowd: 2 })).toEqual({ kind: 'photo', take: 1 });
    expect(partOf(again, { now: 80_500, mine: null, crowd: 2 })).toEqual({ kind: 'smile', left: 3 });
    expect(partOf(again, { now: 83_000, mine: null, crowd: 2 })).toEqual({ kind: 'photo', take: 2 });
  });
});

describe('whom I blocked', () => {
  it('has neither name nor face in the recap; the numbers stay', () => {
    const { recap: seen, facts } = veiled(show, ['Sam'], 'Somebody');
    expect(seen.people.map((p) => [p.name, p.avatar, p.chat])).toEqual([['Alex', 'chef', 2], ['Somebody', undefined, 7]]);
    expect(facts[1]).toMatchObject({ kind: 'talker', person: { name: 'Somebody', chat: 7 } });
    expect(JSON.stringify([seen, facts])).not.toContain('Sam');
    expect(veiled(show, [], 'Somebody')).toMatchObject({ recap, facts: show.facts });
  });
});

describe('how far the evening is', () => {
  const evening = (more: object = {}) => ({ recap: null, together: { sec: 7100, at: 10_000, shown: false, since: 1 }, playback: playing, members: [alex, sam], ...more });
  it('is ready after two hours together, by its own clock too', () => {
    expect(stageOf(evening(), 10_000)).toEqual({ is: 'early', sec: 7100 });
    expect(stageOf(evening(), 110_000)).toEqual({ is: 'ready', sec: 7200 });
    expect(stageOf(evening({ together: null }), 0)).toEqual({ is: 'early', sec: 0 });
  });
  it('is shown once', () => {
    expect(stageOf(evening({ together: { sec: 9000, at: 0, shown: true, since: 1 } }), 0).is).toBe('shown');
    expect(stageOf(evening({ recap: show }), 0).is).toBe('runs');
  });
});

describe('an earlier evening', () => {
  it('names no videos after 30 days', () => {
    expect(aged(recap, recap.to + 29 * 86_400_000).titles).toEqual(['Night Train']);
    expect(aged(recap, recap.to + 31 * 86_400_000).titles).toEqual([]);
  });
});
