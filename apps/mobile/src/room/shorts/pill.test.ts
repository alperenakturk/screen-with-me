import type { Member } from '@swm/shared/protocol';
import { afterEach, describe, expect, it } from 'vitest';
import type { ChatLine } from '../../core/room-store.ts';
import { setLanguage } from '../../texts/index.ts';
import { broughtWords, pillOf, type PillAbout } from './pill.ts';

const me: Member = { id: 'me', name: 'Kim' };
const sam: Member = { id: 'sam', name: 'Sam' };
const alex: Member = { id: 'alex', name: 'Alex' };
const said = (who: Member, text: string, at = 1, more: Partial<Extract<ChatLine, { kind: 'said' }>> = {}): ChatLine => ({ kind: 'said', id: `${at}`, at, who, text, picture: null, deleted: false, to: null, ...more });
const nothing: PillAbout = { notice: null, brought: { by: sam, how: 'next' }, people: [me, sam, alex], reaction: null, mine: null, opened: null };
const pill = (about: Partial<PillAbout> = {}, lines: ChatLine[] = [], waiting: string[] = []) => {
  const { title, line, urgent } = pillOf({ lines, members: [me, sam, alex], me: 'me', waiting }, { ...nothing, ...about });
  return [title, line, urgent];
};

afterEach(() => setLanguage('en'));

describe('the words under a Short', () => {
  it('who brought it, and what was said last', () => {
    expect(pill({}, [said(sam, 'look'), said(alex, 'six?!', 2)])).toEqual(['Sam swiped', 'Alex: six?!', false]);
    expect(pill({}, [said(me, 'no way')])[1]).toBe('You: no way');
    expect(pill({}, [said(sam, 'look'), said(alex, '', 2, { deleted: 'self' })])[1]).toBe('Sam: look');
    expect(pill({}, [said(sam, '', 1, { picture: 'abc' })])[1]).toMatch(/^Sam: sent a picture/);
    expect(pill()).toEqual(['Sam swiped', 'Tap to write', false]);
  });

  it('whoever wrote and has left keeps their name', () => {
    expect(pill({}, [said({ id: 'gone', name: 'Dana' }, 'bye')])[1]).toBe('Dana: bye');
  });

  it('nobody brought it: who is here', () => {
    expect(pill({ brought: null })[0]).toBe('Sam, Alex');
    expect(pill({ brought: { by: me, how: 'next' }, people: [me] })).toEqual(['Only you are here', 'Tap to invite somebody', false]);
  });

  it('a shown screen in as few words as fit there', () => {
    expect(pill({ notice: { kind: 'shown', by: sam, what: 'screen' } })[0]).toBe('Sam is sharing');
  });

  it('what the room asks comes first', () => {
    expect(pill({ notice: { kind: 'door', id: 'k', name: 'Dana', more: 0, first: false } }, [said(sam, 'look')])).toEqual(['Dana is at the door', 'Sam: look', true]);
    expect(pill({ notice: { kind: 'lost' } })).toEqual(['Connection lost', 'Tap to write', true]);
    expect(pill({ notice: { kind: 'film', at: Date.now() + 60_000, mine: true } })).toEqual([expect.stringMatching(/^Film time: .*\d/), 'Tap to write', true]);
    expect(pill({}, [], ['sam'])[0]).toBe('Waiting for Sam');
    expect(pill({}, [], ['me'])[0]).toBe('Sam swiped');
  });

  it('a reaction for its moment, and games', () => {
    expect(pill({ reaction: { by: 'sam', emoji: '😂' } }, [said(alex, 'six?!')])[1]).toBe('Sam 😂');
    const mine = { title: 'Sea Battle', line: 'Your turn', turn: true };
    expect(pill({ mine })).toEqual(['Sea Battle', 'Your turn', true]);
    expect(pill({ mine: { ...mine, turn: false } })[0]).toBe('Sam swiped');
    const opened = { line: 'Chess: Sam', at: 5 };
    expect([pill({ opened }, [said(alex, 'hi', 4)])[1], pill({ opened }, [said(alex, 'hi', 6)])[1]]).toEqual(['Chess: Sam', 'Alex: hi']);
  });

  it('each way of coming here, on a tablet too', () => {
    const all = (['next', 'prev', 'pick'] as const).flatMap((how) => [broughtWords({ by: sam, how }, 'me'), broughtWords({ by: me, how }, 'me')]);
    expect(all).toEqual(['Sam swiped', 'You swiped', 'Sam went back', 'You went back', 'Sam picked this one', 'You picked this one']);
    expect([broughtWords({ by: sam, how: 'next' }, 'me', true), broughtWords({ by: me, how: 'next' }, 'me', true), broughtWords({ by: sam, how: 'pick' }, 'me', true)]).toEqual(['Sam swiped to this one', 'You swiped to this one', 'Sam picked this one']);
    setLanguage('tr');
    expect(broughtWords({ by: sam, how: 'next' }, 'me')).toBe('Sam kaydırdı');
  });
});
