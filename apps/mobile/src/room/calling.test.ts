import { describe, expect, it } from 'vitest';
import type { Member } from '@swm/shared/protocol';
import { calling, callable, withCall } from './calling.ts';

const m = (id: string, name: string, more: Partial<Member> = {}): Member => ({ id, name, ...more });
const people = [m('me', 'Kim'), m('a', 'Alex Smith'), m('b', 'Alex'), m('c', 'Sam'), m('d', 'Pat'), m('tv', 'Sam', { tv: true })];

describe('calling somebody by name', () => {
  it('offers who is here, not me, not a television, nobody I blocked', () => {
    expect(callable(people, 'me', ['d']).map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('offers those the letters after @ fit, as soon as it is written', () => {
    const who = callable(people, 'me', []);
    const names = (text: string, caret = text.length) => calling(text, caret, who).map((p) => p.name);
    expect(names('hi @')).toEqual(['Alex Smith', 'Alex', 'Sam', 'Pat']);
    expect(names('hi @al')).toEqual(['Alex Smith', 'Alex']);
    expect(names('hi @alex s')).toEqual(['Alex Smith']);
    expect(names('hi @sam!')).toEqual([]);
    expect(names('mail@s')).toEqual([]);
    expect(names('hello')).toEqual([]);
    // The finger went back into the middle of the message.
    expect(names('ask @pa about it', 7)).toEqual(['Pat']);
  });

  it('a name that stands there whole is not offered again', () => {
    expect(calling('hi @Sam', 7, callable(people, 'me', []))).toEqual([]);
    // "Alex" may still become "Alex Smith".
    expect(calling('hi @Alex', 8, callable(people, 'me', [])).map((p) => p.name)).toEqual(['Alex Smith', 'Alex']);
  });

  it('puts the name in place of the letters', () => {
    expect(withCall('hi @al', 6, 'Alex')).toEqual('hi @Alex ');
    expect(withCall('ask @pa about it', 7, 'Pat')).toEqual('ask @Pat about it');
  });
});
