import { cleanText } from './protocol.ts';

/**
 * Card FR1 (owner, 21 Nov 2026): "Rate the film together". The host starts a short poll from the film page (the
 * extension's rail); everyone answers the same questions one after another; then a results card for all.
 * The server keeps who answered what (by the browser's key, never sent); clients get counts, the names of the people
 * picked and, since card FR2 (30 Nov 2026), each person's own score (the questions say so) and the words typed
 * (without names). No film title is part of it.
 */

/** FR2: "Describe the film in one word" is typed; at most this many characters (after `cleanText`). */
export const RATE_WORD_MAX = 24;
/** At most this many different words come back in the results' word cloud. */
export const RATE_CLOUD_MAX = 20;
/** "Would you watch it again?" */
export const RATE_AGAIN = ['yes', 'maybe', 'no'] as const;
export type RateAgain = (typeof RATE_AGAIN)[number];
/** At most this many people can be picked from (the people in the room when the poll started). */
export const RATE_PEOPLE_MAX = 16;
/** A poll older than this is dropped (a late joiner never gets an hours-old poll). */
export const RATE_MAX_AGE_MS = 60 * 60 * 1000;

export interface RatePerson {
  id: string;
  name: string;
  avatar?: string;
}

/** One person's answers (sent once, at the end of the questions). */
export interface RateAnswer {
  /** 0.5–5 in half steps. */
  stars: number;
  /** A person id from the poll's `people` (absent: skipped). */
  most?: string;
  least?: string;
  again?: RateAgain;
  /** FR2: free text, through `cleanText`, at most `RATE_WORD_MAX` characters. */
  word?: string;
  /** FR2: "Who should pick the next film?" (a person id from `people`). */
  next?: string;
}

/** The server's copy of one answer: plus who gave it (for "everyone's score"; absent in polls from before FR2). */
export type RateEntry = RateAnswer & { by?: RatePerson };

/** FR2: one person's own score on the results card. */
export interface RateScore {
  id: string;
  name: string;
  avatar?: string;
  stars: number;
}

/** FR2: one word of the cloud and how many typed it (case does not matter; the first spelling shows). */
export interface RateCloudWord {
  w: string;
  n: number;
}

export interface RatePick {
  id: string;
  name: string;
  avatar?: string;
  n: number;
}

export interface RateResults {
  votes: number;
  /** The average, rounded to one decimal. */
  stars: number;
  /** How many gave each half star: index 0 = 0.5 … index 9 = 5. */
  hist: number[];
  /** The people picked, most votes first (ties by name). */
  most: RatePick[];
  least: RatePick[];
  /** FR2: who should pick the next film (absent in results from before FR2). */
  next?: RatePick[];
  again: Record<RateAgain, number>;
  /** FR2: the typed words, most typed first (until FR2 a record of fixed words). */
  words: RateCloudWord[];
  /** FR2: each answerer's own score, highest first (absent in results from before FR2). */
  scores?: RateScore[];
}

/** What every client sees. */
export interface FilmRate {
  id: string;
  /** The host who started it (display name). */
  by: string;
  at: number;
  people: RatePerson[];
  /** How many answered so far / how many the poll waits for. */
  answered: number;
  waiting: number;
  /** Present once the results are out. */
  results?: RateResults;
}

export function isStars(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0.5 && x <= 5 && Number.isInteger(x * 2);
}

/** Validates a client's answer and copies it into a new object (null: bad). */
export function cleanRateAnswer(m: Record<string, unknown>): RateAnswer | null {
  if (!isStars(m.stars)) return null;
  const out: RateAnswer = { stars: m.stars };
  const id = (x: unknown) => typeof x === 'string' && x.length > 0 && x.length <= 40;
  if (m.most !== undefined) {
    if (!id(m.most)) return null;
    out.most = m.most as string;
  }
  if (m.least !== undefined) {
    if (!id(m.least)) return null;
    out.least = m.least as string;
  }
  if (m.next !== undefined) {
    if (!id(m.next)) return null;
    out.next = m.next as string;
  }
  if (m.again !== undefined) {
    if (!(RATE_AGAIN as readonly unknown[]).includes(m.again)) return null;
    out.again = m.again as RateAgain;
  }
  if (m.word !== undefined) {
    if (typeof m.word !== 'string' || m.word.length > 200) return null;
    const word = cleanRateWord(m.word);
    if (word) out.word = word;
  }
  return out;
}

/** FR2: a typed word as everyone will see it (`cleanText`, at most `RATE_WORD_MAX` characters; '' = nothing). */
export function cleanRateWord(x: string): string {
  return cleanText(x, RATE_WORD_MAX);
}

/** Counts the answers; picks that name nobody in `people` are ignored. */
export function tallyRate(answers: RateEntry[], people: RatePerson[]): RateResults {
  const hist = Array.from({ length: 10 }, () => 0);
  const again = { yes: 0, maybe: 0, no: 0 } as Record<RateAgain, number>;
  const words = new Map<string, RateCloudWord>();
  const most = new Map<string, number>();
  const least = new Map<string, number>();
  const next = new Map<string, number>();
  const known = new Map(people.map((p) => [p.id, p]));
  const scores: RateScore[] = [];
  let sum = 0;
  for (const a of answers) {
    sum += a.stars;
    hist[Math.round(a.stars * 2) - 1]!++;
    if (a.again) again[a.again]++;
    if (a.word) {
      const key = a.word.toLocaleLowerCase();
      const w = words.get(key);
      if (w) w.n++;
      else words.set(key, { w: a.word, n: 1 });
    }
    if (a.most && known.has(a.most)) most.set(a.most, (most.get(a.most) ?? 0) + 1);
    if (a.least && known.has(a.least)) least.set(a.least, (least.get(a.least) ?? 0) + 1);
    if (a.next && known.has(a.next)) next.set(a.next, (next.get(a.next) ?? 0) + 1);
    if (a.by) scores.push(a.by.avatar ? { id: a.by.id, name: a.by.name, avatar: a.by.avatar, stars: a.stars } : { id: a.by.id, name: a.by.name, stars: a.stars });
  }
  const picks = (m: Map<string, number>): RatePick[] =>
    [...m]
      .map(([id, n]) => {
        const p = known.get(id)!;
        return p.avatar ? { id, name: p.name, avatar: p.avatar, n } : { id, name: p.name, n };
      })
      .sort((x, y) => y.n - x.n || x.name.localeCompare(y.name));
  return {
    votes: answers.length,
    stars: answers.length ? Math.round((sum / answers.length) * 10) / 10 : 0,
    hist,
    most: picks(most),
    least: picks(least),
    next: picks(next),
    again,
    words: [...words.values()].sort((x, y) => y.n - x.n || x.w.localeCompare(y.w)).slice(0, RATE_CLOUD_MAX),
    scores: scores.sort((x, y) => y.stars - x.stars || x.name.localeCompare(y.name)),
  };
}

/** FR2: the people who really gave the highest (`'most'`) or lowest score (none when fewer than two scores). */
export function actualPicks(r: RateResults, which: 'most' | 'least'): RateScore[] {
  const scores = r.scores ?? [];
  if (scores.length < 2) return [];
  const edge = which === 'most' ? Math.max(...scores.map((s) => s.stars)) : Math.min(...scores.map((s) => s.stars));
  return scores.filter((s) => s.stars === edge);
}

/**
 * QA4: the room's guess against who really gave that score. `split`: the most votes are shared (a 1–1 tie), so the
 * room had no single guess and is neither right nor wrong; null when there is nothing to compare.
 * FR3: `same`: everyone gave the same score (`scores`, two or more), so nobody liked it most or least (FR2 listed
 * everyone as both); it comes before `split`.
 */
export function guessVerdict(guessed: RatePick[], real: RateScore[], scores: RateScore[] = []): 'right' | 'wrong' | 'split' | 'same' | null {
  if (allSameScore(scores)) return 'same';
  if (!guessed.length || !real.length) return null;
  const top = guessed.filter((g) => g.n === guessed[0]!.n);
  if (top.length > 1) return 'split';
  return real.some((s) => s.id === top[0]!.id) ? 'right' : 'wrong';
}

/** FR3: two or more scores, all the same (the results card shows one "🟰 Same score for everyone" tile). */
export function allSameScore(scores: RateScore[]): boolean {
  return scores.length >= 2 && scores.every((x) => x.stars === scores[0]!.stars);
}
