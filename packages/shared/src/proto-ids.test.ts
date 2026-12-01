// SEC8-3 (security review 8, R8-3): a browser id named like a property of `Object.prototype` (`__proto__`,
// `constructor` …) is never accepted. The game objects key records such as `people[cid]` with it, and
// `people['__proto__'] = …` used to change every object in the isolate.
import { describe, expect, it } from 'vitest';
import { CLIENT_ID, parseClientMessage } from './protocol.ts';
import { parseGameMessage } from './games/protocol.ts';
import { parseDrawMessage } from './games/draw.ts';
import { parseDuelMessage } from './games/duel.ts';
import { parsePokerMessage } from './games/poker.ts';
import { parseQuizMessage } from './games/quiz.ts';
import { parseSeaMessage } from './games/sea.ts';
import { personKey } from '../../../apps/server/src/person-key.ts';

const BAD = ['__proto__', 'constructor', 'hasOwnProperty', 'toString', 'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString', '__defineGetter__', '__lookupSetter__'];
const GOOD = '0123456789abcdef01234567';

const parsers: [string, (raw: string) => unknown, Record<string, unknown>][] = [
  ['room', parseClientMessage, { v: 3 }],
  ['classics', parseGameMessage, { v: 2, game: 'xox' }],
  ['draw', parseDrawMessage, { v: 3 }],
  ['duel', parseDuelMessage, { v: 1 }],
  ['poker', parsePokerMessage, { v: 1 }],
  ['quiz', parseQuizMessage, { v: 4 }],
  ['sea', parseSeaMessage, { v: 1 }],
];

describe('SEC8-3: browser ids never take an Object.prototype name', () => {
  it('CLIENT_ID refuses every prototype name and still takes a real id (and the e2e ids)', () => {
    for (const id of BAD) expect(CLIENT_ID.test(id), id).toBe(false);
    expect(CLIENT_ID.test(GOOD)).toBe(true);
    expect(CLIENT_ID.test('knockHostAlex01')).toBe(true);
    expect(CLIENT_ID.test('constructorX1')).toBe(true);
  });

  for (const [label, parse, extra] of parsers) {
    it(`${label}: a hello with such a cid keeps no cid; a real one is kept`, () => {
      for (const cid of BAD) {
        const m = parse(JSON.stringify({ t: 'hello', name: 'Mallory', cid, ...extra })) as { cid?: string } | null;
        expect(m, `${label} ${cid}`).not.toBeNull();
        expect(m!.cid, `${label} ${cid}`).toBeUndefined();
      }
      const ok = parse(JSON.stringify({ t: 'hello', name: 'Alex', cid: GOOD, ...extra })) as { cid?: string } | null;
      expect(ok?.cid).toBe(GOOD);
    });
  }

  it('room: a reconnect id (prev) named __proto__ is dropped', () => {
    const m = parseClientMessage(JSON.stringify({ t: 'hello', v: 3, name: 'Mallory', prev: '__proto__' })) as { prev?: string } | null;
    expect(m?.prev).toBeUndefined();
  });

  it('personKey: the second lock gives a prototype name its own connection key', () => {
    for (const cid of BAD) expect(personKey(cid, 'ab12cd34')).toBe('conn:ab12cd34');
    expect(personKey(GOOD, 'ab12cd34')).toBe(GOOD);
    expect(personKey(undefined, 'ab12cd34')).toBe('conn:ab12cd34');
    // Nothing above touched the prototype.
    expect(({} as { name?: string }).name).toBeUndefined();
  });
});
