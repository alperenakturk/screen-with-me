import { describe, expect, it } from 'vitest';
import type { QuizClientMessage, QuizPlayer, QuizServerMessage } from '@swm/shared/games/quiz';
import { decodeSeen } from '@swm/shared/games/quiz';
import type { Line, LineOptions } from '../line.ts';
import { createQuiz, type QuizOptions } from './quiz-session.ts';
import { comesNext, answersOf, canAnswer, guessesOf, isHost, mayJoke, momentOf, playing, standing } from './quiz-store.ts';

type State = Extract<QuizServerMessage, { t: 'state' }>;
const player = (id: string, name: string, part: Partial<QuizPlayer> = {}): QuizPlayer => ({ id, name, score: 0, answered: false, streak: 0, joker: false, online: true, ...part });
const alex = player('a', 'Alex');
const sam = player('s', 'Sam');
const table = (part: Partial<State> = {}): State => ({ t: 'state', phase: 'lobby', players: [alex, sam], n: 0, total: 10, endsAt: null, lang: 'en', topic: 'mix', count: 10, host: 'a', mode: 'classic', laps: 1, level: 'mix', win: 'points', ...part });
const asked = (part: Partial<State> = {}): State => table({ phase: 'question', n: 3, question: 'Which one?', options: ['one', 'two', 'three', 'four'], cat: 'space', qid: 42, endsAt: 15_000, ...part });

function quiz(part: Partial<QuizOptions> = {}) {
  const sent: QuizClientMessage[] = [];
  let line!: LineOptions<QuizClientMessage, QuizServerMessage>;
  let up = true;
  let now = 0;
  const session = createQuiz({
    origin: 'https://example.test', table: 't1', name: 'Alex', avatar: 'astronaut', cid: 'c'.repeat(32), lang: 'en', now: () => now, ...part,
    connect: (options) => {
      line = options;
      return { connect() {}, send: (m) => { if (up) sent.push(m); return up; }, away() {}, retry() {}, close() {} } satisfies Line<QuizClientMessage>;
    },
  });
  const says = (m: QuizServerMessage) => line.onMessage(m);
  const open = (state: State = table()) => { line.onState('open'); says({ t: 'welcome', you: 'a', now: 0 }); says(state); };
  return { session, sent, says, open, get: () => session.store.get(), hello: () => line.hello(), link: (s: Parameters<typeof line.onState>[0]) => line.onState(s), cut: (on: boolean) => { up = !on; }, at: (ms: number) => { now = ms; } };
}

describe('a quiz', () => {
  it('says hello with the language of the phone and what it has already asked me', () => {
    const { hello, open } = quiz({ seen: [3, 9] });
    expect(hello()).toMatchObject({ t: 'hello', v: 4, name: 'Alex', lang: 'en' });
    open(asked());
    const again = hello();
    expect(again.t === 'hello' && decodeSeen(again.seen!)).toEqual([3, 9, 42]);
  });

  it('only the host sets and starts, and never alone', () => {
    const { session, sent, open, says, get } = quiz();
    open();
    expect(isHost(get())).toBe(true);
    session.set({ count: 5 });
    session.start();
    expect(sent).toEqual([{ t: 'settings', count: 5 }, { t: 'start' }]);
    says(table({ host: 's' }));
    expect(isHost(get())).toBe(false);
    session.start();
    expect(sent).toHaveLength(2);
    says(table({ players: [alex, player('s', 'Sam', { online: false })] }));
    session.start();
    expect(sent).toHaveLength(2);
  });

  it('shows my answer at once, once', () => {
    const { session, sent, open, get } = quiz();
    open(asked());
    expect(session.answer(1)).toBe(true);
    expect(session.answer(2)).toBe(false);
    expect(sent).toEqual([{ t: 'answer', n: 3, pick: 1 }]);
    expect(canAnswer(get())).toBe(false);
    expect(answersOf(get()).map((a) => a.look)).toEqual(['faded', 'mine', 'faded', 'faded']);
  });

  it('marks nothing when there is no line', () => {
    const { session, open, get, cut } = quiz();
    open(asked());
    cut(true);
    expect(session.answer(1)).toBe(false);
    expect(answersOf(get()).map((a) => a.look)).toEqual(['free', 'free', 'free', 'free']);
  });

  it('half of the answers go, and a hidden one is no answer', () => {
    const { session, sent, open, says, get } = quiz();
    open(asked());
    session.joker('fifty');
    says({ t: 'fifty', n: 3, hide: [0, 2] });
    says(asked({ players: [player('a', 'Alex', { jokers: ['fifty'], joker: true }), sam] }));
    expect(answersOf(get()).map((a) => a.look)).toEqual(['hidden', 'free', 'hidden', 'free']);
    expect(session.answer(0)).toBe(false);
    expect(mayJoke(get(), 'fifty')).toBe(false);
    // One a question.
    expect(mayJoke(get(), 'second')).toBe(false);
    says(asked({ n: 4, qid: 43, players: [player('a', 'Alex', { jokers: ['fifty'], joker: true }), sam] }));
    expect(answersOf(get()).map((a) => a.look)).toEqual(['free', 'free', 'free', 'free']);
    expect([mayJoke(get(), 'fifty'), mayJoke(get(), 'second')]).toEqual([false, true]);
    expect(sent).toEqual([{ t: 'joker', n: 3, kind: 'fifty' }]);
  });

  it('second chance: the wrong one is crossed out and I answer once more', () => {
    const { session, sent, open, says, get } = quiz();
    open(asked());
    session.joker('second');
    session.answer(2);
    says({ t: 'again', n: 3, wrong: 2 });
    expect(answersOf(get()).map((a) => a.look)).toEqual(['free', 'free', 'missed', 'free']);
    expect(session.answer(2)).toBe(false);
    expect(session.answer(0)).toBe(true);
    expect(sent.at(-1)).toEqual({ t: 'answer', n: 3, pick: 0 });
  });

  it('double can still be played after the answer, the others cannot', () => {
    const { session, open, get } = quiz();
    open(asked());
    session.answer(1);
    expect([mayJoke(get(), 'double'), mayJoke(get(), 'fifty'), mayJoke(get(), 'second')]).toEqual([true, false, false]);
    session.joker('double');
    expect(mayJoke(get(), 'double')).toBe(false);
  });

  it('the reveal: the right one, my wrong one, who took what', () => {
    const { session, open, says, get } = quiz();
    open(asked());
    session.answer(1);
    const before = get();
    says(asked({ phase: 'reveal', correct: 3, players: [player('a', 'Alex', { answered: true, pick: 1, gained: 0 }), player('s', 'Sam', { answered: true, pick: 3, gained: 180, rank: 1, score: 180 })] }));
    const answers = answersOf(get());
    expect(answers.map((a) => a.look)).toEqual(['faded', 'wrong', 'faded', 'right']);
    expect(answers[3]!.people.map((p) => p.name)).toEqual(['Sam']);
    expect(momentOf(before, get())).toBe('wrong');
  });

  it('a guess is a number; the reveal lists everyone from the closest', () => {
    const { session, sent, open, says, get } = quiz();
    open(asked({ options: [], guess: true, endsAt: 20_000 }));
    expect(session.answer(1)).toBe(false);
    expect(mayJoke(get(), 'fifty')).toBe(false);
    expect(session.guess(1889)).toBe(true);
    expect(session.guess(1890)).toBe(false);
    expect(sent).toEqual([{ t: 'answer', n: 3, num: 1889 }]);
    says(asked({ phase: 'reveal', options: [], guess: true, value: 1890, players: [player('a', 'Alex', { answered: true, guess: 1889, gained: 200, rank: 1 }), player('s', 'Sam', { answered: true, guess: 1900, gained: 0, rank: 2 }), player('r', 'Robin')] }));
    expect(guessesOf(get()).map((g) => [g.player.name, g.off])).toEqual([['Alex', 1], ['Sam', 10], ['Robin', null]]);
    expect(get().mine?.num).toBe(1889);
  });

  it('coming back in the middle of a question: an answer that arrived stays, one that did not can be given again', () => {
    const { session, open, says, link, get } = quiz();
    open(asked());
    session.answer(1);
    link('reconnecting');
    expect(canAnswer(get())).toBe(false);
    open(asked({ players: [player('a', 'Alex', { answered: true }), sam] }));
    expect(answersOf(get())[1]!.look).toBe('mine');
    says(asked({ n: 4, qid: 43 }));
    session.answer(2);
    link('reconnecting');
    open(asked({ n: 4, qid: 43 }));
    expect(canAnswer(get())).toBe(true);
    expect(answersOf(get())[2]!.look).toBe('free');
  });

  it('back with a new app: answered, but which one only the table knows', () => {
    const { open, get } = quiz();
    open(asked({ players: [player('a', 'Alex', { answered: true }), sam] }));
    expect(canAnswer(get())).toBe(false);
    expect(answersOf(get()).map((a) => a.look)).toEqual(['faded', 'faded', 'faded', 'faded']);
  });

  it('counts by the table\'s clock', () => {
    const { session, open, at } = quiz();
    open(asked({ endsAt: 15_000 }));
    at(5_000);
    expect(session.left()).toBe(10_000);
    at(20_000);
    expect(session.left()).toBe(0);
  });

  it('somebody picks the topic', () => {
    const { session, sent, open, says } = quiz();
    const pick = table({ phase: 'pick', mode: 'tournament', round: 1, rounds: 3, picker: 'a', offer: ['space', 'music', 'food'], endsAt: 10_000 });
    open(pick);
    session.pick('history');
    session.pick('music');
    says({ ...pick, picker: 's' });
    session.pick('space');
    expect(sent).toEqual([{ t: 'pick', cat: 'music' }]);
  });

  it('the standing: points, or trophies in a tournament won by them; equal ones share a place', () => {
    const three = [player('a', 'Alex', { score: 300, wins: 1 }), player('s', 'Sam', { score: 200, wins: 2 }), player('r', 'Robin', { score: 300, wins: 1 })];
    const { open, says, get } = quiz();
    open(table({ phase: 'over', players: three }));
    expect(standing(get()).map((p) => [p.player.name, p.place])).toEqual([['Alex', 1], ['Robin', 1], ['Sam', 3]]);
    says(table({ phase: 'over', players: three, mode: 'tournament', win: 'trophies' }));
    expect(standing(get()).map((p) => p.player.name)[0]).toBe('Sam');
  });

  it('knows when leaving should ask', () => {
    const { open, says, get } = quiz();
    open();
    expect(playing(get())).toBe(false);
    says(asked());
    expect(playing(get())).toBe(true);
    says(table({ phase: 'over' }));
    expect(playing(get())).toBe(false);
  });

  it('keeps what has been asked and tells the app', () => {
    const kept: number[][] = [];
    const { open, says } = quiz({ onSeen: (ids) => kept.push([...ids]) });
    open(asked());
    says(asked({ endsAt: 14_000 }));
    says(asked({ n: 4, qid: 7 }));
    expect(kept).toEqual([[42], [42, 7]]);
  });
});

describe('after a reveal', () => {
  it('says what comes: a question, a topic, the final or the result', () => {
    const next = (part: object) => comesNext({ n: 3, total: 10, ...part } as never);
    expect([next({}), next({ n: 10 })]).toEqual(['question', 'result']);
    const cup = { round: 1, rounds: 4, total: 14 };
    expect([next({ ...cup, n: 2 }), next(cup), next({ ...cup, round: 3, n: 9 }), next({ ...cup, round: 4, n: 12, finale: true }), next({ ...cup, round: 4, n: 14, finale: true })]).toEqual(['question', 'topic', 'final', 'question', 'result']);
  });
});
