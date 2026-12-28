import { cleanName, isAvatar, type Avatar } from '@swm/shared/protocol';
import type { Fact, RecapPerson } from '@swm/shared/recap';

/** One loud moment of an evening: who did something most, how often. The show tells it, and the ticket keeps it. */
export interface Moment { kind: 'talker' | 'reactor' | 'sad' | 'laugh' | 'pauser' | 'seeker' | 'emoji'; name?: string; avatar?: Avatar; n: number; emoji?: string }

const COUNTS = { talker: 'chat', reactor: 'reactions', sad: 'sad', laugh: 'laugh', pauser: 'pauses', seeker: 'seeks' } as const satisfies Record<string, keyof RecapPerson>;
/** So many stand on the back of a ticket. */
const MOST = 4;
/** An emoji can be several signs long, but has no letters. */
const EMOJI_MAX = 16;
const isEmoji = (x: unknown): x is string => typeof x === 'string' && x !== '' && x.length <= EMOJI_MAX && !/[\p{L}<>]/u.test(x);

export function momentOf(fact: Fact): Moment | null {
  if (fact.kind === 'emoji') return { kind: 'emoji', n: fact.count, emoji: fact.emoji };
  if (!('person' in fact) || fact.kind === 'pins') return null;
  const { kind, person } = fact;
  return { kind, name: person.name, ...(person.avatar ? { avatar: person.avatar } : {}), n: person[COUNTS[kind]], ...(kind === 'reactor' && person.top ? { emoji: person.top } : {}) };
}

/** The first ones of a show. `hidden`: the names of whom I blocked. */
export const momentsOf = (facts: readonly Fact[], hidden: readonly string[]): Moment[] =>
  facts.flatMap((fact) => momentOf(fact) ?? []).filter((m) => m.name === undefined || !hidden.includes(m.name)).slice(0, MOST);

/** What this phone wrote down earlier. */
export function readMoments(data: unknown): Moment[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((raw: unknown): Moment[] => {
    if (typeof raw !== 'object' || raw === null) return [];
    const { kind, name, avatar, n, emoji } = raw as Record<string, unknown>;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) return [];
    const sign = isEmoji(emoji) ? { emoji } : {};
    if (kind === 'emoji') return 'emoji' in sign ? [{ kind, n, ...sign }] : [];
    const clean = cleanName(name);
    if (typeof kind !== 'string' || !Object.hasOwn(COUNTS, kind) || !clean) return [];
    return [{ kind: kind as keyof typeof COUNTS, name: clean, ...(isAvatar(avatar) ? { avatar } : {}), n, ...sign }];
  }).slice(0, MOST);
}
