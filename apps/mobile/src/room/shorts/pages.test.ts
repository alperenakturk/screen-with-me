import { describe, expect, it } from 'vitest';
import type { QueueItem } from '@swm/shared/protocol';
import type { RoomState, Way } from '../../core/room-store.ts';
import { meantBefore, NO_PAGES, pictures, sureBack, swipeOf, turned, type Pages } from './pages.ts';

const short = (n: number): QueueItem => ({ id: `i${n}`, title: null, by: 'Sam', media: { kind: 'youtube', id: `video-000${String(n).padStart(2, '0')}`, short: true } });
const long = (n: number): QueueItem => ({ ...short(n), media: { kind: 'youtube', id: `video-000${String(n).padStart(2, '0')}` } });
const video = (n: number) => (short(n).media as { id: string }).id;
const sam = { id: 'sam', name: 'Sam' };
const room = (item: QueueItem | null, moving: Way | null = null, last: RoomState['last'] = null, queue: QueueItem[] = []) => ({ playback: { item }, player: { moving, shows: null, problem: null }, last, queue }) as unknown as RoomState;
const walk = (...states: RoomState[]) => states.reduce(turned, NO_PAGES);
const steps = ({ at, here }: Pages, from: Pages) => [at - from.here, here - from.here];

describe('turning pages', () => {
  it('my swipe: the window goes at once, the player when the room has answered', () => {
    const first = walk(room(short(1), null, null, [short(2), short(3)]));
    let pages = turned(first, room(short(1), 'next', null, [short(2), short(3)]));
    expect(steps(pages, first)).toEqual([1, 0]);
    // The room's new queue comes before the new Short.
    pages = turned(pages, room(short(1), 'next', null, [short(3)]));
    expect(pictures(pages)).toEqual([{ page: pages.here, video: video(1) }, { page: pages.at, video: video(2) }]);
    // The answer comes while this phone still counts itself as waiting.
    pages = turned(pages, room(short(2), 'next'));
    expect(steps(pages, first)).toEqual([1, 1]);
    pages = turned(pages, room(short(2), null, null, [short(3)]));
    expect(steps(pages, first)).toEqual([1, 1]);
    expect(pictures(pages)).toEqual([1, 2, 3].map((n) => ({ page: pages.at + n - 2, video: video(n) })));
  });

  it('the room says no, or nothing: back to where the player still lies', () => {
    const first = walk(room(short(1)));
    expect(steps([room(short(1), 'next'), room(short(1))].reduce(turned, first), first)).toEqual([0, 0]);
  });

  it('two people swipe at the same moment: one page, not two', () => {
    const first = walk(room(short(1)));
    expect(steps([room(short(1), 'next'), room(short(2), 'next'), room(short(2))].reduce(turned, first), first)).toEqual([1, 1]);
  });

  it('somebody else goes on, and back: told apart by what this phone has seen', () => {
    const first = walk(room(short(1)));
    const on = turned(first, room(short(2)));
    expect(steps(on, first)).toEqual([1, 1]);
    const back = turned(on, room(short(1)));
    expect(steps(back, first)).toEqual([0, 0]);
    // From there on to another one: the old way ahead is gone.
    const other = turned(back, room(short(3)));
    expect(steps(other, first)).toEqual([1, 1]);
    expect([...other.shorts.values()].map((s) => s.id)).toEqual(['i1', 'i3']);
  });

  it('back to one from before I came', () => {
    const first = walk(room(short(5)));
    const asked = turned(first, room(short(5), 'prev'));
    expect(steps(asked, first)).toEqual([0, 0]);
    expect([sureBack(first), sureBack(walk(room(short(4)), room(short(5))))]).toEqual([false, true]);
    for (const answer of [[room(short(4), 'prev'), room(short(4))]]) expect(steps(answer.reduce(turned, asked), first)).toEqual([-1, -1]);
  });

  it('a film is no page; from it to a Short the window jumps', () => {
    const film = walk(room(short(1)), room(short(2)), room(long(3), null, null, [short(4)]));
    expect(film.at).toBe(film.here);
    expect(pictures(film)).toEqual([]);
    const next = turned(film, room(short(4)));
    expect(next.at - film.at).toBeGreaterThan(1);
    expect(next.at).toBe(next.here);
    // Moving on from a film, or to one, turns nothing.
    expect(turned(film, room(long(3), 'next', null, [short(4)]))).toBe(film);
  });

  it('a film next in the queue has no picture to show', () => {
    const pages = walk(room(short(1), null, null, [long(2)]));
    expect(pictures(pages)).toEqual([{ page: pages.here, video: video(1) }]);
  });

  it('the player stays where it is until it has let go of the video before', () => {
    const showing = (state: RoomState, n: number | null, problem: string | null = null) => ({ ...state, player: { ...state.player, shows: n && video(n), problem } }) as RoomState;
    const first = walk(showing(room(short(1)), 1));
    const on = turned(first, showing(room(short(2)), 1));
    expect([on.at, on.here, on.lies].map((page) => page - first.here)).toEqual([1, 1, 0]);
    for (const next of [showing(room(short(2)), 2), showing(room(short(2)), null), showing(room(short(2)), 1, 'refused')]) expect(turned(on, next).lies).toBe(on.here);
    // From a film, and to one.
    const film = turned(on, showing(room(long(3)), 2));
    expect([film.lies, film.at]).toEqual([film.here, film.here]);
    const back = turned(film, showing(room(short(4)), 3));
    expect([back.lies, back.at]).toEqual([film.here, back.here]);
  });

  it('a move right after somebody else\'s, or after the end of a Short, was meant for the one before; my own quick ones count', () => {
    const brought = { by: sam, how: 'next' } as const;
    expect([meantBefore({ brought }, 'me', 100), meantBefore({ brought: null }, 'me', 100)]).toEqual([true, true]);
    expect([meantBefore({ brought }, 'me', 500), meantBefore({ brought }, 'sam', 100)]).toEqual([false, false]);
  });

  it('says who brought the room here, and how', () => {
    const load = { action: 'load', by: sam } as const;
    const first = walk(room(short(1), null, load));
    expect(first.brought).toEqual({ by: sam, how: 'pick' });
    const on = turned(first, room(short(2), null, { action: 'next', by: sam }));
    expect(on.brought).toEqual({ by: sam, how: 'next' });
    // Pausing it afterwards is not bringing it.
    expect(turned(on, room(short(2), null, { action: 'pause', by: sam })).brought).toEqual({ by: sam, how: 'next' });
    expect(turned(on, room(short(1), null, load)).brought).toEqual({ by: sam, how: 'prev' });
    expect(turned(on, room(short(3), null, load)).brought).toEqual({ by: sam, how: 'pick' });
    // It was over, or I have just come in.
    expect(turned(on, room(short(3), null, { action: 'next', by: null })).brought).toBeNull();
    expect(walk(room(short(1))).brought).toBeNull();
  });

  it('nothing changes, nothing is drawn anew', () => {
    const pages = walk(room(short(1)));
    expect(turned(pages, room(short(1)))).toBe(pages);
    const none = walk(room(null));
    expect(turned(none, room(null))).toBe(none);
  });
});

it('a swipe: short and light is enough, a tremble is not, and one can change their mind', () => {
  expect([swipeOf(-16, 0), swipeOf(16, 0), swipeOf(-200, -100)]).toEqual(['next', 'prev', 'next']);
  expect([swipeOf(-8, -900), swipeOf(7, 700)]).toEqual(['next', 'prev']);
  expect([swipeOf(-15, -100), swipeOf(-3, -900), swipeOf(0, 0)]).toEqual([null, null, null]);
  expect(swipeOf(-120, 800)).toBeNull();
});
