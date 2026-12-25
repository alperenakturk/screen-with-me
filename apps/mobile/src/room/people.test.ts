import type { Member } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { createRoomStore, type RoomState } from '../core/room-store.ts';
import { everyone, inList, presentOf, rowOf, seatsOf, whoActed } from './people.ts';

const m = (id: string, over: Partial<Member> = {}): Member => ({ id, name: id.toUpperCase(), avatar: 'robot', ...over });
const names = (list: readonly Member[]) => list.map((x) => x.id).join('');

describe('people', () => {
  it('counts a person once, whatever they have open', () => {
    expect(names(everyone([m('a', { pk: '1' }), m('b', { pk: '1', tv: true }), m('c', { pk: '2', away: true }), m('d', { pk: '2' })], null))).toBe('ad');
    // My own connection is me, not my other tab.
    expect(names(everyone([m('a', { pk: '1' }), m('b', { pk: '1' })], 'b'))).toBe('b');
    // Without keys (an old server) name and face decide.
    expect(names(everyone([m('a', { name: 'Sam' }), m('b', { name: 'Sam' }), m('c', { name: 'Sam', avatar: 'chef' })], null))).toBe('ac');
  });

  it('finds somebody again who came back, and nobody in the place of whoever left', () => {
    const members = [m('a', { pk: '1' }), m('tv', { pk: '2', tv: true }), m('b2', { pk: '2', name: 'New' })];
    expect(presentOf(members, m('a', { pk: '1' }))?.id).toBe('a');
    expect(presentOf(members, m('b', { pk: '2' }))?.id).toBe('b2');
    expect(presentOf(members, m('b2', { pk: 'before the new name' }))?.id).toBe('b2');
    expect(presentOf(members, m('c', { pk: '3' }))).toBeNull();
    expect(presentOf([members[1]!], m('b', { pk: '2' }))).toBeNull();
  });

  it('small row: light first, me last, the rest as a number', () => {
    const people = [m('a'), m('b'), m('c'), m('d')];
    expect(rowOf(people, 'a', 'c', 4)).toMatchObject({ more: 0 });
    expect(names(rowOf(people, 'a', 'c', 4).shown)).toBe('cbda');
    const few = rowOf(people, 'a', 'c', 3);
    expect([names(few.shown), few.more]).toEqual(['cb', 2]);
    expect(rowOf(people, 'a', null, 0).shown).toHaveLength(1);
  });

  it('the light finds a person also through their second tab or their TV', () => {
    const members = [m('a', { pk: '1' }), m('tab', { pk: '1' }), m('b', { pk: '2' }), m('tv', { pk: '2', tv: true })];
    const people = everyone(members, 'a');
    expect(['a', 'tab', 'tv', 'gone', null].map((id) => inList(people, members, id))).toEqual(['a', 'a', 'b', null, null]);
  });

  it('seats: mine is the second and stays mine; everybody keeps theirs, whoever is new takes a free one', () => {
    let row: (string | null)[] = [];
    const now = (people: string, least = 3) => { row = seatsOf(row, people.split(' '), 'me', least); return row.map((x) => x ?? '-').join(' '); };
    expect(now('me')).toBe('- me -');
    expect(now('me a')).toBe('a me -');
    expect(now('b me a')).toBe('a me b');
    // a leaves: b does not move up.
    expect(now('b me')).toBe('- me b');
    expect(now('c b me')).toBe('c me b');
    // One more person: a longer row of smaller seats, and back again.
    expect(now('c b me d', 5)).toBe('c me b d -');
    expect(now('me d')).toBe('d me -');
    // Before the room has told me who I am.
    expect(seatsOf([], ['a'], null, 3)).toEqual(['a', null, null]);
  });
});

describe('who is in the light', () => {
  const room = (over: Partial<RoomState> = {}): RoomState => ({ ...createRoomStore(() => 0).get(), place: 'in', members: [m('a'), m('b')], ...over });
  const said = (id: string, who: string) => ({ kind: 'said' as const, id, at: 1, who: m(who), text: 'hi', picture: false, deleted: false, to: null });

  it('whoever wrote, reacted or steered last', () => {
    const before = room();
    expect(whoActed(before, room({ lines: [said('1', 'a')] }))).toBe('a');
    expect(whoActed(before, room({ reactions: [{ key: 1, by: 'b', emoji: '😂' }] }))).toBe('b');
    expect(whoActed(before, room({ last: { action: 'pause', by: m('b') } }))).toBe('b');
    expect(whoActed(before, before)).toBeNull();
  });

  it('nobody, when I block somebody or take it back', () => {
    const reactions = [{ key: 1, by: 'a', emoji: '😂' }, { key: 2, by: 'b', emoji: '😂' }];
    const before = room({ reactions, lines: [said('1', 'a')] });
    const after = room({ blocked: ['b'], reactions: reactions.slice(0, 1), lines: [said('1', 'a')] });
    expect(whoActed(before, after)).toBeNull();
    expect(whoActed(after, room({ lines: [said('1', 'a'), said('2', 'b')], reactions: reactions.slice(0, 1) }))).toBeNull();
  });

  it('not for old messages, for what the room does by itself, or while coming in', () => {
    const lines = [said('2', 'a')];
    expect(whoActed(room({ lines }), room({ lines: [said('1', 'b'), ...lines] }))).toBeNull();
    expect(whoActed(room(), room({ last: { action: 'next', by: null } }))).toBeNull();
    expect(whoActed(room({ place: 'joining' }), room({ lines }))).toBeNull();
    // The room sends its history again after a lost line.
    expect(whoActed(room({ lines }), room({ lines: [{ ...lines[0]! }] }))).toBeNull();
  });
});
