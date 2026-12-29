import type { Fact, RecapPerson } from '@swm/shared/recap';
import { describe, expect, it } from 'vitest';
import { momentsOf, readMoments } from './moments.ts';

const person = (name: string, more: Partial<RecapPerson> = {}): RecapPerson => ({ name, chat: 0, reactions: 0, pins: 0, pauses: 0, seeks: 0, sad: 0, laugh: 0, ...more });
const sam = person('Sam', { avatar: 'elf', chat: 48, reactions: 9, top: '🍿', laugh: 4 });
const alex = person('Alex', { sad: 2, pauses: 5 });
const facts: Fact[] = [
  { kind: 'time' }, { kind: 'talker', person: sam }, { kind: 'videos' }, { kind: 'reactor', person: sam }, { kind: 'emoji', emoji: '😂', count: 12 }, { kind: 'pauser', person: alex }, { kind: 'sad', person: alex }, { kind: 'summary' },
];

describe('the loud moments of an evening', () => {
  it('are the ones the show told, in its order, and at most four', () => {
    expect(momentsOf(facts, [])).toEqual([
      { kind: 'talker', name: 'Sam', avatar: 'elf', n: 48 },
      { kind: 'reactor', name: 'Sam', avatar: 'elf', n: 9, emoji: '🍿' },
      { kind: 'emoji', emoji: '😂', n: 12 },
      { kind: 'pauser', name: 'Alex', n: 5 },
    ]);
  });
  it('leave out whom I blocked', () => {
    expect(momentsOf(facts, ['Sam']).map((m) => m.kind)).toEqual(['emoji', 'pauser', 'sad']);
  });
  it('come back from the phone as they went in, without what does not belong there', () => {
    const kept = momentsOf(facts, []);
    expect(readMoments(JSON.parse(JSON.stringify(kept)))).toEqual(kept);
    expect(readMoments('x')).toEqual([]);
    expect(readMoments([null, { kind: 'time', n: 1 }, { kind: 'talker', n: 3 }, { kind: 'talker', name: 'Sam', n: -1 }, { kind: 'emoji', emoji: 'a long text', n: 3 }, { kind: 'laugh', name: 'Sam', avatar: 'nobody', n: 3 }])).toEqual([{ kind: 'laugh', name: 'Sam', n: 3 }]);
  });
});
