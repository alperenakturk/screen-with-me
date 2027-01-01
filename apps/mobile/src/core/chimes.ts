import { isShortMedia } from '@swm/shared/protocol';
import type { RoomState } from './room-store.ts';

/**
 * Card APP21, the sounds of the foyer (owner's pick, 27 Dec 2026): a ticket is punched, a bell stands on the counter, the
 * curtain opens, a brass switch goes up and down with the microphone.
 */
export const CHIMES = ['join', 'leave', 'message', 'reaction', 'next_short', 'invite_tear', 'film_start', 'your_turn', 'win', 'error', 'mic_on', 'mic_off'] as const;
export type Chime = (typeof CHIMES)[number];

/** The sounds are made as loud as they should be to each other; beside a film all of them step back, the small ones more. */
const BESIDE: Record<Chime, number> = {
  join: 0.4, leave: 0.35, message: 0.35, reaction: 0.25, next_short: 0.3, invite_tear: 0.5, film_start: 0.6, your_turn: 0.6, win: 0.6, error: 0.5, mic_on: 0.4, mic_off: 0.4,
};
/** How loud I want them on this phone (card APP53). An ear hears half as loud long before the number is half. */
export const LOUDNESS = ['off', 'low', 'middle', 'full'] as const;
export type Loudness = (typeof LOUDNESS)[number];
const WANTED: Record<Loudness, number> = { off: 0, low: 0.25, middle: 0.55, full: 1 };
export const loudOf = (chime: Chime, film: boolean, wanted: Loudness): number => WANTED[wanted] * (film ? BESIDE[chime] : 1);

/** The same sound at most once in so many ms: six people who come at once are one bell. */
const GAP: Record<Chime, number> = {
  join: 3000, leave: 3000, message: 4000, reaction: 1500, next_short: 400, invite_tear: 1000, film_start: 10_000, your_turn: 1500, win: 1000, error: 300, mic_on: 200, mic_off: 200,
};
const MOST = 3;
const WINDOW_MS = 2000;

/** Whether a sound may be heard now. What may not is never made up for later. */
export function createRing(): (chime: Chime, now: number) => boolean {
  const last = new Map<Chime, number>();
  let heard: number[] = [];
  return (chime, now) => {
    if (now - (last.get(chime) ?? -Infinity) < GAP[chime]) return false;
    heard = heard.filter((at) => now - at < WINDOW_MS);
    if (heard.length >= MOST) return false;
    heard.push(now);
    last.set(chime, now);
    return true;
  };
}

/** What came while I was away is not news. */
const FRESH_MS = 10_000;

/** What one step of the room sounds like. `now` is the room's clock. */
export function chimeOf(before: RoomState, after: RoomState, now: number): Chime | null {
  if (before.place !== 'in' || after.place !== 'in' || before.link !== 'open' || before.me !== after.me || before.blocked !== after.blocked) return null;
  const line = after.lines.at(-1);
  if (line && line.id !== before.lines.at(-1)?.id && Math.abs(now - line.at) < FRESH_MS && !before.lines.some((l) => l.id === line.id)) {
    if (line.kind === 'came') return 'join';
    if (line.kind === 'left') return 'leave';
    if (line.kind === 'film' && line.begun) return 'film_start';
    if (line.kind === 'said' && line.who.id !== after.me) return 'message';
  }
  const reaction = after.reactions.at(-1);
  if (reaction && reaction.key > (before.reactions.at(-1)?.key ?? 0) && reaction.by !== after.me) return 'reaction';
  const [was, is] = [before.playback?.item, after.playback?.item];
  if (was && is && was.id !== is.id && isShortMedia(was.media) && isShortMedia(is.media)) return 'next_short';
  return null;
}
