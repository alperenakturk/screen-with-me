// Card NX2: "watch in a window" for people without the extension. A web page can't read or control another site's
// video, so the room keeps a hand remote instead: everyone finds the spot and presses ✅ Ready, someone presses
// ▶ Start together (a server-timed 3-2-1, everyone presses play on "Go"), and ⏸ Pause everyone asks all to pause
// (with an optional "we're at 1:02:15"). Pure rules here (unit tested); the room's Durable Object keeps the state.

/** The 3-2-1 before "Go" (ms from the press, server time): three numbers and a beat for the message to arrive. */
export const HAND_LEAD_MS = 3500;
/** The "we're at" time someone types: `1:02:15` or `42:10` (digits and colons only). */
const HAND_AT = /^(\d{1,2}:)?\d{1,2}:\d{2}$/;
export const HAND_AT_MAX = 8;

export type HandOp = "ready" | "unready" | "start" | "pause";
export const HAND_OPS: readonly HandOp[] = [
  "ready",
  "unready",
  "start",
  "pause",
];

/** Someone asked everyone to pause (`at`: where their film was, as they typed it). */
export interface HandPause {
  by: string;
  at?: string;
  /** Server time of the press. */
  ts: number;
}

/** What the clients see: `ready` holds member ids (never browser ids). */
export interface HandSync {
  /** The queue item (a film page) this belongs to. */
  item: string;
  ready: string[];
  /** Server time of "Go" (the countdown runs before it, the film plays after it). */
  startAt?: number;
  startBy?: string;
  pause?: HandPause;
}

/** The server's copy: `ready` holds browser keys, so a reconnect keeps the tick. */
export interface HandState {
  item: string;
  ready: string[];
  startAt?: number;
  startBy?: string;
  pause?: HandPause;
}

/** `1:02:15` / `42:10` as typed, or null (anything else is dropped). */
export function cleanHandAt(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const text = x.trim();
  if (text.length === 0 || text.length > HAND_AT_MAX || !HAND_AT.test(text))
    return null;
  const parts = text.split(":").map(Number);
  // Minutes and seconds below 60 (hours may be anything a film has).
  if (
    parts.slice(1).some((p) => p >= 60) ||
    (parts.length === 3 && parts[0]! > 99)
  )
    return null;
  return text;
}

export interface HandPress {
  op: HandOp;
  /** The presser's browser key (kept server-side only). */
  key: string;
  name: string;
  /** The film page now in the room. */
  item: string;
  now: number;
  at?: string;
  /** Browser keys of the people in the room now: a tick of someone who left is dropped (security review 5, R5-3). */
  present?: readonly string[];
}

/** At most this many ready ticks are kept (a room never has more people; R5-3). */
export const HAND_READY_MAX = 100;

/**
 * The next state after a press, or `null` when nothing changes (a second "start" during the countdown, "ready" twice).
 * A new film page starts from nothing: an old item's ticks, countdown and pause never carry over.
 */
export function applyHand(
  state: HandState | null,
  press: HandPress,
): HandState | null {
  let base: HandState =
    state && state.item === press.item
      ? state
      : { item: press.item, ready: [] };
  let fresh = base !== state;
  // Ticks of people who left go (only those here count); the list never grows past HAND_READY_MAX.
  if (press.present) {
    const here = press.present;
    const kept = base.ready.filter((k) => here.includes(k));
    if (kept.length !== base.ready.length) {
      base = { ...base, ready: kept };
      fresh = true;
    }
  }
  switch (press.op) {
    case "ready":
      if (base.ready.includes(press.key)) return fresh ? base : null;
      return {
        ...base,
        ready: [...base.ready, press.key].slice(-HAND_READY_MAX),
      };
    case "unready":
      if (!base.ready.includes(press.key)) return fresh ? base : null;
      return { ...base, ready: base.ready.filter((k) => k !== press.key) };
    case "start": {
      // One countdown at a time: pressing again while it runs changes nothing.
      if (base.startAt !== undefined && press.now < base.startAt)
        return fresh ? base : null;
      return {
        item: base.item,
        ready: [],
        startAt: press.now + HAND_LEAD_MS,
        startBy: press.name,
      };
    }
    case "pause": {
      const pause: HandPause = { by: press.name, ts: press.now };
      if (press.at) pause.at = press.at;
      return { item: base.item, ready: [], pause };
    }
  }
}

/** The clients' copy: ready keys become the ids of the people here now (a key that left drops out). */
export function publicHand(
  state: HandState,
  people: readonly { id: string; key: string }[],
): HandSync {
  const ready: string[] = [];
  for (const p of people)
    if (state.ready.includes(p.key) && !ready.includes(p.id)) ready.push(p.id);
  const out: HandSync = { item: state.item, ready };
  if (state.startAt !== undefined) out.startAt = state.startAt;
  if (state.startBy !== undefined) out.startBy = state.startBy;
  if (state.pause) out.pause = { ...state.pause };
  return out;
}

export type HandPhase = "idle" | "countdown" | "playing" | "paused";

/** Where the hand remote is now (`now`: the client's estimate of server time). */
export function handPhase(hand: HandSync | null, now: number): HandPhase {
  if (!hand) return "idle";
  if (hand.pause) return "paused";
  if (hand.startAt !== undefined)
    return now < hand.startAt ? "countdown" : "playing";
  return "idle";
}
