import type { ClientMessage } from '@swm/shared/protocol';
import { guestMay } from '@swm/shared/settings-access';
import type { RoomState } from '../core/room-store.ts';

export type RuleKey = 'autoNext' | 'countdown' | 'waitForAll' | 'loop' | 'hostOnly' | 'knock' | 'lockQueue' | 'liveHostOnly' | 'feedHostOnly' | 'loopHostOnly' | 'noReactions';
export interface Rule { key: RuleKey; on: boolean; /** I may change it. */ may: boolean }

/** How the room watches: everybody's, unless only the host controls. */
const WATCHING = ['autoNext', 'countdown', 'waitForAll', 'loop'] as const satisfies readonly RuleKey[];
/** Who may do what: the host's. */
const RIGHTS = ['hostOnly', 'knock', 'lockQueue', 'liveHostOnly', 'feedHostOnly', 'loopHostOnly', 'noReactions'] as const satisfies readonly RuleKey[];
/** On until somebody switches them off. */
const FROM_THE_START: readonly RuleKey[] = ['autoNext', 'countdown'];
/** Kept as "nobody may"; the switch says "everybody may". */
const OPPOSITE: readonly RuleKey[] = ['loopHostOnly', 'noReactions'];

/** The room's switches as they stand, and which of them are mine to change (the server's own list, `settings-access.ts`). */
export function rulesOf({ settings, hostId, me }: Pick<RoomState, 'settings' | 'hostId' | 'me'>): { watching: Rule[]; rights: Rule[] } {
  const host = me !== null && hostId === me;
  const rule = (key: RuleKey): Rule => {
    const set = settings[key];
    return { key, on: OPPOSITE.includes(key) ? set !== true : FROM_THE_START.includes(key) ? set !== false : set === true, may: host || guestMay(settings, key) };
  };
  return { watching: WATCHING.map(rule), rights: RIGHTS.map(rule) };
}

export const change = (key: RuleKey, on: boolean): Extract<ClientMessage, { t: 'settings' }> => ({ t: 'settings', [key]: OPPOSITE.includes(key) ? !on : on });
