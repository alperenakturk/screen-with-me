import { friendlyRoomName, newRoomId } from '@swm/shared/room-id';
import { router } from 'expo-router';
import { onceIn } from './core/begin.ts';
import { behind, type Door } from './core/outside.ts';
import { createSharedLinks } from './core/shared-link.ts';
import { mine, ORIGIN, rooms, visits } from './phone.ts';
import { getLanguage, t } from './texts/index.ts';
import { ask } from './ui/ask.ts';

/** Where the next tap leads. Kept here and never in a page's address: a room's id opens the room, and addresses end up in logs. */
export type Goal = { room: string } | 'new' | 'shorts';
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

/** Somebody came in by the held icon, the widget, a reminder, or shared something with one of the rooms. */
export function throughDoor(door: Door): void {
  const lead = behind(door, visits.current()?.roomId ?? null, rooms.list());
  if (!lead) return;
  const { way, to } = lead;
  if (way === 'ask') ask(t('room.leave.ask'), undefined, { text: t('room.leave'), onPress: () => { goHome(); void goIn(to); } }, { text: t('room.stay') });
  else if (way === 'ticket') { goal = to; router.push('/ticket'); }
  else void goIn(to);
}

export function toMe(): void {
  goal = null;
  router.navigate('/me');
}

export const toJoin = (): void => router.navigate('/join');
export const toSettings = (): void => router.navigate('/settings');
export const toAbout = (): void => router.navigate('/about');

/** Goes into a room, or makes one; `shorts`: one that begins with today's popular Shorts, as the website's door does. Only ever called by a tap. Without a name and a face it asks for them first. */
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
    const fresh = typeof to === 'string';
    const id = fresh ? newRoomId() : to.room;
    const visit = await visits.enter(id, who, fresh ? friendlyRoomName(id, getLanguage()) : undefined);
    if (!visit) return;
    if (to === 'shorts') onceIn(visit.session.store, () => visit.session.feed.start(t('topic.popular'), { kind: 'pool', pool: 'popular', region: 'auto' }));
    if (router.canDismiss()) router.replace('/room'); else router.navigate('/room');
  } finally {
    setTimeout(() => { going = false; }, AGAIN_MS);
  }
}

/** `farewell`: I have closed the door myself, so the evening's ticket may be shown. Not after a report, or when I was taken out. */
export function goHome(farewell = false): void {
  const ticket = visits.leave();
  goal = null;
  router.dismissTo('/');
  if (ticket && farewell) toEvening(ticket.id);
}

/** Which evening's ticket is looked at. */
let evening: string | null = null;
export const getEvening = (): string | null => evening;
export function toEvening(id: string): void {
  evening = id;
  router.push('/evening');
}
