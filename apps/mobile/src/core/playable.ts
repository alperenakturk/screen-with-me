import type { Media } from '@swm/shared/protocol';
import { isFileUrl, type Film } from '../player/film-page.ts';
import { VIDEO_ID } from '../player/page.ts';

/** `name` tells one video from another. `page`: which page plays it; all of YouTube's share one, every other film has its own. */
export interface Playable { name: string; page: string; film: Film | null }

/** What this phone can show by itself. `null`: nothing, or something only the website or a computer can (cards-app.md, APP44, says why). */
export function playableOf(media: Media | null | undefined): Playable | null {
  if (media?.kind === 'youtube') return { name: media.id, page: 'youtube', film: null };
  const name = media?.kind === 'vimeo' ? `vimeo:${media.id}${media.hash ? `:${media.hash}` : ''}`
    : (media?.kind === 'html5' || media?.kind === 'radio') && isFileUrl(media.url) ? `${media.kind === 'radio' ? 'radio:' : ''}${media.url}` : null;
  return name === null ? null : { name, page: name, film: media as Film };
}

/** The page of a video that is known by its name only. */
export const pageName = (name: string): string => (VIDEO_ID.test(name) ? 'youtube' : name);

/** A file's own address says whose it is, with everything before the first slash. */
const hostOf = (url: string): string => /^https?:\/\/(?:[^/?#@]*@)?([^/?#]+)/i.exec(url)?.[1]?.toLowerCase() ?? '';

/** It comes from whoever owns the address, through no service we name. */
export const direct = (media: Media): media is Extract<Media, { kind: 'html5' | 'radio' }> => media.kind === 'html5' || media.kind === 'radio';

/** In one word, for whoever is asked. */
export function whereFrom(media: Media): string {
  if (media.kind === 'youtube') return 'YouTube';
  return media.kind === 'vimeo' ? 'Vimeo' : 'url' in media ? hostOf(media.url) : '';
}

/** Its own page at the service, for "Open on …". A file and a radio station have none. */
export function watchPage(media: Media): string | null {
  if (media.kind === 'youtube') return `https://www.youtube.com/watch?v=${media.id}`;
  return media.kind === 'vimeo' ? `https://vimeo.com/${media.id}${media.hash ? `/${media.hash}` : ''}` : null;
}

/**
 * A file or a radio station plays straight from the address somebody in the room picked, and whoever owns that place sees this phone's
 * internet address. So it waits for a yes, once for each place, as long as the app is open. YouTube and Vimeo are named in
 * the privacy page and are not asked about.
 */
export function filmPlace() {
  const known = new Set<string>();
  const told = new Set<() => void>();
  return {
    /** The place it waits for, or `null`. */
    waits(media: Media | null | undefined): string | null {
      const host = media && direct(media) ? hostOf(media.url) : null;
      return host === null || known.has(host) ? null : host;
    },
    yes(media: Media) {
      if (!direct(media) || known.has(hostOf(media.url))) return;
      known.add(hostOf(media.url));
      for (const tell of [...told]) tell();
    },
    subscribe(tell: () => void) { told.add(tell); return () => { told.delete(tell); }; },
  };
}
export const films = filmPlace();
