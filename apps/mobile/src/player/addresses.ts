/**
 * Where the player's web view may go. The whole view stays on our own page. Android does not ask about frames, and it asks
 * too late to rely on the answer (after 250 ms it goes on without one), so plugins/safe-webview.js builds the same rules
 * into the native part. Strict patterns instead of `URL`: what does not look exactly right is refused.
 */

/**
 * A frame inside the page. Our page lets only YouTube's player in (page.ts, `frame-src`). What that frame opens inside
 * itself, its adverts for example, is YouTube's own business and must not be blocked; other apps and files stay shut.
 */
export const frameMayLoad = (url: unknown): boolean => typeof url === 'string' && /^(?:https:\/\/|blob:https:\/\/|data:|about:)/i.test(url);

/** A tapped link of the player: the address if the phone's browser (or YouTube's app) may open it, else `null`. */
export function outsideAddress(url: unknown): string | null {
  // Long, because the addresses behind adverts are.
  if (typeof url !== 'string' || url.length > 8192) return null;
  return /^https:\/\/(?:[a-z0-9_-]+\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)(?::443)?(?:[/?#][\x21-\x5b\x5d-\x7e]*)?$/i.test(url) ? url : null;
}
