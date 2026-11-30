// 🎟️ Five Frames (TR "Beş Kare"): the daily five-letter word game played beside the video (docs/internal/archive/cards-done.md "Daily word
// game", research `docs/internal/research/word-game.md`, look `docs/internal/design/side-games/word/`). Pure rules,
// no DOM and no network: the same word for everyone on the same local day, seven tries, marks per letter, a share
// line without spoilers, one versioned JSON save in `localStorage` (`FRAMES_KEY`). Word lists live in their own
// modules; these rules take them as arguments (GC1: except the small retired-answers list).

import { RETIRED, RETIRED_FROM_DAY } from './words/retired.ts';
import { COMMON_FROM_DAY, UNCOMMON } from './words/uncommon.ts';

export const FRAMES_KEY = 'fiveFrames';
export const FRAMES_VERSION = 1;
export const WORD_LENGTH = 5;
export const MAX_TRIES = 7;

export type Lang = 'en' | 'tr';
export const LANGS: readonly Lang[] = ['en', 'tr'];

/** Letters each language's words and keyboard use, in alphabetical order (the letter tray shows them like this). */
export const ALPHABET: Record<Lang, readonly string[]> = {
  en: Array.from('abcdefghijklmnopqrstuvwxyz'),
  tr: Array.from('abcçdefgğhıijklmnoöprsştuüvyz'),
};

/** ✓ right place · • in the word, another place · – not in the word. */
export type Mark = 'hit' | 'near' | 'miss';

/** Lower case the way the language does it (Turkish: I → ı, İ → i), composed, trimmed. */
export function normalize(word: string, lang: Lang): string {
  const text = word.normalize('NFC').trim();
  return lang === 'tr' ? text.toLocaleLowerCase('tr') : text.toLowerCase();
}

/** Upper case for showing letters (Turkish: i → İ, ı → I). */
export function upper(letter: string, lang: Lang): string {
  return lang === 'tr' ? letter.toLocaleUpperCase('tr') : letter.toUpperCase();
}

/** The letters of a word (Turkish letters are single code points once composed). */
export const letters = (word: string): string[] => Array.from(word);

/** Is this a five-letter word of the language's alphabet (already normalized)? */
export function wellFormed(word: string, lang: Lang): boolean {
  const chars = letters(word);
  return chars.length === WORD_LENGTH && chars.every((c) => ALPHABET[lang].includes(c));
}

/**
 * Marks a guess against the answer (both normalized). Repeated letters count only as often as the answer has them:
 * right places first, then "in the word" from left to right.
 */
export function score(guess: string, answer: string): Mark[] {
  const g = letters(guess);
  const a = letters(answer);
  const marks: Mark[] = g.map(() => 'miss');
  const left = new Map<string, number>();
  g.forEach((c, i) => {
    if (a[i] === c) marks[i] = 'hit';
    else left.set(a[i]!, (left.get(a[i]!) ?? 0) + 1);
  });
  g.forEach((c, i) => {
    if (marks[i] === 'hit') return;
    const n = left.get(c) ?? 0;
    if (n > 0) {
      marks[i] = 'near';
      left.set(c, n - 1);
    }
  });
  return marks;
}

/** The best mark each letter got so far (for the letter tray). */
export function trayMarks(guesses: readonly string[], answer: string): Map<string, Mark> {
  const rank: Record<Mark, number> = { miss: 0, near: 1, hit: 2 };
  const best = new Map<string, Mark>();
  for (const guess of guesses) {
    const marks = score(guess, answer);
    letters(guess).forEach((c, i) => {
      const mark = marks[i]!;
      const was = best.get(c);
      if (!was || rank[mark] > rank[was]) best.set(c, mark);
    });
  }
  return best;
}

/** Day 1 = 1 Nov 2026. A day is the player's own calendar day (like a newspaper puzzle). */
export const FIRST_DAY_UTC = Date.UTC(2026, 10, 1);
export function dayNumber(date: Date = new Date()): number {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((local - FIRST_DAY_UTC) / 86_400_000) + 1;
}

/** A small seeded random (mulberry32): the same numbers on every device. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LANG_SEED: Record<Lang, number> = { en: 0x5eed_0001, tr: 0x5eed_0002 };

/**
 * The answer of a day: the list shuffled with a fixed seed, one word a day, a new shuffle every time the list runs
 * out (so every word comes once per round). Days before day 1 count as day 1.
 *
 * GC1 (owner, 22 Nov 2026): from `RETIRED_FROM_DAY` on, a list given its retired words (`retiredWords`, from
 * `./words/retired.ts`: obscure, odd or crude answers) plays without them, as a fresh walk that starts on that day.
 * Every earlier day keeps its word, because it is still drawn from the whole list; retired words stay allowed guesses.
 */
export function answerFor(day: number, answers: readonly string[], lang: Lang, salt = 0, retired?: ReadonlySet<string>): string {
  if (!answers.length) throw new Error('no answers');
  if (retired?.size && day >= RETIRED_FROM_DAY) {
    const kept = answers.filter((w) => !retired.has(w));
    if (kept.length && kept.length < answers.length) return walk(day - RETIRED_FROM_DAY + 1, kept, lang, salt + RETIRED_SALT);
  }
  return walk(day, answers, lang, salt);
}

const retiredSets = new Map<string, Set<string>>();
/** The retired answers of the daily word (`daily`) or of a category in a language (`RETIRED`, words split by spaces). */
export function retiredWords(lang: Lang, list: 'daily' | Category): ReadonlySet<string> {
  const key = `${lang}:${list}`;
  let set = retiredSets.get(key);
  if (!set) retiredSets.set(key, (set = new Set((RETIRED[key] ?? '').split(' ').filter(Boolean))));
  return set;
}
/** A walk after the trim gets its own shuffle (so it does not replay the old order's start). */
const RETIRED_SALT = 31_337;

function walk(day: number, answers: readonly string[], lang: Lang, salt: number): string {
  const index = Math.max(0, Math.floor(day) - 1);
  const round = Math.floor(index / answers.length);
  const order = answers.map((_, i) => i);
  const random = seeded(LANG_SEED[lang] + salt + round * 7919);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return answers[order[index % answers.length]!]!;
}

// ---- Levels (card FW2, owner: Easy / Medium (default) / Hard / Mixed) ----

/**
 * The word lists mark each answer with a band (`BANDS` in `./words/<lang>.ts`, from how often people use the word): 1
 * common, 2 known, 3 rare. Easy plays band 1, Medium 1–2 (odd or rare words never come), Hard 2–3 (no everyday word),
 * Mixed every answer. Each level has its own word of the day.
 */
export const LEVELS = ['easy', 'medium', 'hard', 'mixed'] as const;
export type Level = (typeof LEVELS)[number];
export const DEFAULT_LEVEL: Level = 'medium';
export const isLevel = (value: unknown): value is Level => LEVELS.includes(value as Level);
const LEVEL_BANDS: Record<Level, string> = { easy: '1', medium: '12', hard: '23', mixed: '123' };
/** Medium keeps the salt the daily word had before levels (0); the others get their own shuffle. */
const LEVEL_SALT: Record<Level, number> = { easy: 7_001, medium: 0, hard: 14_009, mixed: 21_017 };
export const levelSalt = (level: Level): number => LEVEL_SALT[level];

/** The words of a level (`bands`: one digit per word, same order). Missing bands, or none left: every word. */
export function levelWords(words: readonly string[], bands: string | undefined, level: Level): string[] {
  if (!bands || bands.length !== words.length || level === 'mixed') return [...words];
  const keep = LEVEL_BANDS[level];
  const out = words.filter((_, i) => keep.includes(bands[i]!));
  return out.length ? out : [...words];
}

/** QZ10 (owner, 28 Nov 2026): Easy and Medium (the default and the daily word) give only everyday words. */
export const everydayLevel = (level: Level): boolean => level === 'easy' || level === 'medium';
const uncommonSets = new Map<Lang, Set<string>>();
/** The answers that are real but not everyday words (`./words/uncommon.ts`): never Easy or Medium from `COMMON_FROM_DAY`. */
export function uncommonWords(lang: Lang): ReadonlySet<string> {
  let set = uncommonSets.get(lang);
  if (!set) uncommonSets.set(lang, (set = new Set(UNCOMMON[lang].split(' ').filter(Boolean))));
  return set;
}
/** A walk from the everyday day on gets its own shuffle too. */
const COMMON_SALT = 47_111;

/** The answers a level plays today and on (no retired words; at Easy and Medium no uncommon ones): practice words. */
export function playableWords(answers: readonly string[], bands: string | undefined, lang: Lang, level: Level): string[] {
  const retired = retiredWords(lang, 'daily');
  const uncommon = everydayLevel(level) ? uncommonWords(lang) : new Set<string>();
  const out = levelWords(answers, bands, level).filter((w) => !retired.has(w) && !uncommon.has(w));
  return out.length ? out : levelWords(answers, bands, level);
}

/**
 * The answer of a day at a level (the same for everyone at that level). QZ10: from `COMMON_FROM_DAY` (30 Nov 2026) on,
 * Easy and Medium walk their everyday words only (`playableWords`), a fresh walk from that day; every earlier day
 * keeps its word, and Hard and Mixed are unchanged.
 */
export function levelAnswer(day: number, answers: readonly string[], bands: string | undefined, lang: Lang, level: Level): string {
  if (everydayLevel(level) && day >= COMMON_FROM_DAY) {
    const words = playableWords(answers, bands, lang, level);
    if (words.length) return walk(day - COMMON_FROM_DAY + 1, words, lang, levelSalt(level) + COMMON_SALT);
  }
  return answerFor(day, levelWords(answers, bands, level), lang, levelSalt(level), retiredWords(lang, 'daily'));
}

/** GL5: the Duel's own shuffle. */
const DUEL_SALT = 90_917;
/** GL5: the solo game's words of `day` and the next day, at every level (a Duel word must be none of them). */
export function soloWordsNear(day: number, answers: readonly string[], bands: string | undefined, lang: Lang): Set<string> {
  const out = new Set<string>();
  for (const d of [day, day + 1]) for (const level of LEVELS) out.add(levelAnswer(d, answers, bands, lang, level));
  return out;
}
/**
 * GL5 (design call, `docs/internal/design/games/five-frames-duel.md` "The Duel's word of the day"): the Duel's word of
 * the day is its own (the same at every Duel table that day and level), never a word the solo game plays today or
 * tomorrow at any level, so playing the Duel tells nobody today's solo word (and the solo game spoils no Duel).
 */
export function duelAnswer(day: number, answers: readonly string[], bands: string | undefined, lang: Lang, level: Level): string {
  const solo = soloWordsNear(day, answers, bands, lang);
  const words = playableWords(answers, bands, lang, level).filter((w) => !solo.has(w));
  return words.length ? walk(day, words, lang, levelSalt(level) + DUEL_SALT) : levelAnswer(day, answers, bands, lang, level);
}

// ---- Categories (card FW1): a daily word from one list (countries, cities, …), the category shown as the hint ----

/** The categories, in the order the game lists them (the word modules have one packed list each). */
/** FW4 (22 Nov 2026) added body, clothes and plants; only ever add at the end (each category's shuffle uses its place). */
export const CATEGORY_IDS = ['countries', 'cities', 'animals', 'food', 'jobs', 'nature', 'home', 'body', 'clothes', 'plants'] as const;
export type Category = (typeof CATEGORY_IDS)[number];
export const isCategory = (value: unknown): value is Category => CATEGORY_IDS.includes(value as Category);

/** Each category gets its own shuffle, so two categories never walk their lists in step. */
const categorySalt = (cat: Category): number => (CATEGORY_IDS.indexOf(cat) + 1) * 104_729;

/** The answer of a day in a category (the same for everyone, like the daily word); FW2: at a level (bands per word). */
export function categoryAnswer(day: number, words: readonly string[], lang: Lang, cat: Category, level: Level = 'mixed', bands?: string): string {
  return answerFor(day, levelWords(words, bands, level), lang, categorySalt(cat) + (level === 'mixed' ? 0 : levelSalt(level) + 3), retiredWords(lang, cat));
}

/** Unpacks a word module's CATEGORIES (five letters each, glued together). A missing category is an empty list. */
export function decodeCategories(packed: Record<string, string>): Record<Category, string[]> {
  const out = {} as Record<Category, string[]>;
  for (const cat of CATEGORY_IDS) {
    const chars = Array.from(packed[cat] ?? '');
    const words: string[] = [];
    for (let i = 0; i + WORD_LENGTH <= chars.length; i += WORD_LENGTH) words.push(chars.slice(i, i + WORD_LENGTH).join(''));
    out[cat] = words;
  }
  return out;
}

export interface DayGame {
  day: number;
  guesses: string[];
}

export type GuessError = 'done' | 'short' | 'letters' | 'unknown' | 'repeat';

export interface Words {
  /** Is this (normalized) word allowed as a guess? Answers always are. */
  allowed: (word: string) => boolean;
}

export const solved = (game: DayGame, answer: string): boolean => game.guesses.includes(answer);
export const finished = (game: DayGame, answer: string): boolean => solved(game, answer) || game.guesses.length >= MAX_TRIES;

/** Checks and adds a guess. Returns null when it was added, or why not (nothing changes then). */
export function guess(game: DayGame, raw: string, answer: string, lang: Lang, words: Words): GuessError | null {
  if (finished(game, answer)) return 'done';
  const word = normalize(raw, lang);
  if (letters(word).length !== WORD_LENGTH) return 'short';
  if (!wellFormed(word, lang)) return 'letters';
  if (game.guesses.includes(word)) return 'repeat';
  if (word !== answer && !words.allowed(word)) return 'unknown';
  game.guesses.push(word);
  return null;
}

export interface Stats {
  played: number;
  won: number;
  /** Days won in a row (a missed or lost day ends it), and the best run. */
  streak: number;
  best: number;
  /** The last day counted (so a day is counted once). */
  last: number;
  /** Wins by number of tries: index 0 = solved in 1. */
  tries: number[];
}

export interface FramesSave {
  v: typeof FRAMES_VERSION;
  games: Partial<Record<Lang, DayGame>>;
  stats: Record<Lang, Stats>;
  /** FW1: today's game per language and category (`en:countries`); the stats and the streak are the daily word's only. */
  cats: Partial<Record<string, DayGame>>;
  /** FW2: the level picked (Medium if none), and today's games at the other levels (`en:easy`, `en:countries:hard`). */
  level?: Level;
  lv?: Partial<Record<string, DayGame>>;
}

const freshStats = (): Stats => ({ played: 0, won: 0, streak: 0, best: 0, last: 0, tries: Array.from({ length: MAX_TRIES }, () => 0) });
export const freshFrames = (): FramesSave => ({ v: FRAMES_VERSION, games: {}, stats: { en: freshStats(), tr: freshStats() }, cats: {} });

/** Counts a finished day once. A win continues the streak only if the day before was won too. */
export function record(save: FramesSave, lang: Lang, game: DayGame, answer: string): boolean {
  const stats = save.stats[lang];
  if (!finished(game, answer) || game.day <= stats.last) return false;
  const won = solved(game, answer);
  stats.played++;
  if (won) {
    stats.won++;
    stats.streak = stats.last === game.day - 1 ? stats.streak + 1 : 1;
    stats.best = Math.max(stats.best, stats.streak);
    const n = game.guesses.indexOf(answer);
    stats.tries[n] = (stats.tries[n] ?? 0) + 1;
  } else {
    stats.streak = 0;
  }
  stats.last = game.day;
  return true;
}

/**
 * The streak to show on `day` (BH2): a day without a win since the last one breaks it, even before the next finished
 * game records that (a player who won on day 5 and skipped day 6 sees 🔥 0 on day 7, not 🔥 3).
 */
export function liveStreak(stats: { streak: number; last: number }, day: number): number {
  return stats.last >= day - 1 ? stats.streak : 0;
}

/** Today's game in this language (FW2: at a level; Medium is the one saved before levels). */
export function today(save: FramesSave, lang: Lang, day: number, level: Level = DEFAULT_LEVEL): DayGame {
  if (level !== DEFAULT_LEVEL) return todayAt(save, `${lang}:${level}`, day);
  const game = save.games[lang];
  if (game && game.day === day) return game;
  const fresh = { day, guesses: [] };
  save.games[lang] = fresh;
  return fresh;
}

/** Today's game in a category: the saved one if it is today's, else a new empty one (one save per language and category). */
export function todayIn(save: FramesSave, lang: Lang, cat: Category, day: number, level: Level = 'mixed'): DayGame {
  if (level !== 'mixed') return todayAt(save, `${lang}:${cat}:${level}`, day);
  const key = `${lang}:${cat}`;
  const game = save.cats[key];
  if (game && game.day === day) return game;
  const fresh = { day, guesses: [] };
  save.cats[key] = fresh;
  return fresh;
}

/** FW2: a game kept under `save.lv[key]` (the levels other than the ones saved before levels). */
function todayAt(save: FramesSave, key: string, day: number): DayGame {
  save.lv ??= {};
  const game = save.lv[key];
  if (game && game.day === day) return game;
  const fresh = { day, guesses: [] };
  save.lv[key] = fresh;
  return fresh;
}

/**
 * The share line, without the word or any letter: "🍿 Five Frames #12 · 4/7", "… · X/7" when not solved; a category
 * game adds its name: "🍿 Five Frames #12 · 🌍 Countries · 4/7".
 */
export function shareLine(title: string, game: DayGame, answer: string, category?: string): string {
  const n = game.guesses.indexOf(answer);
  return `🍿 ${title} #${game.day}${category ? ` · ${category}` : ''} · ${n >= 0 ? n + 1 : 'X'}/${MAX_TRIES}`;
}

const num = (value: unknown, max: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(Math.min(value, max)) : 0;

/** Reads a save: broken or unknown versions start fresh, wrong fields are cleaned one by one. */
export function loadFrames(raw: unknown): FramesSave {
  let data: unknown = raw;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return freshFrames();
    }
  }
  if (!data || typeof data !== 'object' || (data as { v?: unknown }).v !== FRAMES_VERSION) return freshFrames();
  const record = data as Record<string, unknown>;
  const save = freshFrames();
  const games = (record.games && typeof record.games === 'object' ? record.games : {}) as Record<string, unknown>;
  const cats = (record.cats && typeof record.cats === 'object' ? record.cats : {}) as Record<string, unknown>;
  const readGame = (game: unknown, lang: Lang): DayGame | null => {
    if (!game || typeof game !== 'object' || !Array.isArray((game as { guesses?: unknown }).guesses)) return null;
    const g = game as { day?: unknown; guesses: unknown[] };
    const words = g.guesses
      .filter((w): w is string => typeof w === 'string')
      .map((w) => normalize(w, lang))
      .filter((w) => wellFormed(w, lang))
      .slice(0, MAX_TRIES);
    return { day: num(g.day, 1e6), guesses: words };
  };
  const stats = (record.stats && typeof record.stats === 'object' ? record.stats : {}) as Record<string, unknown>;
  if (isLevel(record.level)) save.level = record.level;
  const lv = (record.lv && typeof record.lv === 'object' ? record.lv : {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(lv).slice(0, 64)) {
    const [lang, a, b] = key.split(':');
    const level = b ?? a;
    if (!(LANGS as readonly string[]).includes(lang!) || !isLevel(level) || (b !== undefined && !isCategory(a))) continue;
    const one = readGame(value, lang as Lang);
    if (one) (save.lv ??= {})[key] = one;
  }
  for (const lang of LANGS) {
    const game = readGame(games[lang], lang);
    if (game) save.games[lang] = game;
    for (const cat of CATEGORY_IDS) {
      const one = readGame(cats[`${lang}:${cat}`], lang);
      if (one) save.cats[`${lang}:${cat}`] = one;
    }
    const s = stats[lang] as Record<string, unknown> | undefined;
    if (s && typeof s === 'object') {
      const t = save.stats[lang];
      t.played = num(s.played, 1e6);
      t.won = Math.min(t.played, num(s.won, 1e6));
      t.streak = num(s.streak, 1e6);
      t.best = Math.max(t.streak, num(s.best, 1e6));
      t.last = num(s.last, 1e6);
      if (Array.isArray(s.tries)) t.tries = t.tries.map((_, i) => num((s.tries as unknown[])[i], 1e6));
    }
  }
  return save;
}

/**
 * Unpacks a word list module (`./words/<lang>.ts`): every allowed guess, and the answers (base-36 positions in the
 * guesses). Used by the page and by the Five Frames Duel table's server.
 */
export function decodeWords(packed: string, answerIndex: string): { allowed: Set<string>; answers: string[] } {
  const chars = Array.from(packed);
  const words: string[] = [];
  for (let i = 0; i + WORD_LENGTH <= chars.length; i += WORD_LENGTH) words.push(chars.slice(i, i + WORD_LENGTH).join(''));
  const answers = answerIndex.split(',').map((n) => words[parseInt(n, 36)]!).filter(Boolean);
  return { allowed: new Set(words), answers };
}

export const saveFrames = (save: FramesSave): string => JSON.stringify(save);
