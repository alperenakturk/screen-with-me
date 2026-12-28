import { personOf } from '@swm/shared/protocol';
import type { ChatLine } from '../core/room-store.ts';

/** After so long the same person's next words begin anew, with face and name. */
const PAUSE_MS = 5 * 60_000;

/** Face and name stand with a line when somebody else spoke before it, it goes to other people, or a while has passed. */
export function begins(line: ChatLine, before: ChatLine | undefined): boolean {
  if (line.kind !== 'said' || before?.kind !== 'said') return true;
  return personOf(line.who) !== personOf(before.who) || line.to?.id !== before.to?.id || line.at - before.at > PAUSE_MS;
}

/** The upright room has only what people wrote; who came and what was opened stand in all messages. */
export const onlySaid = (lines: readonly ChatLine[]): ChatLine[] => lines.filter((line) => line.kind === 'said');

/** What others wrote after the line `seen` (`null`: the chat was empty when I last looked). */
export function unreadBy(me: string | null, lines: readonly ChatLine[], seen: string | null): Extract<ChatLine, { kind: 'said' }>[] {
  return lines.slice(lines.findIndex((line) => line.id === seen) + 1).filter((line) => line.kind === 'said' && !line.deleted && line.who.id !== me) as Extract<ChatLine, { kind: 'said' }>[];
}
export const newFor = (me: string | null, lines: readonly ChatLine[], seen: string | null): boolean => unreadBy(me, lines, seen).length > 0;

const ONE = /^(?:[\u203c\u2049\u231a-\u23ff\u2600-\u27bf\u2b05-\u2b55]|[\ud83c-\ud83e][\udc00-\udfff]|[\u200d\ufe0f\s])+$/;
/** One to three emoji and nothing else are shown big, as everywhere else people chat. */
export function onlyEmoji(text: string): boolean {
  if (text.length > 40 || !ONE.test(text)) return false;
  // Joined ones (a family, a flag, a skin tone) count as one.
  const count = [...text.replace(/\u200d[\ud83c-\ud83e]?[\udc00-\udfff\u2600-\u27bf]?/g, '').replace(/[\ufe0f\s]|\ud83c[\udffb-\udfff]/g, '').replace(/(?:\ud83c[\udde6-\uddff]){2}/g, '#')].length;
  return count >= 1 && count <= 3;
}
