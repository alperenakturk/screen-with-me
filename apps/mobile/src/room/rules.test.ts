import { describe, expect, it } from 'vitest';
import { change, rulesOf } from './rules.ts';

const room = (settings: object, host = false) => ({ settings: { waitForAll: true, ...settings }, hostId: host ? 'me' : 'sam', me: 'me' });
const row = (state: ReturnType<typeof room>, key: string) => [...rulesOf(state).watching, ...rulesOf(state).rights].find((r) => r.key === key)!;

describe('the rules of a room', () => {
  it('what nobody has set stands as the room does it: next by itself, 3-2-1, waiting and emojis are on', () => {
    const { watching, rights } = rulesOf(room({}, true));
    expect(watching.map((r) => [r.key, r.on])).toEqual([['autoNext', true], ['countdown', true], ['waitForAll', true], ['loop', false]]);
    expect(rights.map((r) => [r.key, r.on])).toEqual([['hostOnly', false], ['knock', false], ['lockQueue', false], ['liveHostOnly', false], ['feedHostOnly', false], ['loopHostOnly', true], ['noReactions', true]]);
  });

  it('a guest may change how the room watches, never who may do what', () => {
    const { watching, rights } = rulesOf(room({}));
    expect(watching.every((r) => r.may)).toBe(true);
    expect(rights.some((r) => r.may)).toBe(false);
    expect(rulesOf(room({}, true)).rights.every((r) => r.may)).toBe(true);
  });

  it('while only the host controls, a guest changes nothing but the repeating of Shorts, until that is the host’s too', () => {
    expect(rulesOf(room({ hostOnly: true })).watching.filter((r) => r.may).map((r) => r.key)).toEqual(['loop']);
    expect(rulesOf(room({ hostOnly: true, loopHostOnly: true })).watching.some((r) => r.may)).toBe(false);
    expect(rulesOf(room({ hostOnly: true }, true)).watching.every((r) => r.may)).toBe(true);
  });

  it('a switch says what it lets people do, so two of them send the opposite', () => {
    expect(row(room({ loopHostOnly: true }), 'loopHostOnly').on).toBe(false);
    expect(row(room({ noReactions: true }), 'noReactions').on).toBe(false);
    expect(change('noReactions', false)).toEqual({ t: 'settings', noReactions: true });
    expect(change('loopHostOnly', true)).toEqual({ t: 'settings', loopHostOnly: false });
    expect(change('autoNext', false)).toEqual({ t: 'settings', autoNext: false });
  });
});
