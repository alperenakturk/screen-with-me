// Ghost connections in the game objects (card GHOST): a socket that died without a close frame (1006, a phone that lost
// its network) stays "open" for the object, so its player stays online, keeps a seat or the turn, and the Quiz / Draw
// "too few players" grace never starts. Every game page pings every 15 s; a socket silent for `GHOST_MS` (90 s) is closed in
// the object's alarm and goes through the same leave path as a real close. The time lives in the socket's attachment
// (hibernation keeps it), never in a bare timer (BH8).

/**
 * A socket silent this long is taken for dead. The pages ping every 15 s, but Chrome's intensive throttling runs a tab's
 * timers only once a minute after it has been hidden for 5 minutes: a 60 s gap plus jitter must never drop someone who
 * is only in another tab (Planner's call, card GHOST), so 90 s, not 45.
 */
export const GHOST_MS = 90_000;
/** The attachment is rewritten at most this often (a live socket's stored time is never older than this). */
const SEEN_EVERY_MS = 5_000;
/** The close code a ghost gets (the room uses the same one for its stale sockets). */
export const GHOST_CODE = 4004;

interface Seen {
  /** When the last message came (ms). */
  seen?: number;
  /** Closed as a ghost; its leave already ran. */
  ghost?: boolean;
}

/** The part of a Durable Object's WebSocket used here (spelled out so the shared unit tests type-check it too). */
type Socket = { serializeAttachment(value: unknown): void; deserializeAttachment(): unknown; close(code?: number, reason?: string): void };
/**
 * QUOTA1a: when a socket was last heard, given its stored `seen` (the object passes the later of it and the runtime's
 * last free-keepalive answer, `keepalive.ts` `heardAt`). Without it, `seen` alone.
 */
export type Heard = (ws: Socket, seen: number | undefined) => number | undefined;
const seenOnly: Heard = (_ws, seen) => seen;

/** Notes a message's time on its socket. Call it before the handler reads the attachment, so a later write keeps it. */
export function touch(ws: Socket, now = Date.now()): void {
  const a = ws.deserializeAttachment() as Seen | null;
  if (!a || (a.seen !== undefined && now - a.seen < SEEN_EVERY_MS)) return;
  a.seen = now;
  ws.serializeAttachment(a);
}

/** When the alarm should look for ghosts next (null: no socket to watch). */
export function nextGhostCheck(sockets: Socket[], heard: Heard = seenOnly): number | null {
  let next: number | null = null;
  for (const ws of sockets) {
    const a = ws.deserializeAttachment() as Seen | null;
    if (a?.seen === undefined || a.ghost) continue;
    const due = (heard(ws, a.seen) ?? a.seen) + GHOST_MS + 1;
    if (next === null || due < next) next = due;
  }
  return next;
}

/** Closes every socket silent for longer than `GHOST_MS` and returns them, for the object's leave path. */
export function closeGhosts<S extends Socket>(sockets: S[], now = Date.now(), limit = GHOST_MS, heard: Heard = seenOnly): S[] {
  const gone: S[] = [];
  for (const ws of sockets) {
    const a = ws.deserializeAttachment() as Seen | null;
    if (!a || a.seen === undefined || a.ghost || now - (heard(ws, a.seen) ?? a.seen) <= limit) continue;
    a.ghost = true;
    ws.serializeAttachment(a);
    // GD1: why a player left a table, in the Worker's log (a reason and a number, nothing about the person).
    console.log(`[game drop] ghost: silent ${Math.round((now - (heard(ws, a.seen) ?? a.seen)) / 1000)} s`);
    try {
      ws.close(GHOST_CODE, 'stale');
    } catch {
      // Already closed.
    }
    gone.push(ws);
  }
  return gone;
}

/** True once the alarm has closed this socket as a ghost (its leave ran; a late close event must not run it again). */
export function wasGhost(ws: Socket): boolean {
  return !!(ws.deserializeAttachment() as Seen | null)?.ghost;
}

/**
 * SEC8-1: true when the object is done with this socket: closed or closing (`close` was called but a client that ignores
 * the Close frame keeps it CLOSING and its messages still arrive), or closed as a ghost / flooder. Every game object's
 * `webSocketMessage` drops such a socket's messages. 1 = `WebSocket.OPEN` (the fallback's `PollSocket` uses it too).
 */
export function isGone(ws: Socket & { readyState?: number }): boolean {
  return (ws.readyState !== undefined && ws.readyState !== 1) || wasGhost(ws);
}

/**
 * QUOTA1a: closes a socket the object gives up on now (it sent far too much), marked like a ghost so the close event
 * that may follow doesn't run its leave a second time. The caller runs the leave.
 */
export function closeAsGone(ws: Socket & { send(data: string): void }, code: number, reason: string, last?: string): void {
  const a = (ws.deserializeAttachment() as Seen | null) ?? {};
  a.ghost = true;
  ws.serializeAttachment(a);
  try {
    if (last) ws.send(last);
    ws.close(code, reason);
  } catch {
    // Already closed.
  }
}

/**
 * GD1: notes in the Worker's log a table connection that ended without a normal close (1000 page closed, 1001 going
 * away, 1005 no code): a network drop (1006) or one of our own codes. Only the table kind and the code, nothing personal.
 */
export function noteClose(kind: string, code: number): void {
  if (code === 1000 || code === 1001 || code === 1005) return;
  console.log(`[game drop] ${kind}: closed ${code}`);
}
