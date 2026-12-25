/** How the party lights move. They are so slow that a few small steps a second look the same as sixty, and the phone rests in between. */
export const STEP_MS = 125;

/** There and back without end, soft at both ends: 0 to 1 takes `seconds`; at time 0 it stands at `from` on its way up. */
export function swing(time: number, seconds: number, from: number): number {
  'worklet';
  return 0.5 - 0.5 * Math.cos(Math.acos(1 - 2 * from) + (Math.PI * time) / seconds);
}
