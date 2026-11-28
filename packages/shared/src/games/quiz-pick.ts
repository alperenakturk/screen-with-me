// Quiz question picking (QZ4: apart from `quiz.ts`, which the browser loads, so only the server and the tests load the
// whole bank; the browser gets a question's level as the state's `lv`).

import { QUIZ_BANK, QUIZ_CATEGORIES, guessValue, isRetired, questionStyle, styleFamily, type QuizCategory, type QuizEntry } from './quiz-questions.ts';
import { QUIZ_OFFER, QUIZ_QUESTIONS, QUIZ_ROUND_QUESTIONS, levelDifficulty, type QuizLang, type QuizLevel, type QuizQuestion, type QuizTopic } from './quiz.ts';

/** QZ5: four-option questions (`choice`) or closest-guess questions (`guess`). True / false and typed words are retired. */
export type QuizPoolKind = 'choice' | 'guess';

/** Questions of a language (and topic, level and kind), as bank ids. */
export function quizPool(lang: QuizLang, topic: QuizTopic = 'mix', only?: (entry: QuizEntry) => boolean, level: QuizLevel = 'mix', kind: QuizPoolKind = 'choice'): number[] {
  const d = levelDifficulty(level);
  const ids: number[] = [];
  QUIZ_BANK.forEach((entry, id) => {
    if (!entry[lang] || isRetired(entry) || (guessValue(entry) !== null) !== (kind === 'guess')) return;
    if ((topic === 'mix' || entry.c === topic) && (!d || (entry.d ?? 2) === d) && (!only || only(entry))) ids.push(id);
  });
  return ids;
}

/**
 * QZ10 (owner, 28 Nov 2026): a style may come at most this often in a game of `total` questions: once in five, twice
 * up to twenty, then twice in ten (a long tournament). The plain `other` questions are free.
 */
export const styleCap = (total: number): number => (total <= 5 ? 1 : total <= 20 ? 2 : Math.ceil(total / 10));
/** QZ10: in Mixed, a game is mostly medium: a fifth easy and a fifth hard (rounded, over the whole game). */
export const QUIZ_MIX = { easy: 0.2, hard: 0.2 } as const;
const styleOf = (id: number) => questionStyle(QUIZ_BANK[id]!);
/** QZ10: the caps and "not twice in a row" count a style's family (`styleFamily`: born / founded / year are one). */
const familyOf = (id: number): string => styleFamily(styleOf(id));
const levelOf = (id: number): 1 | 2 | 3 => QUIZ_BANK[id]!.d ?? 2;

/** QZ10: how many easy, medium and hard questions this pick asks (`[easy, medium, hard]`), so the game so far
 * (`before`) plus this pick come as near the `QUIZ_MIX` share as they can. */
export function levelPlan(count: number, before: readonly (1 | 2 | 3)[] = []): [number, number, number] {
  const total = before.length + count;
  const had = (d: number) => before.filter((x) => x === d).length;
  const easy = Math.max(0, Math.min(count, Math.round(total * QUIZ_MIX.easy) - had(1)));
  const hard = Math.max(0, Math.min(count - easy, Math.round(total * QUIZ_MIX.hard) - had(3)));
  return [easy, count - easy - hard, hard];
}

/** What one pick has used so far, shared by its guess and option draws: each style in the whole game (`game`, capped
 * at `cap`) and in this pick (`pick`, capped at `pickCap`: a tournament round or the finale has its own variety), and
 * each topic in this pick. */
interface Tally {
  game: Map<string, number>;
  pick: Map<string, number>;
  cats: Map<string, number>;
  cap: number;
  pickCap: number;
}
const bump = <K>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1);
function take(tally: Tally, id: number): void {
  bump(tally.game, familyOf(id));
  bump(tally.pick, familyOf(id));
  bump(tally.cats, QUIZ_BANK[id]!.c);
}

/** `count` random ids of a kind, skipping `avoid` while enough are left; a level, then a topic short of questions tops
 * up from the topic's other levels, then from every topic. `levels` (Mixed only): how many of each level. */
function drawIds(lang: QuizLang, count: number, total: number, random: () => number, topic: QuizTopic, avoided: ReadonlySet<number>, level: QuizLevel, kind: QuizPoolKind, tally: Tally, levels: readonly number[] | null, only?: (entry: QuizEntry) => boolean): number[] {
  let all = quizPool(lang, topic, only, level, kind);
  const topUp = (more: number[]) => (all = [...all, ...more.filter((id) => !all.includes(id))]);
  if (level !== 'mix' && all.length < count) topUp(quizPool(lang, topic, only, 'mix', kind));
  if (topic !== 'mix' && all.length < count) topUp(quizPool(lang, 'mix', only, level, kind));
  const fresh = all.filter((id) => !avoided.has(id));
  const pool = fresh.length >= count ? fresh : all;
  // QZ6: in Mixed, also one topic at most this often (the order then never puts one topic twice in a row).
  const catCap = topic === 'mix' ? Math.ceil(total / QUIZ_CATEGORIES.length) : Infinity;
  const skipped: number[] = [];
  const out: number[] = [];
  const draw = (from: number[], n: number) => {
    let got = 0;
    while (got < n && from.length) {
      const id = from.splice(Math.floor(random() * from.length), 1)[0]!;
      const style = familyOf(id);
      // QZ10: no style above its caps while the pool has others to give (the plain `other` ones up to half the pick,
      // so they can stand apart).
      const full = style === 'other' ? (tally.pick.get(style) ?? 0) >= Math.ceil(total / 2) : (tally.game.get(style) ?? 0) >= tally.cap || (tally.pick.get(style) ?? 0) >= tally.pickCap;
      if (full || (tally.cats.get(QUIZ_BANK[id]!.c) ?? 0) >= catCap) skipped.push(id);
      else {
        out.push(id);
        take(tally, id);
        got++;
      }
    }
  };
  if (levels) {
    levels.forEach((n, i) => draw(pool.filter((id) => levelOf(id) === i + 1), n));
    // A level short of questions: medium first, then any.
    const taken = new Set([...out, ...skipped]);
    draw(pool.filter((id) => !taken.has(id) && levelOf(id) === 2), count - out.length);
    const taken2 = new Set([...out, ...skipped]);
    draw(pool.filter((id) => !taken2.has(id)), count - out.length);
  } else draw(pool, count);
  // Only when nothing else is left: a skipped one after all. First one that only broke the topic cap, then one still
  // new to this pick (over the game's cap), so a round or the finale stays varied.
  const cost = (id: number) => {
    const f = familyOf(id);
    if (f === 'other') return 0;
    return (tally.pick.get(f) ?? 0) >= tally.pickCap ? 2 : (tally.game.get(f) ?? 0) >= tally.cap ? 1 : 0;
  };
  while (out.length < count && skipped.length) {
    const at = skipped.reduce((best, id, i) => (cost(id) < cost(skipped[best]!) ? i : best), 0);
    const id = skipped.splice(at, 1)[0]!;
    out.push(id);
    take(tally, id);
  }
  return out;
}

/**
 * QZ6 + QZ10: the order of a game's questions. Each next question is the one that least repeats the last: never the
 * same style as the one before (`questionStyle`: no "population of …" after "population of …"; two plain `other`
 * ones in a row only when nothing else fits), in Mixed never the same topic twice, no three easy or three hard in a
 * row (medium, the bulk, may run); and the game still warms up (easier first, harder towards the end). `slots`: the
 * places (0-based) the closest guesses take; `last`: the question asked just before (a tournament's earlier round).
 */
function order(choices: QuizQuestion[], guesses: QuizQuestion[], slots: ReadonlySet<number>, last?: QuizQuestion): QuizQuestion[] {
  const all = [...choices, ...guesses];
  const n = all.length;
  const style = new Map(all.map((q) => [q, familyOf(q.id)]));
  if (last) style.set(last, familyOf(last.id));
  const topics = new Set(all.map((q) => q.cat)).size > 1;
  const want = (at: number) => (n > 1 ? 1 + (2 * at) / (n - 1) : 2);
  // How much `q` after `out` breaks the rules (0: not at all).
  const clash = (out: QuizQuestion[], q: QuizQuestion): number => {
    const prev = out[out.length - 1] ?? last;
    const prev2 = out.length >= 2 ? out[out.length - 2] : out.length === 1 ? last : undefined;
    if (!prev) return 0;
    const same = style.get(q) === style.get(prev);
    return (same ? (style.get(q) === 'other' ? 10 : 100) : 0) + (topics && q.cat === prev.cat ? 30 : 0) + (q.level !== 2 && prev2 && q.level === prev.level && q.level === prev2.level ? 60 : 0);
  };
  const byRamp = (left: QuizQuestion[], at: number) => [...left].sort((a, b) => Math.abs(a.level - want(at)) - Math.abs(b.level - want(at)));
  const pool = (left: QuizQuestion[], at: number) => left.filter((q) => (slots.has(at) ? guesses : choices).includes(q));
  // A short search for an order that breaks no rule, closest to the ramp first (a few thousand steps at most).
  let steps = 0;
  const out: QuizQuestion[] = [];
  // `soft`: the clash a place may still carry (first none; then two plain `other` ones in a row may meet).
  let soft = 0;
  const search = (left: QuizQuestion[]): boolean => {
    if (!left.length) return true;
    // Questions alike in level, style and topic are interchangeable here: trying one of them is enough.
    const tried = new Set<string>();
    const ranked = byRamp(pool(left, out.length), out.length);
    // In the soft search, places without a clash still come first.
    if (soft) ranked.sort((a, b) => (clash(out, a) ? 1 : 0) - (clash(out, b) ? 1 : 0));
    for (const q of ranked) {
      const like = `${q.level}${style.get(q)}${q.cat}`;
      if (tried.has(like)) continue;
      tried.add(like);
      if (++steps > 4000) return false;
      if (clash(out, q) > soft) continue;
      out.push(q);
      if (search(left.filter((x) => x !== q))) return true;
      out.pop();
    }
    return false;
  };
  if (search(all)) return out;
  // None found: allow two plain `other` ones in a row (a fresh search), and only then break a rule.
  soft = 10;
  steps = 0;
  out.length = 0;
  if (search(all)) return out;
  // Still none (a topic with too little variety): each place takes the question that clashes least.
  out.length = 0;
  let left = [...all];
  while (left.length) {
    const ranked = byRamp(pool(left, out.length), out.length);
    const q = ranked.reduce((best, x) => (clash(out, x) < clash(out, best) ? x : best), ranked[0]!);
    out.push(q);
    left = left.filter((x) => x !== q);
  }
  return out;
}

/** A bank entry as asked: four options shuffled (the right one moves), or a closest guess with its number. */
function toQuestion(id: number, lang: QuizLang, random: () => number): QuizQuestion {
  const entry = QUIZ_BANK[id]!;
  const text = entry[lang]!;
  const level = entry.d ?? 2;
  const value = guessValue(entry);
  if (value !== null) return { id, cat: entry.c, level, question: text.q, options: [], correct: 0, guess: true, value };
  const given = text.o ?? [];
  const right = given[0]!;
  const options = [...given];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j]!, options[i]!];
  }
  return { id, cat: entry.c, level, question: text.q, options, correct: options.indexOf(right) };
}

/**
 * A game's questions: `count` in all, of which `guesses` are closest-guess questions (QZ5), of the language and topic,
 * skipping `avoid` (recently asked) while enough are left. QZ10: `before` are the ids this game already asked (a
 * tournament's earlier rounds), so the style caps, the level mix and "no style twice in a row" hold over the whole
 * game. In Mixed about 20 % easy, 60 % medium, 20 % hard (`levelPlan`); the guesses are medium first. The guesses
 * come spread out, the last one closing the game (5: …, guess; 10: 5th and 10th; 15: 5th, 10th and 15th).
 */
export function pickQuestions(
  lang: QuizLang,
  count: number = QUIZ_QUESTIONS,
  random: () => number = Math.random,
  topic: QuizTopic = 'mix',
  avoid: readonly number[] = [],
  only?: (entry: QuizEntry) => boolean,
  level: QuizLevel = 'mix',
  guesses = 0,
  before: readonly number[] = [],
): QuizQuestion[] {
  const avoided = new Set([...avoid, ...before]);
  const g = Math.max(0, Math.min(count, guesses));
  const tally: Tally = { game: new Map(), pick: new Map(), cats: new Map(), cap: styleCap(before.length + count), pickCap: styleCap(count) };
  for (const id of before) if (QUIZ_BANK[id]) bump(tally.game, familyOf(id));
  // QZ10: the level mix of this pick; the guesses take medium first, then easy and hard in turn.
  const plan = level === 'mix' ? levelPlan(count, before.filter((id) => QUIZ_BANK[id]).map(levelOf)) : null;
  let guessLevels: number[] | null = null;
  let choiceLevels: number[] | null = null;
  if (plan) {
    const gl = [0, Math.min(g, plan[1]), 0];
    for (let k = g - gl[1]!, i = 0; k > 0; k--, i++) {
      const at = i % 2 === 0 && plan[0] - gl[0]! > 0 ? 0 : plan[2] - gl[2]! > 0 ? 2 : 0;
      gl[at]!++;
    }
    guessLevels = gl;
    choiceLevels = plan.map((n, i) => Math.max(0, n - gl[i]!));
  }
  // Guesses first: they are few, and their styles (population, height …) must leave room in the caps.
  const guessIds = drawIds(lang, g, count, random, topic, avoided, level, 'guess', tally, guessLevels, only);
  const choiceIds = drawIds(lang, count - g, count, random, topic, avoided, level, 'choice', tally, choiceLevels, only);
  const choices = choiceIds.map((id) => toQuestion(id, lang, random));
  const guessed = guessIds.map((id) => toQuestion(id, lang, random));
  const total = choices.length + guessed.length;
  const slots = new Set(guessed.map((_, k) => Math.round(((k + 1) * total) / guessed.length) - 1));
  const lastId = before[before.length - 1];
  const last = lastId !== undefined && QUIZ_BANK[lastId] ? toQuestion(lastId, lang, () => 0) : undefined;
  return order(choices, guessed, slots, last);
}

/** QZ10 (Test Lab `quiz.plan`): what a game's questions (bank ids) look like, one line each: number, level, style,
 * kind, topic. */
export function questionPlan(ids: readonly number[]): string[] {
  const level = ['', 'easy', 'medium', 'hard'];
  return ids.filter((id) => QUIZ_BANK[id]).map((id, i) => `${i + 1}. ${level[levelOf(id)]} · ${styleOf(id)} · ${guessValue(QUIZ_BANK[id]!) !== null ? 'guess' : 'choice'} · ${QUIZ_BANK[id]!.c}`);
}

/** The categories a tournament picker is offered: `QUIZ_OFFER` different ones with questions in the language. */
export function quizOffer(lang: QuizLang, random: () => number = Math.random, level: QuizLevel = 'mix'): QuizCategory[] {
  const cats = QUIZ_CATEGORIES.filter((c) => quizPool(lang, c, undefined, level).length >= QUIZ_ROUND_QUESTIONS * 4);
  const out: QuizCategory[] = [];
  while (out.length < QUIZ_OFFER && cats.length) out.push(cats.splice(Math.floor(random() * cats.length), 1)[0]!);
  return out;
}

/**
 * QZ7 (Test Lab `quiz.long`): the bank's hardest questions to lay out in a language, as one short game: the longest
 * four-option question, the four-option question with the longest answers, the longest two-option question (its two
 * answers stand side by side) and the longest closest-guess question. A small phone's Quiz must fit each whole.
 */
export function longestQuestions(lang: QuizLang): QuizQuestion[] {
  const live = QUIZ_BANK.map((entry, id) => ({ entry, id, text: entry[lang] })).filter((r) => r.text && !isRetired(r.entry));
  const choice = live.filter((r) => guessValue(r.entry) === null && (r.text!.o?.length ?? 0) >= 2);
  const most = (rows: typeof live, size: (r: (typeof live)[number]) => number) => rows.reduce((best, r) => (size(r) > size(best) ? r : best)).id;
  const answers = (r: (typeof live)[number]) => (r.text!.o ?? []).reduce((sum, o) => sum + o.length, 0);
  const four = choice.filter((r) => r.text!.o!.length === 4);
  const two = choice.filter((r) => r.text!.o!.length === 2);
  const ids = [
    most(four, (r) => r.text!.q.length),
    most(four, answers),
    most(two, (r) => r.text!.q.length + 2 * Math.max(...r.text!.o!.map((o) => o.length))),
    most(live.filter((r) => guessValue(r.entry) !== null), (r) => r.text!.q.length),
  ];
  // The right answer last of the options: a fixed order, so every run shows the same screen.
  return [...new Set(ids)].map((id) => toQuestion(id, lang, () => 0));
}
