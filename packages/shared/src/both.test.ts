import { describe, expect, it } from 'vitest';
import { answerBoth, bothState, cleanBothCards, leaveBoth, openBoth, joinBoth, type BothRound } from './both.ts';

const cards = [{ id: 'aaaaaaaaaaa', title: 'One' }, { id: 'bbbbbbbbbbb', title: 'Two' }, { id: 'ccccccccccc', title: 'Three' }];
const start = (): BothRound => openBoth('r1', 'Alex', 1000, cards, 'alex');
const say = (round: BothRound, who: string, words: string) => [...words].reduce((r, w, i) => (w === '-' ? r : answerBoth(r, who, i, w === 'y') ?? r), round);
const here = new Set(['alex', 'sam', 'kim']);

describe('both say yes', () => {
  it('finds the first card everybody in it said yes to, whoever answered it last', () => {
    let r = say(joinBoth(start(), 'sam')!, 'alex', 'nyy');
    expect(bothState(r, here)).toEqual({ found: null, over: false });
    r = say(r, 'sam', 'y');
    expect(bothState(r, here).found).toBeNull();
    expect(bothState(say(r, 'sam', '-y'), here).found).toBe(1);
    // The later card was answered first: the earlier one still wins once it is there.
    expect(bothState(say(say(r, 'sam', '--y'), 'sam', '-y'), here).found).toBe(1);
  });

  it('one alone finds nothing; who is not in it is not waited for', () => {
    const r = say(start(), 'alex', 'yyy');
    expect(bothState(r, here)).toEqual({ found: null, over: false });
    expect(bothState(say(joinBoth(r, 'kim')!, 'kim', '-y'), here).found).toBe(1);
  });

  it('a phone put away is not waited for, but its no still counts', () => {
    const r = say(say(joinBoth(joinBoth(start(), 'sam')!, 'kim')!, 'alex', 'yy'), 'sam', 'yy');
    const [awake, away] = [new Set(['alex', 'sam']), new Set(['kim'])];
    expect(bothState(r, awake, away).found).toBe(0);
    expect(bothState(say(r, 'kim', 'n'), awake, away).found).toBe(1);
    expect(bothState(say(r, 'kim', 'nn'), awake, away).found).toBeNull();
    // Only one awake: nothing starts behind the others' backs.
    expect(bothState(say(r, 'kim', 'yy'), new Set(['alex']), new Set(['sam', 'kim'])).found).toBeNull();
  });

  it('one person leaving does not stop the others', () => {
    let r = joinBoth(joinBoth(start(), 'sam')!, 'kim')!;
    r = say(say(say(r, 'alex', 'y'), 'sam', 'y'), 'kim', 'n');
    expect(bothState(r, here).found).toBeNull();
    expect(bothState(leaveBoth(r, 'kim')!, here).found).toBe(0);
    expect(bothState(r, new Set(['alex', 'sam'])).found).toBe(0);
    // Back again: what they said before still counts.
    expect(bothState(joinBoth(leaveBoth(r, 'kim')!, 'kim')!, here).found).toBeNull();
  });

  it('stays over when one of them leaves it to lay out new cards, but two who agree after that still find theirs', () => {
    const two = say(say(joinBoth(start(), 'sam')!, 'alex', 'yyn'), 'sam', 'nny');
    expect(bothState(leaveBoth({ ...two, over: true }, 'alex')!, here)).toEqual({ found: null, over: true });
    const three = say(joinBoth(two, 'kim')!, 'kim', 'nyn');
    expect(bothState(leaveBoth({ ...three, over: true }, 'sam')!, here)).toEqual({ found: 1, over: false });
  });

  it('is over when everybody in it has answered everything', () => {
    let r = say(joinBoth(start(), 'sam')!, 'alex', 'yny');
    r = say(r, 'sam', 'ny');
    expect(bothState(r, here).over).toBe(false);
    expect(bothState(say(r, 'sam', '--n'), here)).toEqual({ found: null, over: true });
  });

  it('an answer can be changed; one for no card, or from nobody in it, counts for nothing', () => {
    const r = joinBoth(start(), 'sam')!;
    expect(answerBoth(r, 'kim', 0, true)).toBeNull();
    expect(answerBoth(r, 'sam', 3, true)).toBeNull();
    expect(answerBoth(r, 'sam', -1, true)).toBeNull();
    const yes = answerBoth(r, 'sam', 0, true)!;
    expect(answerBoth(yes, 'sam', 0, true)).toBeNull();
    expect(answerBoth(yes, 'sam', 0, false)!.people.sam!.said).toBe('n--');
  });

  it('nothing changes twice', () => {
    const r = start();
    expect(joinBoth(r, 'alex')).toBeNull();
    expect(leaveBoth(r, 'kim')).toBeNull();
  });

  it('takes only YouTube videos, each once, with a title', () => {
    expect(cleanBothCards([...cards, cards[0], { id: 'x' }, null, { id: 'ddddddddddd', title: ' \u202E ' }])).toEqual(cards);
    expect(cleanBothCards([{ ...cards[0], seconds: 90 }, { ...cards[1], seconds: -4 }])).toEqual([{ ...cards[0], seconds: 90 }, cards[1]]);
    expect(cleanBothCards([cards[0]])).toBeNull();
    expect(cleanBothCards('no')).toBeNull();
    const many = Array.from({ length: 40 }, (_, i) => ({ id: `v${String(i).padStart(10, '0')}`, title: `T${i}` }));
    expect(cleanBothCards(many)).toHaveLength(20);
  });
});
