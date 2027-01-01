import type { Member, PlaybackState } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { createRoomStore, type RoomState } from '../core/room-store.ts';
import { noticeOf, waits } from './notice.ts';

const sam: Member = { id: 's', name: 'Sam', avatar: 'detective' };
const playback = (over: Partial<PlaybackState> = {}): PlaybackState => ({
  item: { id: 'i', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Sam' }, paused: true, position: 5, rate: 1, updatedAt: 0, ...over,
} as PlaybackState);
const room = (over: Partial<RoomState> = {}): RoomState => ({ ...createRoomStore(() => 0).get(), place: 'in', me: 'm', hostId: 's', members: [sam], playback: playback(), ...over });

describe('what is said above the chat', () => {
  it('says who paused, and offers to play', () => {
    expect(noticeOf(room({ last: { action: 'pause', by: sam } }), false)).toEqual({ kind: 'paused', by: sam, mine: true, own: false });
    expect(noticeOf(room(), false)).toMatchObject({ kind: 'paused', by: null });
    // Moved while paused: that was not the pause.
    expect(noticeOf(room({ last: { action: 'seek', by: sam } }), false)).toMatchObject({ by: null });
  });

  it('says that somebody chooses a video with cards, and that mine wait', () => {
    const round = { id: 'r1', by: 'Sam', cards: [{ id: 'aaaaaaaaaaa', title: 'One' }, { id: 'bbbbbbbbbbb', title: 'Two' }], in: ['s'] };
    const both = { round, mine: null };
    expect(noticeOf(room({ both }), false)).toEqual({ kind: 'both', id: 'r1', by: sam, more: 0 });
    expect(noticeOf(room({ both, playback: playback({ paused: false }) }), false)).toMatchObject({ kind: 'both' });
    expect(noticeOf(room({ both, playback: null }), false)).toMatchObject({ kind: 'both' });
    // Not now: then the room says what it says otherwise.
    expect(noticeOf(room({ both }), false, null, 'r1')).toMatchObject({ kind: 'paused' });
    expect(noticeOf(room({ both: { round: { ...round, in: ['m', 's'] }, mine: 'y-' } }), false)).toEqual({ kind: 'both', id: 'r1', by: null, more: 0 });
    expect(noticeOf(room({ both: { round: { ...round, in: ['m', 's'] }, mine: 'yn' } }), false)).toMatchObject({ kind: 'paused' });
    // A start, a door and a tap for the sound come first.
    expect(noticeOf(room({ both }), false, 2)).toMatchObject({ kind: 'count' });
    expect(noticeOf(room({ both, playback: playback({ paused: false }), player: { ...room().player, blocked: true } }), false)).toEqual({ kind: 'sound' });
  });

  it('offers the way back after a jump, for a moment', () => {
    const jump = { by: sam, from: 100, to: 760, at: 0 };
    const playing = { playback: playback({ paused: false }) };
    expect(noticeOf(room(playing), false, null, null, jump)).toEqual({ kind: 'jumped', by: sam, from: 100, to: 760, mine: true });
    expect(noticeOf(room({ last: { action: 'pause', by: sam } }), false, null, null, jump)).toMatchObject({ kind: 'jumped' });
    expect(noticeOf(room({ ...playing, settings: { waitForAll: true, hostOnly: true } }), false, null, null, jump)).toMatchObject({ mine: false });
    // The phone wants a tap for the sound first, and a start counts down.
    expect(noticeOf(room({ ...playing, player: { ...room().player, blocked: true } }), false, null, null, jump)).toEqual({ kind: 'sound' });
    expect(noticeOf(room(playing), false, 2, null, jump)).toMatchObject({ kind: 'count' });
  });

  it('my own pause may get a reason, a friend\'s may not', () => {
    const me: Member = { id: 'm', name: 'Kim', avatar: 'chef' };
    expect(noticeOf(room({ last: { action: 'pause', by: me } }), false)).toMatchObject({ kind: 'paused', own: true });
    expect(noticeOf(room({ last: { action: 'pause', by: sam } }), false)).toMatchObject({ kind: 'paused', own: false });
    // Alone there is nobody to tell it to.
    expect(noticeOf(room({ members: [me], last: { action: 'pause', by: me } }), false)).toMatchObject({ kind: 'paused', by: me, own: false });
    const settings = { waitForAll: true, hostOnly: true };
    expect(noticeOf(room({ settings, last: { action: 'pause', by: me } }), false)).toMatchObject({ own: false });
  });

  it('says why the room stands still, and that a video waits for the friend', () => {
    const held = (why: string, over: Partial<RoomState> = {}) => room({ playback: playback({ hold: { why, by: 'Sam' } } as Partial<PlaybackState>), last: { action: 'pause', by: sam }, ...over });
    expect(noticeOf(held('tea'), false)).toEqual({ kind: 'held', why: 'tea', by: sam, name: 'Sam', mine: true });
    // Whoever said it has left: the name is still known.
    expect(noticeOf(held('door', { last: null, members: [] }), false)).toEqual({ kind: 'held', why: 'door', by: null, name: 'Sam', mine: true });
    expect(noticeOf(held('friend', { last: null }), false)).toEqual({ kind: 'friend', mine: true });
  });

  it('knows who said it after a new line, and two people with the same name', () => {
    const me: Member = { id: 'm', name: 'Alex', avatar: 'chef', pk: 'p1' };
    const other: Member = { id: 'o', name: 'Alex', avatar: 'chef', pk: 'p2' };
    const held = (pk: string, over: Partial<RoomState> = {}) => noticeOf(room({ members: [other, me], playback: playback({ hold: { why: 'tea', by: 'Alex', pk } }), last: null, ...over }), false);
    expect(held('p1')).toMatchObject({ kind: 'held', by: me });
    expect(held('p2')).toMatchObject({ kind: 'held', by: other });
    // Somebody else touched the paused video since: the reason is still mine.
    expect(held('p1', { last: { action: 'pause', by: other } })).toMatchObject({ by: me });
  });

  it('3-2-1 comes before everything but the lost line and the door', () => {
    const playing = room({ playback: playback({ paused: false }), player: { ...room().player, blocked: true } });
    expect(noticeOf(playing, false, 3)).toEqual({ kind: 'count', left: 3 });
    expect(noticeOf(playing, false, 'load')).toEqual({ kind: 'count', left: 'load' });
    expect(noticeOf(playing, true, 3)).toEqual({ kind: 'lost' });
  });

  it('offers nothing to a guest where only the host steers', () => {
    const settings = { waitForAll: true, hostOnly: true };
    expect(noticeOf(room({ settings }), false)).toMatchObject({ mine: false });
    expect(noticeOf(room({ settings, hostId: 'm' }), false)).toMatchObject({ mine: true });
  });

  it('says nothing while the video plays, while the room waits, while nothing is on, or when the video has a card of its own', () => {
    expect(noticeOf(room({ playback: playback({ paused: false }) }), false)).toBeNull();
    expect(noticeOf(room({ waiting: ['s'] }), false)).toBeNull();
    expect(noticeOf(room({ playback: playback({ item: null }) }), false)).toBeNull();
    expect(noticeOf(room({ player: { blocked: false, problem: 'refused', over: false, left: false, page: 0, moving: null, shows: null } }), false)).toBeNull();
  });

  it('asks for the tap only while the room plays', () => {
    const player = { blocked: true, problem: null, over: false, left: false, page: 0, moving: null, shows: null };
    expect(noticeOf(room({ player, playback: playback({ paused: false }) }), false)).toEqual({ kind: 'sound' });
    expect(noticeOf(room({ player }), false)).toMatchObject({ kind: 'paused' });
  });

  it('offers the next one, or to add one', () => {
    const next = { id: 'n', media: { kind: 'youtube', id: 'M7lc1UVf-VE' }, title: null, by: 'Sam' } as const;
    expect(noticeOf(room({ player: { blocked: false, problem: null, over: true, left: false, page: 0, moving: null, shows: null }, queue: [next] }), false)).toEqual({ kind: 'over', next: true, mine: true });
    expect(noticeOf(room({ finished: true, queue: [next], settings: { ...room().settings, hostOnly: true } }), false)).toEqual({ kind: 'over', next: true, mine: false });
    expect(noticeOf(room({ finished: true }), false)).toEqual({ kind: 'over', next: false, mine: true });
  });

  it('says the film time until the room plays: also with no video, and never over the end of one', () => {
    const settings = { waitForAll: true, startsAt: 90 };
    expect(noticeOf(room({ settings, last: { action: 'pause', by: sam } }), false)).toEqual({ kind: 'film', at: 90, mine: true });
    expect(noticeOf(room({ settings: { ...settings, hostOnly: true } }), false)).toMatchObject({ kind: 'film', mine: false });
    expect(noticeOf(room({ settings, playback: playback({ item: null }) }), false)).toEqual({ kind: 'film', at: 90, mine: false });
    expect(noticeOf(room({ settings, playback: playback({ paused: false }) }), false)).toBeNull();
    expect(noticeOf(room({ settings, finished: true }), false)).toMatchObject({ kind: 'over' });
  });

  it('a lost line comes before everything, somebody at the door before the video', () => {
    const knocks = [{ id: 'k', name: 'Max' }];
    expect(noticeOf(room({ knocks }), true)).toEqual({ kind: 'lost' });
    expect(noticeOf(room({ knocks }), false)).toEqual({ kind: 'door', id: 'k', name: 'Max', more: 0, first: false });
    expect(noticeOf(room({ knocks: [{ ...knocks[0]!, first: true }] }), false)).toMatchObject({ first: true });
    expect(noticeOf(room({ knocks: [...knocks, { id: 'p', name: 'Pat' }] }), false)).toMatchObject({ id: 'k', more: 1 });
  });
});

describe('a low screen has no place for both the notice and the open table', () => {
  it('somebody who waits for my answer comes before the table; what the room only tells gives way', () => {
    expect(waits({ kind: 'lost' })).toBe(true);
    expect(waits({ kind: 'door', id: 'x', name: 'Alex', more: 0, first: false })).toBe(true);
    expect(waits({ kind: 'both', id: 'r', by: null, more: 0 })).toBe(true);
    expect(waits({ kind: 'paused', by: null, mine: true, own: false })).toBe(false);
    expect(waits(null)).toBe(false);
  });

  it('a friend shows their screen: said until I answer, after what is more urgent and before the film', () => {
    const show = { watching: false, offer: { by: sam, what: 'screen' as const }, mine: null };
    const shown = { kind: 'shown', by: sam, what: 'screen' };
    const say = (over: Partial<RoomState> = {}, count: 2 | null = null, lost = false) => noticeOf(room(over), lost, count, null, null, show);
    expect(say()).toEqual(shown);
    expect(say({ playback: null })).toEqual(shown);
    expect(say({}, null, true)).toEqual({ kind: 'lost' });
    expect(say({ knocks: [{ id: 'k', name: 'Kim' }] as RoomState['knocks'] })).toMatchObject({ kind: 'door' });
    expect(say({}, 2)).toMatchObject({ kind: 'count' });
    expect(say({ playback: playback({ paused: false }), player: { ...room().player, blocked: true } })).toEqual({ kind: 'sound' });
  });

  it('while I watch a screen the film says nothing; the door and a round of cards still do', () => {
    const show = { watching: true, offer: null, mine: null };
    expect(noticeOf(room(), false, 2, null, null, show)).toBeNull();
    expect(noticeOf(room({ playback: null, settings: { waitForAll: true, startsAt: 5 } }), false, null, null, null, show)).toBeNull();
    expect(noticeOf(room(), true, null, null, null, show)).toEqual({ kind: 'lost' });
    const both = { round: { id: 'r1', by: 'Sam', cards: [{ id: 'aaaaaaaaaaa', title: 'One' }], in: ['s'] }, mine: null };
    expect(noticeOf(room({ both }), false, null, null, null, show)).toMatchObject({ kind: 'both' });
  });

  it('my own screen is shown: that stays said, with how many watch', () => {
    const show = { watching: false, offer: null, mine: 2 };
    expect(noticeOf(room(), false, null, null, null, show)).toEqual({ kind: 'showing', viewers: 2 });
    expect(noticeOf(room(), false, 3, null, null, show)).toMatchObject({ kind: 'count' });
  });
});
