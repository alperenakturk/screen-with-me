import {
  ALPHABET, categoryAnswer, dayNumber, decodeCategories, decodeWords, DEFAULT_LEVEL, finished, FRAMES_KEY, guess, isCategory, letters, liveStreak, levelAnswer, loadFrames, record, saveFrames, score, shareLine,
  solved, today, todayIn, WORD_LENGTH, type Category, type FramesSave, type GuessError, type Lang, type Level, type Mark, type Stats,
} from '@swm/shared/games/five-frames';
import type { PlainStore } from '../../../core/stores.ts';

/** Which word: the one of the day, or one of a category (the category is the hint). */
export type Mode = 'daily' | Category;
export interface WordList { allowed: ReadonlySet<string>; answers: readonly string[]; cats: Record<Category, string[]>; bands: string; catBands: Record<string, string> }
/** The lists are read when the game is opened, one language at a time: together they are 120 KB. */
export const wordList = async (lang: Lang): Promise<WordList> => {
  const { WORDS, ANSWERS, CATEGORIES, BANDS, CATEGORY_BANDS } = lang === 'tr' ? await import('@swm/shared/games/words/tr') : await import('@swm/shared/games/words/en');
  return { ...decodeWords(WORDS, ANSWERS), cats: decodeCategories(CATEGORIES), bands: BANDS, catBands: CATEGORY_BANDS };
};

export interface FramesState {
  lang: Lang;
  mode: Mode;
  level: Level;
  day: number;
  /** The words are here. */
  ready: boolean;
  rows: readonly { word: string; marks: readonly Mark[] }[];
  typed: string;
  /** Why the last word did not count; `key` changes each time. */
  no: { key: number; code: Exclude<GuessError, 'done'> } | null;
  /** The game is over: the word, and in how many tries it was found (`null`: not at all). */
  over: { word: string; tries: number | null } | null;
  stats: Pick<Stats, 'played' | 'won' | 'best'> & { streak: number };
}

export interface FramesSession {
  store: { get(): FramesState; subscribe(listener: () => void): () => void };
  type(letter: string): void;
  back(): void;
  enter(): void;
  choose(part: Partial<Pick<FramesState, 'lang' | 'mode' | 'level'>>): void;
  /** A minute has passed: perhaps it is tomorrow. */
  look(): void;
  away(on: boolean): void;
  /** The result without a letter in it, to copy. */
  line(title: string, names: readonly string[]): string;
  leave(): void;
}

export interface FramesOptions { plain: PlainStore; lang: Lang; list?: typeof wordList; now?: () => Date }

/** Where the website keeps which language and which word I picked. */
const LANG_KEY = `${FRAMES_KEY}:lang`;
const MODE_KEY = `${FRAMES_KEY}:cat`;

/** Five Frames alone: the website's rules and its save (`packages/shared/src/games/five-frames.ts`), without a screen. */
export function createFrames({ plain, lang: mine, list = wordList, now = () => new Date() }: FramesOptions): FramesSession {
  const save: FramesSave = loadFrames(plain.get(FRAMES_KEY));
  const picked = plain.get(LANG_KEY);
  const cat = plain.get(MODE_KEY);
  let lang: Lang = picked === 'tr' || picked === 'en' ? picked : mine;
  let mode: Mode = isCategory(cat) ? cat : 'daily';
  let words: WordList | null = null;
  let answer = '';
  let day = dayNumber(now());
  let typed = '';
  let no: FramesState['no'] = null;
  let nos = 0;
  let here = true;
  const listeners = new Set<() => void>();

  const level = () => save.level ?? DEFAULT_LEVEL;
  const game = () => (mode === 'daily' ? today(save, lang, day, level()) : todayIn(save, lang, mode, day, level()));
  /** A phone without room left: the game goes on, it only is not remembered. */
  const keep = (key: string, value: string) => { try { plain.set(key, value); } catch { /* nothing to do about it */ } };
  const view = (): FramesState => {
    const { guesses } = game();
    const s = save.stats[lang];
    return {
      lang, mode, level: level(), day, ready: words !== null, typed, no,
      rows: words ? guesses.map((word) => ({ word, marks: score(word, answer) })) : [],
      over: words && finished(game(), answer) ? { word: answer, tries: solved(game(), answer) ? guesses.indexOf(answer) + 1 : null } : null,
      stats: { played: s.played, won: s.won, best: s.best, streak: liveStreak(s, day) },
    };
  };
  let state = view();
  const change = () => { state = view(); for (const listener of [...listeners]) listener(); };

  function choose() {
    if (!words) return;
    const some = mode === 'daily' ? [] : words.cats[mode];
    answer = mode !== 'daily' && some.length ? categoryAnswer(day, some, lang, mode, level(), words.catBands[mode]) : levelAnswer(day, words.answers, words.bands, lang, level());
  }
  function load() {
    const wanted = lang;
    words = null;
    void list(wanted).then((all) => {
      if (!here || lang !== wanted) return;
      words = all;
      choose();
      change();
    }, () => { /* the app's own file: it is there, or the app is broken */ });
  }
  load();

  const may = () => here && words !== null && !finished(game(), answer);
  function look() {
    const next = dayNumber(now());
    if (next === day) return;
    day = next;
    typed = '';
    no = null;
    choose();
    change();
  }
  return {
    store: { get: () => state, subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); } },
    type(letter) {
      if (!may() || !ALPHABET[lang].includes(letter) || letters(typed).length >= WORD_LENGTH) return;
      typed += letter;
      no = null;
      change();
    },
    back() {
      if (!may() || !typed) return;
      typed = letters(typed).slice(0, -1).join('');
      no = null;
      change();
    },
    enter() {
      if (!may() || !words) return;
      const one = game();
      const extra = mode === 'daily' ? [] : words.cats[mode];
      const wrong = guess(one, typed, answer, lang, { allowed: (word) => words!.allowed.has(word) || extra.includes(word) });
      if (wrong === 'done') return;
      if (wrong) { no = { key: ++nos, code: wrong }; return change(); }
      typed = '';
      no = null;
      // Only the word of the day counts for the days in a row.
      if (mode === 'daily') record(save, lang, one, answer);
      keep(FRAMES_KEY, saveFrames(save));
      change();
    },
    choose(part) {
      const other = part.lang !== undefined && part.lang !== lang;
      if (other) { lang = part.lang!; keep(LANG_KEY, lang); }
      if (part.mode !== undefined && part.mode !== mode) { mode = part.mode; keep(MODE_KEY, mode); }
      if (part.level !== undefined && part.level !== level()) { save.level = part.level; keep(FRAMES_KEY, saveFrames(save)); }
      typed = '';
      no = null;
      if (other) load(); else choose();
      change();
    },
    look,
    away(on) { if (!on) look(); },
    line: (title, names) => shareLine(title, game(), answer, names.join(' · ') || undefined),
    leave() { here = false; listeners.clear(); },
  };
}

/** The best mark every letter has had, for the keys. */
export const keyMarks = ({ rows }: Pick<FramesState, 'rows'>): ReadonlyMap<string, Mark> => {
  const best = new Map<string, Mark>();
  const rank = { miss: 0, near: 1, hit: 2 } as const;
  for (const { word, marks } of rows) letters(word).forEach((letter, i) => { const mark = marks[i]!; const had = best.get(letter); if (had === undefined || rank[mark] > rank[had]) best.set(letter, mark); });
  return best;
};

/** Hours and minutes until the phone's next midnight. */
export function untilMidnight(now: Date): { h: number; min: number } {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const min = Math.max(1, Math.ceil((next.getTime() - now.getTime()) / 60_000));
  return { h: Math.floor(min / 60), min: min % 60 };
}
