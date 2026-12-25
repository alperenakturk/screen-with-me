import type { Member, PlaybackState } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { createRoomStore, type RoomState } from '../core/room-store.ts';
import { noticeOf } from './notice.ts';

const sam: Member = { id: 's', name: 'Sam', avatar: 'detective' };
const playback = (over: Partial<PlaybackState> = {}): PlaybackState => ({
  item: { id: 'i', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Sam' }, paused: true, position: 5, rate: 1, updatedAt: 0, ...over,
} as PlaybackState);
const room = (over: Partial<RoomState> = {}): RoomState => ({ ...createRoomStore(() => 0).get(), place: 'in', me: 'm', hostId: 's', members: [sam], playback: playback(), ...over });

describe('what is said above the chat', () => {
  it('says who paused, and offers to play', () => {
    expect(noticeOf(room({ last: { action: 'pause', by: sam } }), false)).toEqual({ kind: 'paused', by: sam, mine: true });
    expect(noticeOf(room(), false)).toMatchObject({ kind: 'paused', by: null });
    // Moved while paused: that was not the pause.
    expect(noticeOf(room({ last: { action: 'seek', by: sam } }), false)).toMatchObject({ by: null });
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
    expect(noticeOf(room({ player: { blocked: false, problem: 'refused', over: false, page: 0, moving: null, shows: null } }), false)).toBeNull();
  });

  it('asks for the tap only while the room plays', () => {
    const player = { blocked: true, problem: null, over: false, page: 0, moving: null, shows: null };
    expect(noticeOf(room({ player, playback: playback({ paused: false }) }), false)).toEqual({ kind: 'sound' });
    expect(noticeOf(room({ player }), false)).toMatchObject({ kind: 'paused' });
  });

  it('offers the next one, or to add one', () => {
    const next = { id: 'n', media: { kind: 'youtube', id: 'M7lc1UVf-VE' }, title: null, by: 'Sam' } as const;
    expect(noticeOf(room({ player: { blocked: false, problem: null, over: true, page: 0, moving: null, shows: null }, queue: [next] }), false)).toEqual({ kind: 'over', next: true, mine: true });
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
    expect(noticeOf(room({ knocks }), false)).toEqual({ kind: 'door', id: 'k', name: 'Max', more: 0 });
    expect(noticeOf(room({ knocks: [...knocks, { id: 'p', name: 'Pat' }] }), false)).toMatchObject({ id: 'k', more: 1 });
  });
});
