// Card WD2: the "answer gives itself away" check for generated multiple-choice questions. A question gives its answer
// away when the right option shares a word (or a word's stem: Rwanda / Rwandan, Türkiye / Türk, the symbol Ca /
// Calcium) with the question and none of the wrong options does, so a player can pick it without knowing anything.
// Used by scripts/quiz-import/build.mjs (to build options of one shape) and by quiz-giveaway.test.ts (over the bank).
import type { QuizText } from './quiz-questions.ts';

/** Lower case, accents off, split into words (keeps Turkish letters; drops apostrophe suffixes such as "'nın"). */
export function words(s: string): string[] {
  return s
    .replace(/['’][\p{L}]+/gu, ' ')
    .toLocaleLowerCase('en')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9ıöüçğş]+/)
    .filter(Boolean);
}

/** Do two words read as the same name? The same word, a long shared start (Rwanda / Rwandan, Norway / Norwegian,
 * Türkiye / Türk), or a short code that starts the other word (the symbol "ca" / "calcium"). */
export function sameStem(a: string, b: string): boolean {
  if (a === b) return true;
  const short = a.length <= b.length ? a : b;
  const long = a.length <= b.length ? b : a;
  if (short.length <= 2) return /^[a-z]+$/.test(short) && long.length > short.length && long.startsWith(short);
  let n = 0;
  while (n < short.length && short[n] === long[n]) n++;
  return n >= 4 && n >= short.length - 2;
}

/** Does an option name something the question names? (`question`: the question's words without its template.) */
export const hits = (option: string, question: readonly string[]): boolean => words(option).some((w) => question.some((q) => sameStem(q, w)));

/** The template's own words in one language: words in more than a quarter of a family's questions ("what", "currency",
 * "başkenti"), which never count as naming the subject. */
export function templateWords(questions: readonly string[]): Set<string> {
  const count = new Map<string, number>();
  for (const q of questions) for (const w of new Set(words(q))) count.set(w, (count.get(w) ?? 0) + 1);
  return new Set([...count].filter(([, n]) => n > questions.length / 4).map(([w]) => w));
}

/** Does this question's text give its answer away (the first option shares a name with the question, no wrong one
 * does)? `template` holds words to ignore. */
export function givesAway(text: QuizText, template: ReadonlySet<string> = new Set()): boolean {
  if (!text.o || text.o.length < 3) return false;
  const q = words(text.q).filter((w) => !template.has(w));
  const [answer, ...wrong] = text.o;
  return hits(answer, q) && !wrong.some((o) => hits(o, q));
}
