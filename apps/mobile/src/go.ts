import { friendlyRoomName, newRoomId } from '@swm/shared/room-id';
import { router } from 'expo-router';
import { createSharedLinks } from './core/shared-link.ts';
import { forgetPhoneData, letGoOfMyRooms, mine, ORIGIN, visits } from './phone.ts';
import { getLanguage } from './texts/index.ts';

/** Where the next tap leads. Kept here and never in a page's address: a room's id opens the room, and addresses end up in logs. */
export type Goal = { room: string } | 'new';
let goal: Goal | null = null;
/** A second tap while the next page is on its way must not open it, or make a room, twice. */
const AGAIN_MS = 700;
let going = false;
export const getGoal = (): Goal | null => goal;

export function toTicket(room: string): void {
  goal = { room };
  router.navigate('/ticket');
}

/** What other apps share with us (Android's "Share"). The ticket of an invite stands on top of whatever page was open. */
export const shared = createSharedLinks({
  origin: ORIGIN,
  inRoom: () => visits.current() !== null,
  ticket: (room) => { goal = { room }; router.push('/ticket'); },
});

export function toMe(): void {
  goal = null;
  router.navigate('/me');
}

export const toJoin = (): void => router.navigate('/join');
export const toSettings = (): void => router.navigate('/settings');

/** Goes into a room, or makes one. Only ever called by a tap. Without a name and a face it asks for them first. */
export async function goIn(to: Goal): Promise<void> {
  if (going) return;
  const who = mine.get();
  if (!who) {
    goal = to;
    router.navigate('/me');
    return;
  }
  goal = null;
  going = true;
  try {
    const id = to === 'new' ? newRoomId() : to.room;
    const visit = await visits.enter(id, who, to === 'new' ? friendlyRoomName(id, getLanguage()) : undefined);
    if (!visit) return;
    if (router.canDismiss()) router.replace('/room'); else router.navigate('/room');
  } finally {
    setTimeout(() => { going = false; }, AGAIN_MS);
  }
}

/** "Delete my Moviemigo data", in three steps, so the page can ask in between: out of the room, my rooms, this phone. */
export const leaveAll = (): void => visits.leave();
/** How many of the rooms I keep could not be reached. */
export const reachRooms = (): Promise<number> => letGoOfMyRooms();
/** Throws when the phone kept something. Afterwards the app stands at its beginning. */
export async function deleteMine(): Promise<void> {
  await forgetPhoneData();
  goal = null;
  router.dismissTo('/');
}

export function goHome(): void {
  visits.leave();
  router.dismissTo('/');
}
