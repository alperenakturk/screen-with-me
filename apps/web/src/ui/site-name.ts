import type { Media } from '@swm/shared/protocol';

const SITES: Partial<Record<Media['kind'], string>> = { youtube: 'YouTube', vimeo: 'Vimeo', tiktok: 'TikTok', soundcloud: 'SoundCloud', twitch: 'Twitch' };

/** The service a video comes from, as it writes itself; null for a file, a station or a page. */
export const siteOf = (media: Media): string | null => (media.kind === 'live' ? (media.site === 'twitch' ? 'Twitch' : 'Kick') : (SITES[media.kind] ?? null));
