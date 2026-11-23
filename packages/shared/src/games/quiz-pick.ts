// Quiz question picking (QZ4: apart from `quiz.ts`, which the browser loads, so only the server and the tests load the
// whole bank; the browser gets a question's level as the state's `lv`).

import { QUIZ_BANK, QUIZ_CATEGORIES, guessValue, isRetired, questionShape, type QuizCategory, type QuizEntry } from './quiz-questions.ts';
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

/** `count` random ids of a kind, skipping `avoid` while enough are left; a level, then a topic short of questions tops
 * up from the topic's other levels, then from every topic. */
function drawIds(lang: QuizLang, count: number, random: () => number, topic: QuizTopic, avoided: ReadonlySet<number>, level: QuizLevel, kind: QuizPoolKind, only?: (entry: QuizEntry) => boolean): number[] {
  let all = quizPool(lang, topic, only, level, kind);
  const topUp = (more: number[]) => (all = [...all, ...more.filter((id) => !all.includes(id))]);
  if (level !== 'mix' && all.length < count) topUp(quizPool(lang, topic, only, 'mix', kind));
  if (topic !== 'mix' && all.length < count) topUp(quizPool(lang, 'mix', only, level, kind));
  const fresh = all.filter((id) => !avoided.has(id));
  const pool = fresh.length >= count ? fresh : all;
  // QZ6: no shape too often in one game (at most one in four of the same "year", "capital", "who" …; the plain
  // "what" and "which" questions are free), while the pool has others to give.
  const cap = Math.max(1, Math.ceil(count / 4));
  const used = new Map<string, number>();
  // In Mixed, also one topic at most this often (the order then never puts one topic twice in a row).
  const catCap = topic === 'mix' ? Math.ceil(count / QUIZ_CATEGORIES.length) : Infinity;
  const cats = new Map<string, number>();
  const skipped: number[] = [];
  const out: number[] = [];
  const draw = (from: number[], n: number) => {
    let got = 0;
    while (got < n && from.length) {
      const id = from.splice(Math.floor(random() * from.length), 1)[0]!;
      const shape = questionShape(QUIZ_BANK[id]!);
      const cat = QUIZ_BANK[id]!.c;
      if ((shape !== 'what' && shape !== 'which' && (used.get(shape) ?? 0) >= cap) || (cats.get(cat) ?? 0) >= catCap) skipped.push(id);
      else {
        out.push(id);
        used.set(shape, (used.get(shape) ?? 0) + 1);
        cats.set(cat, (cats.get(cat) ?? 0) + 1);
        got++;
      }
    }
  };
  // QZ6: Mixed draws about a third of each level, so the order can mix them (by chance a game could get eight easy).
  if (level === 'mix' && kind === 'choice') {
    const third = Math.round(count / 3);
    [third, count - 2 * third, third].forEach((n, i) => draw(pool.filter((id) => (QUIZ_BANK[id]!.d ?? 2) === i + 1), n));
    const taken = new Set([...out, ...skipped]);
    draw(pool.filter((id) => !taken.has(id)), count - out.length);
  } else draw(pool, count);
  while (out.length < count && skipped.length) out.push(skipped.shift()!);
  return out;
}

/**
 * QZ6 (owner, 22 Nov 2026): the order of a game's option questions. Each next question is the one that least repeats
 * the last: never the same shape as the one before (`questionShape`: no "what year" after "what year"), in Mixed never
 * the same topic twice, no three of one level in a row; and the game still warms up (easier first, harder towards the
 * end), without lining up all the easy ones at the start.
 */
function balance(questions: QuizQuestion[]): QuizQuestion[] {
  const n = questions.length;
  const shape = new Map(questions.map((q) => [q, questionShape(QUIZ_BANK[q.id]!)]));
  const free = (x: string | undefined) => x === 'what' || x === 'which';
  const topics = new Set(questions.map((q) => q.cat)).size > 1;
  const levels = new Set(questions.map((q) => q.level)).size > 1;
  const want = (at: number) => (n > 1 ? 1 + (2 * at) / (n - 1) : 2);
  // How much `q` at place `at` after `out` breaks the rules (0: not at all) and how far it is from the ramp.
  const clash = (out: QuizQuestion[], q: QuizQuestion): number => {
    const [prev, prev2] = [out[out.length - 1], out[out.length - 2]];
    if (!prev) return 0;
    return (shape.get(q) === shape.get(prev) && !free(shape.get(q)) ? 100 : 0) + (topics && q.cat === prev.cat ? 30 : 0) + (levels && prev2 && q.level === prev.level && q.level === prev2.level ? 60 : 0);
  };
  const byRamp = (left: QuizQuestion[], at: number) => [...left].sort((a, b) => Math.abs(a.level - want(at)) - Math.abs(b.level - want(at)));
  // A short search for an order that breaks no rule, closest to the ramp first (a few thousand steps at most).
  let steps = 0;
  const out: QuizQuestion[] = [];
  const search = (left: QuizQuestion[]): boolean => {
    if (!left.length) return true;
    // Questions alike in level, shape and topic are interchangeable here: trying one of them is enough.
    const tried = new Set<string>();
    for (const q of byRamp(left, out.length)) {
      const like = `${q.level}${shape.get(q)}${q.cat}`;
      if (tried.has(like)) continue;
      tried.add(like);
      if (++steps > 4000) return false;
      if (clash(out, q)) continue;
      out.push(q);
      if (search(left.filter((x) => x !== q))) return true;
      out.pop();
    }
    return false;
  };
  if (search(questions)) return out;
  // None found (a topic or level with too little variety): each place takes the question that clashes least.
  out.length = 0;
  let left = [...questions];
  while (left.length) {
    const ranked = byRamp(left, out.length);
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
 * skipping `avoid` (recently asked) while enough are left. Option questions go roughly from easy to hard, mixed by
 * shape, topic and level (`balance`, QZ6); the guesses come
 * spread out, the last one closing the game (5: …, guess; 10: 5th and 10th; 15: 5th, 10th and 15th).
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
): QuizQuestion[] {
  const avoided = new Set(avoid);
  const g = Math.max(0, Math.min(count, guesses));
  const choices = drawIds(lang, count - g, random, topic, avoided, level, 'choice', only).map((id) => toQuestion(id, lang, random));
  // In Mixed the guesses come from topics the option questions did not use (so no topic twice in a row, QZ6).
  const taken = new Set(choices.map((q) => q.cat));
  let guessIds = topic === 'mix' ? drawIds(lang, g, random, topic, avoided, level, 'guess', (e) => !taken.has(e.c) && (!only || only(e))) : [];
  if (guessIds.length < g) guessIds = drawIds(lang, g, random, topic, avoided, level, 'guess', only);
  const guessed = guessIds.map((id) => toQuestion(id, lang, random));
  // A game warms up (easier first, harder towards the end) without the same shape, topic or level piling up (QZ6).
  const out = balance(choices);
  const total = out.length + guessed.length;
  guessed.sort((a, b) => a.level - b.level).forEach((q, k) => out.splice(Math.round(((k + 1) * total) / guessed.length) - 1, 0, q));
  return out;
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
