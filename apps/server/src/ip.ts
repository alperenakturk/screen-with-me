/** Header the Worker sets for the room object: a short hash of the visitor's IP (never stored, never sent on). */
export const IP_HEADER = 'X-SWM-Ip';
/** Header the Worker sets for the room object: the room's own id (set by the Worker only). */
export const ROOM_HEADER = 'X-SWM-Room';

/**
 * CF-12, S9-6: the `X-SWM-*` headers are the Worker's own words to its objects; a client's copies are dropped once, before
 * any route sees the request. Nearly every request has none and is passed on as it is.
 */
export function withoutInternalHeaders(request: Request): Request {
  const names = [...request.headers.keys()].filter((name) => name.toLowerCase().startsWith('x-swm-'));
  if (!names.length) return request;
  const clean = new Request(request);
  for (const name of names) clean.headers.delete(name);
  return clean;
}
