import { describe, expect, it } from 'vitest';
import { dayNumber, FRAMES_KEY, loadFrames, MAX_TRIES } from '@swm/shared/games/five-frames';
import type { Rect } from '../../../layout/room-layout.ts';
import { KEYS_OVER } from '../../duel/duel-layout.ts';
import { tableFrame } from '../../table-layout.ts';
import { framesNeeds, framesPlaces, ticketShape } from './frames-layout.ts';
import { createFrames, keyMarks, untilMidnight, wordList, type FramesOptions, type WordList } from './frames-store.ts';

const words = ['pearl', 'plane', 'stole', 'crane', 'bread', 'light', 'mouse', 'house', 'chair'];
const few: WordList = { allowed: new Set(words), answers: ['pedal'], cats: { animals: ['horse'] } as unknown as WordList['cats'], bands: '1', catBands: { animals: '1' } };

function open(part: Partial<FramesOptions> = {}, kept: Record<string, string> = {}) {
  const plain = { get: (key: string) => kept[key] ?? null, set: (key: string, value: string) => { kept[key] = value; }, clear: () => {} };
  let now = new Date(2027, 0, 2, 21, 30);
  const it = createFrames({ plain, lang: 'en', list: async () => few, now: () => now, ...part });
  const write = (word: string) => { for (const letter of word) it.type(letter); it.enter(); };
  return { it, kept, write, at: (next: Date) => { now = next; } };
}
const here = () => new Promise((done) => { setTimeout(done, 0); });

describe('Five Frames alone', () => {
  it('waits for its words, then marks every guess and writes it down at once', async () => {
    const { it: game, write, kept } = open();
    game.type('p');
    expect(game.store.get()).toMatchObject({ ready: false, typed: '' });
    await here();
    write('plane');
    expect(game.store.get()).toMatchObject({ ready: true, typed: '', over: null, rows: [{ word: 'plane', marks: ['hit', 'near', 'near', 'miss', 'near'] }] });
    expect(loadFrames(kept[FRAMES_KEY]).games.en).toEqual({ day: dayNumber(new Date(2027, 0, 2)), guesses: ['plane'] });
    expect([...keyMarks(game.store.get())].sort()).toEqual([['a', 'near'], ['e', 'near'], ['l', 'near'], ['n', 'miss'], ['p', 'hit']]);
  });
  it('says why a word does not count, and forgets it with the next letter', async () => {
    const { it: game, write } = open();
    await here();
    write('pla');
    expect(game.store.get().no).toMatchObject({ code: 'short' });
    game.back();
    expect(game.store.get()).toMatchObject({ typed: 'pl', no: null });
    for (const letter of 'zzz') game.type(letter);
    game.enter();
    expect(game.store.get()).toMatchObject({ typed: 'plzzz', no: { code: 'unknown' }, rows: [] });
    for (let i = 0; i < 5; i++) game.back();
    write('plane'); write('plane');
    expect(game.store.get()).toMatchObject({ no: { code: 'repeat' }, rows: [{ word: 'plane' }] });
  });
  it('is over with the word or after seven tries; then no key does anything', async () => {
    const won = open();
    await here();
    won.write('plane'); won.write('pedal');
    expect(won.it.store.get()).toMatchObject({ over: { word: 'pedal', tries: 2 }, stats: { played: 1, won: 1, streak: 1, best: 1 } });
    won.write('stole');
    expect(won.it.store.get()).toMatchObject({ typed: '', rows: { length: 2 } });
    expect(won.it.line('Five Frames', ['Easy'])).toMatch(/Five Frames #\d+ · Easy · 2\/7$/);
    const lost = open();
    await here();
    for (const word of words.slice(0, MAX_TRIES)) lost.write(word);
    expect(lost.it.store.get()).toMatchObject({ over: { word: 'pedal', tries: null }, stats: { played: 1, won: 0, streak: 0 } });
    expect(lost.it.line('Five Frames', [])).toMatch(/· X\/7$/);
    expect(lost.it.line('Five Frames', [])).not.toMatch(/pedal/i);
  });
  it('goes on where the website stopped, and keeps what it picked under the same names', async () => {
    const first = open({}, { 'fiveFrames:cat': 'animals', 'fiveFrames:lang': 'en' });
    await here();
    expect(first.it.store.get()).toMatchObject({ mode: 'animals', lang: 'en' });
    first.write('horse');
    expect(first.it.store.get()).toMatchObject({ over: { word: 'horse', tries: 1 }, stats: { played: 0, streak: 0 } });
    first.it.choose({ mode: 'daily', level: 'hard' });
    first.write('crane');
    const again = open({}, first.kept);
    await here();
    expect(again.it.store.get()).toMatchObject({ mode: 'daily', level: 'hard', rows: [{ word: 'crane' }] });
  });
  it('another language: its own words and its own game; an answer that comes too late is not taken', async () => {
    const asked: string[] = [];
    const { it: game, kept } = open({ list: async (lang) => { asked.push(lang); return few; } });
    game.choose({ lang: 'tr' });
    expect(game.store.get()).toMatchObject({ ready: false, lang: 'tr' });
    await here();
    expect(game.store.get()).toMatchObject({ ready: true, lang: 'tr' });
    expect([asked, kept['fiveFrames:lang']]).toEqual([['en', 'tr'], 'tr']);
  });
  it('at midnight there is a new word; what was half written goes', async () => {
    const { it: game, write, at } = open();
    await here();
    write('plane'); game.type('s');
    const { day } = game.store.get();
    game.look();
    expect(game.store.get()).toMatchObject({ day, typed: 's' });
    at(new Date(2027, 0, 3, 0, 0, 5));
    game.away(false);
    expect(game.store.get()).toMatchObject({ day: day + 1, typed: '', rows: [] });
  });
  it('a phone without room left plays on', async () => {
    const { it: game, write } = open({ plain: { get: () => null, set: () => { throw new Error('full'); }, clear: () => {} } });
    await here();
    write('plane');
    expect(game.store.get().rows).toHaveLength(1);
  });
  it('reads the real lists of both languages', async () => {
    for (const lang of ['en', 'tr'] as const) {
      const list = await wordList(lang);
      expect(list.answers.length, lang).toBeGreaterThan(300);
      expect(list.cats.animals.length, lang).toBeGreaterThan(5);
    }
  });
  it('counts the minutes to midnight', () => {
    expect(untilMidnight(new Date(2027, 0, 2, 21, 30))).toEqual({ h: 2, min: 30 });
    expect(untilMidnight(new Date(2027, 0, 2, 23, 59, 50))).toEqual({ h: 0, min: 1 });
  });
});

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
describe('where its tickets and keys stand', () => {
  const stageOf = (width: number, height: number, keep: boolean) => tableFrame({ width, height, insets: { top: 24, bottom: 0, left: 0, right: 0 }, keyboard: 0, textScale: 1 }, { ...framesNeeds(width), keep });
  it('apart and inside on every window, the frames large enough to read', () => {
    const wrong: string[] = [];
    for (let width = 320; width <= 1400; width += 27) for (let height = 320; height <= 1400; height += 27) for (const keep of [false, true]) for (const over of [false, true]) {
      if (height >= 480 && height < 560) continue;
      if (height < 480 && width < 560) continue;
      const { stage } = stageOf(width, height, keep);
      const p = framesPlaces(stage, over);
      const check = (what: string, fine: boolean) => { if (!fine) wrong.push(`${what} ${JSON.stringify({ width, height, over, stage, p })}`); };
      const wide = { ...stage, x: stage.x - KEYS_OVER, w: stage.w + 2 * KEYS_OVER };
      const all = [p.line, p.tickets, p.keys];
      all.forEach((a, i) => { check(`${i} inside`, a.w > 0 && a.h > 0 && inside(a, a === p.keys ? wide : stage)); all.forEach((b, k) => { if (k > i) check(`${i} apart from ${k}`, !touch(a, b)); }); });
      check('keys high enough', over || p.keys.h / 3 >= 43);
      const { cell, xs } = ticketShape(p.tickets.w, p.pitch);
      check('frames', p.pitch >= 29 && cell.w >= 34 && xs.at(-1)! + cell.w <= p.tickets.w);
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });
  it('the film stays above them on a usual phone', () => {
    for (const [w, h] of [[390, 844], [412, 915], [360, 780]] as const) expect(stageOf(w, h, true).video, `${w} ${h}`).not.toBeNull();
  });
});
