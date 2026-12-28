import { linkParts } from '@swm/shared/links';
import { mentionParts } from '@swm/shared/mention';

/** A piece of a message. `me`: my own name was called. */
export type ChatPart = { kind: 'plain' | 'name' | 'me'; text: string } | { kind: 'link'; text: string; href: string };

/** The first address in a message, for whoever cannot tap it. */
export const addressIn = (text: string): string | null => linkParts(text).find((part) => part.href !== undefined)?.href ?? null;

/** Which site an address really opens, whatever is written before an "@" in it. */
export function siteOf(address: string): string {
  try { return new URL(address).host.replace(/^www\./, ''); } catch { return address; }
}

/** A message in the pieces that look different: addresses first, so a name inside one stays a part of it. */
export function chatParts(text: string, { names, me }: { names: readonly string[]; me: string | null }): ChatPart[] {
  return linkParts(text).flatMap((part): ChatPart[] => {
    if (part.href !== undefined) return [{ kind: 'link', text: part.text, href: part.href }];
    return mentionParts(part.text, names).map(({ text: piece, name }) => ({ kind: name === undefined ? 'plain' : name === me ? 'me' : 'name', text: piece }));
  });
}
