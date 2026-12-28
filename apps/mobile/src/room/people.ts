import { personOf, type Member } from '@swm/shared/protocol';
import { TINTS } from '@swm/shared/tint';
import type { RoomState } from '../core/room-store.ts';

/** Everybody once: a second tab and a paired TV of the same person are not another person. Somebody present counts before their away twin. */
export function everyone(members: readonly Member[], me: string | null): Member[] {
  const found = new Map<string, Member>();
  const weight = (m: Member) => (m.id === me ? 4 : 0) + (m.tv ? 0 : 2) + (m.away ? 0 : 1);
  for (const m of members) {
    const key = personOf(m);
    const before = found.get(key);
    if (!before || weight(m) > weight(before)) found.set(key, m);
  }
  return [...found.values()].filter((m) => !m.tv);
}

/** What I wrote before I left and came back has an older id of mine. */
export function isMine(who: Member, members: readonly Member[], me: string | null): boolean {
  const self = members.find((m) => m.id === me);
  return who.id === me || (self?.pk !== undefined && personOf(who) === personOf(self));
}

/** The colour of a name (`names` in `theme.ts`): what the room gave them; on an older line what they have now. `null`: none is known. */
export function tintOf(who: Member, members: readonly Member[]): number | null {
  const tint = who.tint ?? members.find((m) => personOf(m) === personOf(who))?.tint;
  return tint === undefined ? null : tint % TINTS;
}

/** How many others are in voice. */
export const inVoice = (people: readonly Member[], me: string | null): number => people.filter((m) => m.id !== me && m.voice).length;

export interface Row { shown: Member[]; more: number }

/** Who stands beside the video: the one in the light first, me last, and how many do not fit. */
export function rowOf(people: readonly Member[], me: string | null, lit: string | null, places: number): Row {
  const order = (m: Member) => (m.id === lit ? 0 : m.id === me ? 3 : m.away ? 2 : 1);
  const sorted = [...people].sort((a, b) => order(a) - order(b));
  const shown = sorted.slice(0, Math.max(1, sorted.length > places ? places - 1 : places));
  return { shown, more: sorted.length - shown.length };
}

/** A row of `count` faces without seats: friends, whoever is away, me last. The light goes to a face, no face goes to the light; only whoever would not be seen takes the last place. */
export function lineUp(people: readonly Member[], me: string | null, lit: string | null, count: number): Row {
  const order = (m: Member) => (m.id === me ? 2 : m.away ? 1 : 0);
  const sorted = [...people].sort((a, b) => order(a) - order(b));
  const shown = sorted.slice(0, Math.max(1, count));
  const hidden = sorted.slice(shown.length).find((m) => m.id === lit);
  if (hidden) shown[shown.length - 1] = hidden;
  return { shown, more: sorted.length - shown.length };
}

/**
 * Who sits in which seat, from the left; `null` = a free seat, and there are never fewer than `least`. Mine is the second
 * and stays mine. Everybody keeps the seat they had (`before`), whoever is new takes the first free one: the light goes from
 * seat to seat, never a person. People are told apart by `personOf`, so who comes back after a short break sits down again.
 */
export function seatsOf(before: readonly (string | null)[], people: readonly string[], me: string | null, least: number): (string | null)[] {
  const seats: (string | null)[] = Array.from({ length: Math.max(least, people.length) }, () => null);
  if (me !== null && people.includes(me)) seats[Math.min(1, seats.length - 1)] = me;
  const standing: string[] = [];
  for (const who of people) {
    if (who === me) continue;
    const seat = before.indexOf(who);
    if (seat >= 0 && seats[seat] === null) seats[seat] = who;
    else standing.push(who);
  }
  for (const who of standing) seats[seats.indexOf(null)] = who;
  return seats;
}

/** Where somebody is in the room now, whatever place or tab they were met in; `null` = they have left. */
export function presentOf(members: readonly Member[], who: Member): Member | null {
  const people = members.filter((m) => !m.tv);
  return people.find((m) => m.id === who.id) ?? people.find((m) => personOf(m) === personOf(who)) ?? null;
}

/** The person in the list behind an id: the light and a reaction may come from their second tab. */
export function inList(people: readonly Member[], members: readonly Member[], id: string | null): string | null {
  if (id === null || people.some((m) => m.id === id)) return id;
  const member = members.find((m) => m.id === id);
  return (member && people.find((m) => personOf(m) === personOf(member))?.id) ?? null;
}

/** Who did something new between two states; `null` = nobody. */
export function whoActed(before: RoomState, after: RoomState): string | null {
  if (before.place !== 'in' || after.place !== 'in') return null;
  // Blocking somebody, or taking it back, changes what is there, but nobody did anything.
  if (after.blocked !== before.blocked) return null;
  const reaction = after.reactions.at(-1);
  if (reaction && reaction.key > (before.reactions.at(-1)?.key ?? 0)) return reaction.by;
  const line = after.lines.at(-1);
  if (line?.kind === 'said' && line !== before.lines.at(-1) && !before.lines.some((l) => l.id === line.id)) return line.who.id;
  if (after.last !== before.last && after.last?.by) return after.last.by.id;
  return null;
}
