// SEC8-6 (security review 8, R8-6): where a visit to an old address of the site goes on the main address. The page's
// own path is kept, but it can never name another host: `https://<alias>//evil.example/x` has the pathname
// `//evil.example/x`, which `new URL(pathname, origin)` reads as protocol-relative (another site), and the handoff that
// follows carries this browser's saves. No imports: unit-tested from packages/shared (alias-target.test.ts).

/** The same page on `origin` (leading slashes and backslashes collapsed); always on `origin` itself. */
export function aliasTarget(pathname: string, search: string, origin: string): string {
  const home = new URL(origin);
  const target = new URL(home.origin);
  target.pathname = '/' + pathname.replace(/^[/\\]+/, '');
  target.search = search;
  return target.origin === home.origin ? target.href : `${home.origin}/`;
}
