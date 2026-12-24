import { friendlyRoomName, newRoomId } from '@swm/shared/room-id';
import { router } from 'expo-router';
import { mine, visits } from './phone.ts';
import { getLanguage } from './texts/index.ts';

/** Where the next tap leads. Kept here and never in a page's address: a room's id opens the room, and addresses end up in logs. */
export type Goal = { room: string } | 'new';
let goal: Goal | null = null;
export const getGoal = (): Goal | null => goal;

export function toTicket(room: string): void {
  goal = { room };
  router.push('/ticket');
}

export function toMe(): void {
  goal = null;
  router.push('/me');
}

/** Goes into a room, or makes one. Only ever called by a tap. Without a name and a face it asks for them first. */
export async function goIn(to: Goal): Promise<void> {
  const who = mine.get();
  if (!who) {
    goal = to;
    router.push('/me');
    return;
  }
  goal = null;
  const id = to === 'new' ? newRoomId() : to.room;
  const visit = await visits.enter(id, who, to === 'new' ? friendlyRoomName(id, getLanguage()) : undefined);
  if (!visit) return;
  if (router.canDismiss()) router.replace('/room'); else router.push('/room');
}

export function goHome(): void {
  visits.leave();
  router.dismissTo('/');
}
