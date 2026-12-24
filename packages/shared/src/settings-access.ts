import type { ClientMessage, RoomSettings } from './protocol.ts';

/** A key of the `settings` message (everything but `t`). */
export type SettingKey = Exclude<keyof Extract<ClientMessage, { t: 'settings' }>, 't'>;

/**
 * Card ROOM2 (owner, 2 Dec 2026: "don't make unneeded settings host-only"): who may change each room setting. The
 * server checks it (`guestMay`), the site draws the switches from it. The reasons are in the reference ("Who may change
 * a room setting").
 * - `host`: the host only (moderation, privacy, the room's name and life, its plan).
 * - `play`: everyone, unless the host turned on "Only the host controls playback" (`hostOnly`): a guest may play,
 *   pause and seek anyway, so a host switch over these means nothing until playback itself is the host's.
 * - `loop`: everyone, unless the host turned off "Everyone can use loop" (`loopHostOnly`, on by default).
 */
export const SETTING_ACCESS: Record<SettingKey, 'host' | 'play' | 'loop'> = {
  loop: 'loop',
  autoNext: 'play',
  countdown: 'play',
  waitForAll: 'play',
  hostOnly: 'host',
  lockQueue: 'host',
  loopHostOnly: 'host',
  feedHostOnly: 'host',
  liveHostOnly: 'host',
  noReactions: 'host',
  reactionGap: 'host',
  knock: 'host',
  startsAt: 'host',
  saved: 'host',
  name: 'host',
};

/**
 * S9-4: are these the same settings? Compared as they are: "never set" is not "off" (`autoNext` and `countdown` are on
 * until someone turns them off).
 */
export function sameSettings(a: RoomSettings, b: RoomSettings): boolean {
  const keys = [...Object.keys(a), ...Object.keys(b)] as (keyof RoomSettings)[];
  return keys.every((key) => a[key] === b[key]);
}

/** May someone who is not the host change this setting now? */
export function guestMay(settings: RoomSettings, key: SettingKey): boolean {
  const access = SETTING_ACCESS[key];
  return access === 'loop' ? settings.loopHostOnly !== true : access === 'play' && settings.hostOnly !== true;
}
