// Card SEC8-7 (review 8 R8-9): keys only this browser session's Moviemigo knows, for the marks that make the content
// script cover a film page before its first paint. A page can't forge them, so a site outside a room can't make us
// react (and so learn the extension is installed).
//
// The secret is the host of this session's dynamic shell address (`use_dynamic_url`): every content script reads it
// at once, it changes on every browser start, and the overlay no longer shows it to any page (SEC8-4). Only content
// scripts use these (the site bridge when it asks for a film tab, content.ts on the film page); the background's
// `getURL` names the extension id instead.
import { base64url, sha256 } from '@swm/shared/sha256';

let secret = '';

/** The cover mark for one origin: 22 URL-safe characters, `#swm-cover=<mark>` and the tab's `swm-cover` flag. */
export function coverMark(origin: string): string {
  secret ||= new URL(chrome.runtime.getURL('shell.html')).host;
  return base64url(sha256(new TextEncoder().encode(`swm-cover|${secret}|${origin}`)).subarray(0, 16));
}

/** A well-formed mark (what the background accepts from the site bridge). */
export const COVER_MARK_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** SEC8-11: what the background tells every frame in `chrome.storage.local` (no room ids, targets or tabs). */
export const LIVE_KEY = 'swm-live';
export interface Live {
  /** Some tab has a room's layer. */
  on: boolean;
  /** The film sites with a layer, as `siteKey`s. */
  sites: string[];
}

/** A film site ("example.com") as stored in `LIVE_KEY`: hashed, so the disk never holds the sites a person watched. */
export function siteKey(site: string): string {
  return base64url(sha256(new TextEncoder().encode(`swm-site|${site}`)).subarray(0, 12));
}
