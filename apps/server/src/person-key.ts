// SEC8-3 (review 8, R8-3): the key a game object files a person under (their browser id, or this connection's own key
// when they sent none). The parser already refuses an id named like a property of `Object.prototype`; this is the second
// lock, so a record such as `people[key]` can never reach the prototype even if a check upstream changes.

/** The browser id when it is safe as a plain object's key, else this connection's own key. */
export function personKey(cid: string | undefined, connId: string): string {
  return cid && !(cid in Object.prototype) ? cid : `conn:${connId}`;
}
