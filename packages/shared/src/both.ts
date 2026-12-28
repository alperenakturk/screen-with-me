import { cleanText } from './protocol.ts';

/**
 * Card APP17, "Both say yes": the same cards on everybody's phone, each says yes or no in secret; the first card that all
 * of them want starts for the room. The server keeps the answers (by person, never sent to anybody else) until something is
 * found, the round is closed or an hour has passed.
 */
export const BOTH_MIN = 2;
export const BOTH_MAX = 20;
export const BOTH_MAX_AGE_MS = 60 * 60 * 1000;
const TITLE_MAX = 120;

/** A YouTube video to say yes or no to, and how many seconds it lasts, if that is known. */
export interface BothCard { id: string; title: string; seconds?: number }
const DAY = 86_400;

/** What everybody may see. `in`: who takes part right now; never how far anybody is, or what they said. */
export interface Both {
  id: string;
  /** Who chose the cards. */
  by: string;
  cards: BothCard[];
  in: string[];
  /** Everybody has answered everything and no card was wanted by all. */
  over?: true;
}

/** `said`: a letter for every card, "y", "n" or "-" (not yet). `out`: not taking part now, but what they said stays. */
interface Person { said: string; out?: true }
/** The server's own record. */
export interface BothRound {
  id: string;
  by: string;
  opener: string;
  at: number;
  cards: BothCard[];
  people: Record<string, Person>;
  /** It was over once: whoever leaves it then, to lay out new cards, does not set it going again. */
  over?: true;
}

/** The cards somebody sent: only YouTube videos with a title, each once. `null`: too few to choose from. */
export function cleanBothCards(list: unknown): BothCard[] | null {
  if (!Array.isArray(list)) return null;
  const cards = new Map<string, BothCard>();
  for (const one of list.slice(0, 100) as unknown[]) {
    if (typeof one !== 'object' || one === null) continue;
    const { id, title, seconds } = one as Record<string, unknown>;
    const clean = typeof title === 'string' ? cleanText(title, TITLE_MAX) : '';
    if (typeof id === 'string' && /^[\w-]{11}$/.test(id) && clean && !cards.has(id) && cards.size < BOTH_MAX) cards.set(id, { id, title: clean, ...(Number.isInteger(seconds) && (seconds as number) > 0 && (seconds as number) <= DAY ? { seconds: seconds as number } : {}) });
  }
  return cards.size < BOTH_MIN ? null : [...cards.values()];
}

const nothing = (cards: readonly BothCard[]): Person => ({ said: '-'.repeat(cards.length) });

export function openBoth(id: string, by: string, at: number, cards: BothCard[], who: string): BothRound {
  return { id, by, opener: who, at, cards, people: { [who]: nothing(cards) } };
}

/** These three give the round as it is then; `null`: nothing changed. */
export function joinBoth(round: BothRound, who: string): BothRound | null {
  const mine = round.people[who];
  if (mine && !mine.out) return null;
  return { ...round, people: { ...round.people, [who]: mine ? { said: mine.said } : nothing(round.cards) } };
}
export function leaveBoth(round: BothRound, who: string): BothRound | null {
  const mine = round.people[who];
  return !mine || mine.out ? null : { ...round, people: { ...round.people, [who]: { said: mine.said, out: true } } };
}
export function answerBoth(round: BothRound, who: string, card: number, yes: boolean): BothRound | null {
  const mine = round.people[who];
  const letter = yes ? 'y' : 'n';
  if (!mine || mine.out || !Number.isInteger(card) || card < 0 || card >= round.cards.length || mine.said[card] === letter) return null;
  return { ...round, people: { ...round.people, [who]: { said: mine.said.slice(0, card) + letter + mine.said.slice(card + 1) } } };
}

/** Who takes part and is here (`here`: the people with their eyes on the room). */
export const inBoth = (round: BothRound, here: ReadonlySet<string>): string[] => Object.keys(round.people).filter((who) => !round.people[who]!.out && here.has(who));

const NOBODY: ReadonlySet<string> = new Set();
/**
 * `found`: the first card all of them want. One alone finds nothing: then nobody has agreed on anything. `away`: in the
 * room with the phone put away: nobody waits for their answer, but a no they gave still counts.
 */
export function bothState(round: BothRound, here: ReadonlySet<string>, away = NOBODY): { found: number | null; over: boolean } {
  const saidBy = (some: ReadonlySet<string>) => inBoth(round, some).map((who) => round.people[who]!.said);
  const [said, before] = [saidBy(here), saidBy(away)];
  if (said.length < 2) return { found: null, over: round.over === true };
  const found = round.cards.findIndex((_, i) => said.every((one) => one[i] === 'y') && before.every((one) => one[i] !== 'n'));
  return { found: found < 0 ? null : found, over: found < 0 && (round.over === true || said.every((one) => !one.includes('-'))) };
}
