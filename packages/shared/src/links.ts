/**
 * Web addresses inside a chat message (owner's feedback, 0.9.88), for the site and the app: only http(s) addresses (and
 * `www.…`, read as https) count; anything else stays plain text.
 */
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;
/** Punctuation that usually ends a sentence rather than an address. */
const TRAILING = '.,!?;:)]}\'"…';
/** From the end, one by one: a pattern for this takes far too long over a long row of marks. */
function trimmed(address: string): string {
  let end = address.length;
  while (end > 0 && TRAILING.includes(address[end - 1]!)) end--;
  return address.slice(0, end);
}

/** A safe absolute address for a match, or null. */
export function linkTarget(match: string): string | null {
  try {
    const url = new URL(/^www\./i.test(match) ? `https://${match}` : match);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/** The text in pieces, none of it lost; one that is an address has its `href`. */
export function linkParts(text: string): Array<{ text: string; href?: string }> {
  const parts: Array<{ text: string; href?: string }> = [];
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const raw = trimmed(match[0]);
    const href = raw ? linkTarget(raw) : null;
    if (!href) continue;
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: raw, href });
    last = start + raw.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
