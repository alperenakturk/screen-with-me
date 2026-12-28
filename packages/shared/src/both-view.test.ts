import { describe, expect, it } from 'vitest';
import type { Member, QueueItem } from './protocol.ts';
import type { SearchResult } from './youtube-search.ts';
import { answered, bothView, cardsOf, nextCard, queueCards, wanted, type MyBoth } from './both-view.ts';

const me: Member = { id: 'm', name: 'Kim' };
const sam: Member = { id: 's', name: 'Sam' };
const alex: Member = { id: 'a', name: 'Alex' };
const cards = [{ id: 'aaaaaaaaaaa', title: 'One' }, { id: 'bbbbbbbbbbb', title: 'Two' }, { id: 'ccccccccccc', title: 'Three' }];
const room = (both: MyBoth | null, blocked?: string[]) => ({ me: 'm', members: [me, sam, alex], both, ...(blocked ? { blocked } : {}) });
const round = (inside: string[], over = false) => ({ id: 'r1', by: 'Sam', cards, in: inside, ...(over ? { over: true as const } : {}) });

describe('choosing a video together', () => {
  it('knows where I am in it', () => {
    expect(bothView(room(null))).toEqual({ kind: 'start' });
    expect(bothView(room({ round: round(['s', 'a']), mine: null }))).toEqual({ kind: 'join', who: [sam, alex] });
    expect(bothView(room({ round: round(['m', 's']), mine: 'y--' }))).toEqual({ kind: 'cards', others: [sam] });
    expect(bothView(room({ round: round(['m', 's']), mine: 'yny' }))).toEqual({ kind: 'all', others: [sam] });
    expect(bothView(room({ round: round(['m', 's'], true), mine: 'yny' }))).toEqual({ kind: 'over' });
  });

  it('a round nobody is in any more, or one that is over without me, is no round to join', () => {
    expect(bothView(room({ round: round([]), mine: null }))).toEqual({ kind: 'start' });
    expect(bothView(room({ round: round(['s', 'a'], true), mine: null }))).toEqual({ kind: 'start' });
  });

  it('leaves out who I blocked', () => {
    expect(bothView(room({ round: round(['s']), mine: null }, ['s']))).toEqual({ kind: 'start' });
    expect(bothView(room({ round: round(['s', 'a']), mine: null }, ['s']))).toEqual({ kind: 'join', who: [alex] });
  });

  it('goes to the next card without an answer, also one I jumped over', () => {
    expect(nextCard('---')).toBe(0);
    expect(nextCard('yn-')).toBe(2);
    expect(nextCard('-n-', 2)).toBe(2);
    expect(nextCard('-ny', 2)).toBe(0);
    expect(nextCard('yny')).toBeNull();
  });

  it('writes an answer on its own place, also over an earlier one', () => {
    expect(answered('---', 1, true)).toBe('-y-');
    expect(answered('yy-', 0, false)).toBe('ny-');
  });

  it('knows which ones I want', () => {
    expect(wanted(cards, 'yny').map((c) => c.at)).toEqual([0, 2]);
  });

  it('makes cards of search results: no live ones and no Shorts, with their length', () => {
    const one = (id: string, over: Partial<SearchResult> = {}): SearchResult => ({ id, title: `T ${id}`, channel: 'C', duration: 61, live: false, ...over });
    expect(cardsOf([one('aaaaaaaaaaa'), one('bbbbbbbbbbb', { live: true, duration: null }), one('ccccccccccc', { short: true }), one('ddddddddddd', { duration: null })]))
      .toEqual([{ id: 'aaaaaaaaaaa', title: 'T aaaaaaaaaaa', seconds: 61 }, { id: 'ddddddddddd', title: 'T ddddddddddd' }]);
  });

  it('makes cards of the queue: YouTube videos whose title is known, each once', () => {
    const item = (id: string, title: string | null, media: object = { kind: 'youtube', id }): QueueItem => ({ id: `q${id}`, title, by: 'Sam', media } as QueueItem);
    const queue = [item('aaaaaaaaaaa', 'One'), item('bbbbbbbbbbb', null), item('ccccccccccc', 'Three', { kind: 'youtube', id: 'ccccccccccc', short: true }), item('x', 'Film', { kind: 'vimeo', id: '1' }), item('aaaaaaaaaaa', 'One')];
    expect(queueCards(queue)).toEqual([{ id: 'aaaaaaaaaaa', title: 'One' }]);
  });
});
