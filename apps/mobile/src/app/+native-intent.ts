/**
 * Every address that opens the app from outside lands on the first screen. Any app may claim our scheme, so it must never
 * open a room or a page of the app by itself (security.md §4); rooms open only after a tap on their ticket.
 */
export function redirectSystemPath(_event: { path: string; initial: boolean }): string {
  return '/';
}
