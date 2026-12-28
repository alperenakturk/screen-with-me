import type { Member } from '@swm/shared/protocol';
import { mentionMatches, mentionQuery } from '@swm/shared/mention';

/** Whom I can call with "@": everybody here with a phone or a browser of their own, once each. */
export const callable = (members: readonly Member[], me: string | null, blocked: readonly string[]): Member[] =>
  members.filter((m) => m.id !== me && !m.tv && !blocked.includes(m.id));

/** Whose name the letters after "@" before the caret can become. */
export function calling(text: string, caret: number, who: readonly Member[]): Member[] {
  const typed = mentionQuery(text.slice(0, caret));
  if (typed === null) return [];
  const names = mentionMatches(typed, who.map((m) => m.name), null);
  if (names.length === 1 && names[0] === typed) return [];
  return names.map((name) => who.find((m) => m.name === name)!);
}

/** The message with this name in place of those letters. */
export function withCall(text: string, caret: number, name: string): string {
  const from = text.slice(0, caret).lastIndexOf('@');
  return `${text.slice(0, from)}@${name} ${text.slice(caret).trimStart()}`;
}
