/**
 * Every address that opens the app from outside lands on the first screen. Any app may claim our scheme, so it must never
 * open a room or a page of the app by itself (security.md §4); rooms open only after a tap on their ticket. An app that is
 * open already just comes forward as it is: a second first screen over a room would make a second player under it.
 */
export function redirectSystemPath({ initial }: { path: string; initial: boolean }): string | null {
  return initial ? '/' : null;
}
