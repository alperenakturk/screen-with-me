// Card CHAT1: @mentions in chat. Pure (unit tested in mention.test.ts). A mention is the text "@" + someone's room
// name, as the box's suggestions write it ("@Alex Smith "). Nothing is sent besides the text: each client checks its
// own name, so a mention works in the history, after a reload and in private messages alike.

const WORD = /[\p{L}\p{N}_]/u;

/** Where `@name` stands in `text` (case-insensitive), with a non-word character (or the edge) on both sides. */
function find(text: string, name: string, from = 0): number {
  const n = name.trim();
  if (!n) return -1;
  const hay = text.toLocaleLowerCase();
  const needle = `@${n.toLocaleLowerCase()}`;
  for (let at = hay.indexOf(needle, from); at >= 0; at = hay.indexOf(needle, at + 1)) {
    const before = at > 0 ? text[at - 1]! : '';
    const after = text[at + needle.length] ?? '';
    if ((!before || !WORD.test(before)) && (!after || !WORD.test(after))) return at;
  }
  return -1;
}

/** Whether this message's text mentions this name. */
export function mentions(text: string, name: string | null | undefined): boolean {
  return !!name && find(text, name) >= 0;
}

/**
 * The text split into plain parts and mentions of the given names (the longest name wins where two start alike,
 * "@Alex Smith" before "@Alex"). Drawn as text nodes, never HTML.
 */
export function mentionParts(text: string, names: readonly string[]): Array<{ text: string; name?: string }> {
  const sorted = [...new Set(names.map((n) => n.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  const parts: Array<{ text: string; name?: string }> = [];
  let pos = 0;
  while (pos < text.length) {
    let best: { at: number; name: string } | null = null;
    for (const name of sorted) {
      const at = find(text, name, pos);
      if (at >= 0 && (!best || at < best.at)) best = { at, name };
    }
    if (!best) break;
    if (best.at > pos) parts.push({ text: text.slice(pos, best.at) });
    const end = best.at + best.name.length + 1;
    parts.push({ text: text.slice(best.at, end), name: best.name });
    pos = end;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos) });
  return parts;
}

/** The name being typed after "@" just before the caret ("hi @al" → "al"), or null when the caret is not in one. */
export function mentionQuery(before: string): string | null {
  const at = before.lastIndexOf('@');
  if (at < 0 || (at > 0 && WORD.test(before[at - 1]!))) return null;
  const typed = before.slice(at + 1);
  // A name has at most a few words; a long tail after "@" is ordinary text.
  if (typed.length > 32 || /\s\s|[\n@]/.test(typed) || typed.split(' ').length > 4) return null;
  return typed;
}

/** The room's names that start with what was typed (case-insensitive), mine left out, at most `max`. */
export function mentionMatches(typed: string, names: readonly string[], mine: string | null, max = 6): string[] {
  const q = typed.toLocaleLowerCase();
  const out: string[] = [];
  for (const name of names) {
    if (name === mine || out.includes(name)) continue;
    if (name.toLocaleLowerCase().startsWith(q)) out.push(name);
    if (out.length >= max) break;
  }
  return out;
}
