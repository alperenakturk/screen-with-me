import type { Desk, Who } from '../games/desk.ts';
import type { Blocks } from '@swm/shared/blocks';
import type { Evening, Evenings } from '@swm/shared/evenings';
import { toMinute } from './film-time.ts';
import type { SavedRooms } from './saved-rooms.ts';
import type { Profile } from './profile.ts';
import type { RoomSession, RoomSessionOptions } from './room-session.ts';
import type { RoomState } from './room-store.ts';

/** The room this phone is in. It lives outside the screens: turning the phone or opening another page changes nothing. */
export interface Visit { readonly roomId: string; readonly session: RoomSession; /** The games' table this phone is at. */ readonly desk: Desk }

export interface Visits {
  current(): Visit | null;
  /** Goes in; another room is left first. `create`: I have just made this room, with this name. `null`: something else was tapped meanwhile. */
  enter(roomId: string, who: Profile, create?: string): Promise<Visit | null>;
  /** Out of the room; what comes back is the ticket of the evening that has just ended, if there is one to show. */
  leave(): Evening | null;
  /** My name or face changed: the room I am in hears of it, and so does every later table. */
  rename(who: Profile): void;
}

export interface VisitsOptions {
  origin: string;
  rooms: SavedRooms;
  blocks: Blocks;
  evenings: Pick<Evenings, 'watch'>;
  /** This phone's id for a room (identity.ts). */
  cid(roomId: string): Promise<string>;
  session(options: RoomSessionOptions): RoomSession;
  desk(room: RoomSession, who: Who): Desk;
  /** Talking in the room, where this phone can. */
  voice?: NonNullable<RoomSessionOptions['voice']>;
  live?: NonNullable<RoomSessionOptions['live']>;
  /** Does this phone show the emojis others send? */
  flying?(): boolean;
  /** Does the film get quieter here while somebody talks? */
  quieter?(): boolean;
  /** Asks for more videos of a row (site-api.ts). */
  feed: NonNullable<RoomSessionOptions['feed']>;
  now(): number;
}

/** What the list on the first screen shows of a room; `null` = we are not (or no longer) in it. */
export function noteOf(state: RoomState): { name: string | null; face?: NonNullable<RoomState['members'][number]['avatar']> } | null {
  if (state.place !== 'in') return null;
  const friend = state.members.find((m) => m.id !== state.me && !m.tv && m.avatar);
  return { name: state.settings.name ?? null, ...(friend?.avatar ? { face: friend.avatar } : {}) };
}

export function createVisits({ origin, rooms, blocks, evenings, cid, session, desk, voice, live, flying, quieter, feed, now }: VisitsOptions): Visits {
  let visit: Visit | null = null;
  let seat: Who | null = null;
  let unwatch = () => {};
  let finish: () => Evening | null = () => null;
  /** Moves on with every `enter` and `leave`: a slower one before it must not win. */
  let turn = 0;
  let going: { roomId: string; arrived: Promise<Visit | null> } | null = null;

  const saved = (roomId: string) => rooms.list().find((r) => r.id === roomId);

  function watch(roomId: string, { store, facts }: RoomSession) {
    let last = '';
    return store.subscribe(() => {
      const state = store.get();
      if (state.place === 'ended' && state.ended === 'removed') return rooms.forget(roomId);
      const note = noteOf(state);
      if (!note || !state.me) return;
      const before = saved(roomId);
      // A friend's face stays in the list after they have gone.
      const face = note.face ?? before?.face;
      const { startsAt } = state.settings;
      // To the minute: the room's clock is known a little better every time, and that is no other time.
      const film = startsAt === undefined ? undefined : toMinute(startsAt - facts().offset);
      const next = JSON.stringify([note.name, face, state.me, state.owner, film]);
      if (next === last) return;
      last = next;
      rooms.seen({ id: roomId, name: note.name, at: now(), me: state.me, ...(face ? { face } : {}), ...(state.owner ? { mine: true } : {}), ...(film === undefined ? {} : { film }) });
    });
  }

  function leave() {
    turn++;
    going = null;
    if (!visit) return null;
    const { roomId } = visit;
    unwatch();
    const ticket = finish();
    visit.desk.close();
    visit.session.leave();
    visit = null;
    // Who leaves gives the seat back, so there is nobody to be again.
    const room = saved(roomId);
    if (room) { const { me: _, ...rest } = room; rooms.seen({ ...rest, at: now() }); }
    return ticket;
  }

  return {
    current: () => visit,
    enter(roomId, who, create) {
      if (visit?.roomId === roomId && visit.session.store.get().place !== 'ended') return Promise.resolve(visit);
      if (going?.roomId === roomId) return going.arrived;
      leave();
      const mine = turn;
      const arrived = cid(roomId).then((id) => {
        if (mine !== turn) return null;
        going = null;
        const prev = saved(roomId)?.me;
        const made = session({
          origin, roomId, name: who.name, avatar: who.avatar, cid: id, blocks: blocks.room(roomId), feed, onSeat: () => {}, ...(voice ? { voice } : {}), ...(live ? { live } : {}), ...(flying ? { flying } : {}), ...(quieter ? { quieter } : {}),
          ...(prev ? { prev } : {}), ...(create === undefined ? {} : { create }),
        });
        seat = { name: who.name, avatar: who.avatar, cid: id };
        visit = { roomId, session: made, desk: desk(made, seat) };
        unwatch = watch(roomId, made);
        const { desk: at } = visit;
        finish = evenings.watch(roomId, made.store, () => at.get().table?.id ?? null);
        return visit;
      });
      going = { roomId, arrived };
      return arrived;
    },
    leave,
    rename({ name, avatar }) {
      if (!visit || !seat) return;
      Object.assign(seat, { name, avatar });
      visit.session.rename(name, avatar);
    },
  };
}
