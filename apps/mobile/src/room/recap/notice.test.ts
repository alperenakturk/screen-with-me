import type { Member } from '@swm/shared/protocol';
import { describe, expect, it, vi } from 'vitest';
import { createRoomStore, type RoomState } from '../../core/room-store.ts';
import { actsOf, type ActsAbout } from '../notice-acts.ts';
import { noticeOf, type Evening } from '../notice.ts';
import { noticeWords } from '../words.ts';

const me: Member = { id: 'm', name: 'Kim' };
const sam: Member = { id: 's', name: 'Sam' };
const item = { id: 'i', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' }, title: null, by: 'Sam' };
const room = (over: Partial<RoomState> = {}): RoomState => ({ ...createRoomStore(() => 0).get(), place: 'in', me: 'm', hostId: 's', members: [me, sam], playback: { item, paused: true, position: 5, rate: 1, updatedAt: 0 } as RoomState['playback'], ...over });
const say = (state: RoomState, evening: Evening | null, count: number | null = null) => noticeOf(state, false, count, null, null, null, evening);
const running: Evening = { open: true, by: sam, day: null, later: null };

function buttons(notice: ReturnType<typeof say>) {
  const send = vi.fn(() => true);
  const onRecap = vi.fn();
  const about = { session: { send }, me: 'm', onAdd: null, onSay: vi.fn(), onBoth: vi.fn(), onLater: vi.fn(), onShow: vi.fn(), onRecap } as unknown as ActsAbout;
  return { send, onRecap, acts: actsOf(notice!, about) };
}

describe('the recap, in the one line above the chat', () => {
  it('says who shows it, instead of anything about the paused film', () => {
    const notice = say(room(), running);
    expect(notice).toEqual({ kind: 'recap', by: sam, open: true, day: null, host: false });
    expect(noticeWords(notice!, 'm')).toBe('Sam is showing the evening’s recap');
    expect(say(room(), running, 2)).toMatchObject({ kind: 'recap' });
    expect(noticeWords(say(room({ hostId: 'm' }), { ...running, by: me })!, 'm')).toBe('You are showing the evening’s recap');
  });

  it('a guest leaves it for themselves, the host ends it for everybody', () => {
    const guest = buttons(say(room(), running));
    expect(guest.acts.map((a) => a.label)).toEqual(['Close']);
    guest.acts[0]!.onPress();
    expect(guest.onRecap).toHaveBeenCalledWith('close');
    const host = buttons(say(room({ hostId: 'm' }), { ...running, by: me }));
    expect(host.acts.map((a) => a.label)).toEqual(['Back to the film']);
    host.acts[0]!.onPress();
    expect(host.send).toHaveBeenCalledWith({ t: 'recap-end' });
  });

  it('is still there for whoever closed it', () => {
    const notice = say(room({ recap: { id: 'r' } as RoomState['recap'] }), { ...running, open: false });
    expect(notice).toMatchObject({ kind: 'recap', open: false });
    const { acts, onRecap } = buttons(notice);
    expect(acts.map((a) => a.label)).toEqual(['Watch']);
    acts[0]!.onPress();
    expect(onRecap).toHaveBeenCalledWith('open');
  });

  it('an earlier evening plays for me alone', () => {
    const notice = say(room({ hostId: 'm' }), { open: true, by: null, day: 'Friday', later: null });
    expect(noticeWords(notice!, 'm')).toBe('Friday, only for you');
    const { acts, onRecap } = buttons(notice);
    acts[0]!.onPress();
    expect(onRecap).toHaveBeenCalledWith('close');
  });

  it('a door and a lost line are said first', () => {
    expect(noticeOf(room(), true, null, null, null, null, running)).toEqual({ kind: 'lost' });
    expect(say(room({ knocks: [{ id: 'k', name: 'Jo' }] as RoomState['knocks'] }), running)).toMatchObject({ kind: 'door' });
  });
});

describe('somebody would like to see it', () => {
  const asked = { key: 7, name: 'Sam' };
  it('the host shows it, or not now', () => {
    const notice = say(room({ hostId: 'm', asked }), null);
    expect(notice).toEqual({ kind: 'asked', key: 7, name: 'Sam' });
    expect(noticeWords(notice!, 'm')).toBe('Sam would like to see the evening’s recap');
    const { acts, send, onRecap } = buttons(notice);
    expect(acts.map((a) => a.label)).toEqual(['Not now', 'Show it']);
    acts[0]!.onPress();
    expect(onRecap).toHaveBeenCalledWith('later', 7);
    acts[1]!.onPress();
    expect(send).toHaveBeenCalledWith({ t: 'recap-show' });
  });
  it('is said once, and not to whoever is no longer the host', () => {
    expect(say(room({ hostId: 'm', asked }), { open: false, by: null, day: null, later: 7 })).toMatchObject({ kind: 'paused' });
    expect(say(room({ asked }), null)).toMatchObject({ kind: 'paused' });
  });
});
