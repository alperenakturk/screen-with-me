import { describe, expect, it } from 'vitest';
import type { ClientMessage, Member } from '@swm/shared/protocol';
import { createAlone, friendsIn, type SoloRoom } from './solo.ts';

const one = (id: string, more: Partial<Member> = {}) => ({ id, name: id, pk: id, ...more }) as Member;
type Seen = ReturnType<SoloRoom['store']['get']>;
const START: Seen = { link: 'open', place: 'in', me: 'me', members: [one('me'), one('sam')], blocked: [], gift: null, tipJar: null };

describe('the games alone in a room', () => {
  it('friends are the others, each person once, without TVs and those I blocked, while the line is up', () => {
    const names = (part: Partial<Seen>) => friendsIn({ ...START, ...part }).map((f) => f.id);
    expect(names({})).toEqual(['sam']);
    expect(names({ members: [one('me'), one('me2', { pk: 'me' }), one('sam'), one('sam2', { pk: 'sam', away: true }), one('tv', { tv: true }), one('ann')], blocked: ['ann'] })).toEqual(['sam']);
    expect(names({ link: 'lost' as Seen['link'] })).toEqual([]);
    expect(names({ place: 'door' })).toEqual([]);
  });
  it("a friend's cutting is kept although the garden was never opened; one of an unknown plant is not", () => {
    const kept: Record<string, string> = {};
    let state = START;
    const hear = new Set<() => void>();
    const sent: ClientMessage[] = [];
    const alone = createAlone({ get: (k) => kept[k] ?? null, set: (k, v) => { kept[k] = v; }, clear: () => {} }, () => 'en', { store: { get: () => state, subscribe: (l) => { hear.add(l); return () => void hear.delete(l); } }, send: (m) => { sent.push(m); return true; } });
    const gift = (key: number, plant: string) => { state = { ...state, gift: { key, from: one('sam'), plant } }; for (const l of hear) l(); };
    gift(1, 'weed'); expect(kept).toEqual({});
    gift(2, 'mint'); gift(2, 'mint');
    expect(JSON.parse(kept.windowGarden!).giftSeeds).toEqual([{ plant: 'mint', from: 'sam' }]);
    alone.close();
    expect(hear.size).toBe(0);
  });
});
