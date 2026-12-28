import { FEED_WORDS_MAX } from './feed.ts';
import { parseMediaInput } from './media.ts';
import { channelParam, parseChannelInput } from './youtube-search.ts';

/** What somebody typed for a feed, on the site and in the app. `name`: how a channel is called there; `null` when only its id is known. */
export type OwnFeed = { kind: 'channel'; c: string; name: string | null } | { kind: 'like'; id: string } | { kind: 'topic'; q: string };

/** A channel (`@handle` or its address), a video (more like it) or words. */
export function readOwnFeed(text: string): OwnFeed | null {
  const raw = text.replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  const channel = parseChannelInput(raw);
  if (channel) return { kind: 'channel', c: channelParam(channel), name: 'id' in channel ? null : `@${channel.handle}` };
  const media = parseMediaInput(raw);
  if (media?.kind === 'youtube') return { kind: 'like', id: media.id };
  return { kind: 'topic', q: raw.slice(0, FEED_WORDS_MAX) };
}

/** A country as its flag, beside a feed's words; nothing for "my country", which is another one for everybody. */
export function landFlag(region: string): string {
  if (region === 'auto') return '';
  return region === 'world' ? '🌐' : String.fromCodePoint(...[...region].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
