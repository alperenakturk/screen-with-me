import { ServerClock } from '@swm/shared/clock';
import { RoomConnection, type RoomConnectionOptions } from '@swm/shared/connection';
import { LEFT_CLOSE_CODE, type ServerMessage } from '@swm/shared/protocol';
import type { Profile } from './profile.ts';

/** "Delete my Moviemigo data", the rooms' part: a room nobody keeps is deleted by the server a day after it is empty. */

/** So long one room may take. */
const ROOM_MS = 8000;
const AT_ONCE = 3;

type Line = Pick<RoomConnection, 'connect' | 'close' | 'send'>;
export interface LetGoOptions extends Profile { origin: string; cid: string; connect?(options: RoomConnectionOptions): Line }

/** Goes in, stops keeping the room and leaves. `false`: the room did not answer, or still keeps itself. */
export function letGo(roomId: string, { origin, cid, name, avatar, connect = (o) => new RoomConnection(o) }: LetGoOptions): Promise<boolean> {
  return new Promise((resolve) => {
    let over = false;
    const end = (gone: boolean) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      line.close(LEFT_CLOSE_CODE);
      resolve(gone);
    };
    const onMessage = (message: ServerMessage) => {
      if (message.t === 'welcome') {
        // Handed over meanwhile, or not kept: nothing of mine holds it.
        if (!message.owner || !message.settings?.saved) end(true);
        else line.send({ t: 'settings', saved: false });
      } else if (message.t === 'settings' && !message.settings.saved) end(true);
      else if (message.t === 'error') end(false);
    };
    const timer = setTimeout(() => end(false), ROOM_MS);
    const line = connect({ serverUrl: origin, roomId, name, avatar, cid, clock: new ServerClock(), onMessage, handover: false });
    line.connect();
  });
}

/** Lets go of all of them, a few at a time; the ones that could not be reached come back. */
export async function forgetRooms(rooms: readonly string[], one: (roomId: string) => Promise<boolean>): Promise<string[]> {
  const left = [...rooms];
  const failed: string[] = [];
  const work = async () => {
    for (let room = left.shift(); room !== undefined; room = left.shift()) {
      if (!await one(room).catch(() => false)) failed.push(room);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  return failed;
}
