/**
 * Where the player's web view may go. Android asks these questions too late to rely on them alone (after 250 ms it goes on
 * without an answer), so plugins/with-safe-webview.js builds the same walls into the native part.
 * Strict patterns instead of `URL`: what does not look exactly right is refused.
 */

/** `topFrame`: the whole view would move. `undefined` = the phone does not say (Android): treated as the whole view. */
export function mayLoad(url: string, topFrame: boolean | undefined, appId: string): boolean {
  if (url === 'about:blank') return true;
  if (topFrame !== false) return url === `https://${appId}` || url === `https://${appId}/`;
  // Our page lets only YouTube's player in (page.ts, `frame-src`). What that frame opens inside itself, its adverts for
  // example, is YouTube's own business and must not be blocked; other apps and files stay shut.
  return url === 'about:srcdoc' || /^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#]|$)/i.test(url);
}

/** A tapped link of the player: the address if the phone's browser (or YouTube's app) may open it, else `null`. */
export function outsideAddress(url: unknown): string | null {
  if (typeof url !== 'string' || url.length > 2048) return null;
  return /^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}(?::443)?(?:[/?#][\x21-\x5b\x5d-\x7e]*)?$/i.test(url) ? url : null;
}
