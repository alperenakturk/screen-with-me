import type { SoloKind } from '@swm/shared/games/catalog';
import { PLANT_IDS } from '@swm/shared/games/garden';
import { DRAWN_AVATARS, type ClientMessage } from '@swm/shared/protocol';
import type { RoomState } from '../../core/room-store.ts';
import type { PlainStore } from '../../core/stores.ts';
import { everyone } from '../../room/people.ts';
import type { Language } from '../../texts/index.ts';
import { createFrames, type FramesSession } from './frames/frames-store.ts';
import { createGarden, type Friend, type GardenSession } from './garden/garden-store.ts';
import { createSnack, type SnackSession } from './snack/snack-store.ts';

/** The games alone (card APP23), under the website's names for them. Last Heart is not one of them: the stores' age limits. */
export const SOLO_GAMES = ['word', 'garden', 'snack'] as const satisfies readonly SoloKind[];
export type SoloGame = (typeof SOLO_GAMES)[number];

/** A game I play alone, while it is open. Everything worth keeping is written down at once. */
export type Solo = { readonly what: 'word'; readonly session: FramesSession } | { readonly what: 'garden'; readonly session: GardenSession } | { readonly what: 'snack'; readonly session: SnackSession; readonly friends: () => readonly Friend[] };

/** What they use of the room: who is here, a friend's present, and a way to send one. Never what is on. */
export interface SoloRoom {
  store: { get(): Pick<RoomState, 'link' | 'place' | 'me' | 'members' | 'blocked' | 'gift' | 'tipJar'>; subscribe(listener: () => void): () => void };
  send(message: ClientMessage): boolean;
}

/** All of them in one room. What was opened once goes on behind the room until the room is left. */
export interface Alone {
  open(game: SoloGame): Solo;
  /** It is no longer in front. */
  put(solo: Solo): void;
  away(on: boolean): void;
  close(): void;
}

/** Everybody else who is here, each person once, without those I have blocked. */
export function friendsIn({ link, place, me, members, blocked }: Pick<RoomState, 'link' | 'place' | 'me' | 'members' | 'blocked'>): Friend[] {
  if (link !== 'open' || place !== 'in') return [];
  return everyone(members, me).filter((m) => m.id !== me && !blocked.includes(m.id)).map(({ id, name, avatar }) => ({ id, name, avatar }));
}

export function createAlone(plain: PlainStore, language: () => Language, room: SoloRoom): Alone {
  let garden: GardenSession | null = null;
  let frames: FramesSession | null = null;
  const friends = () => friendsIn(room.store.get());
  const planted = () => (garden ??= createGarden({ plain, friends, send: (to, plant) => room.store.get().link === 'open' && room.send({ t: 'gift', to, plant }) }));
  let snack: SnackSession | null = null;
  const bar = () => (snack ??= createSnack({
    plain,
    company() {
      const { me, members } = room.store.get();
      const here = friends();
      const talks = (id: string | null) => members.some((m) => m.id === id && m.voice !== undefined);
      return { others: here.length, talking: talks(me) ? here.filter((f) => talks(f.id)).length : 0 };
    },
    jar: () => room.store.get().tipJar,
    tip: () => void room.send({ t: 'tip' }),
    faces() { const here = room.store.get().members.map((m) => m.avatar); return (Object.keys(DRAWN_AVATARS) as (keyof typeof DRAWN_AVATARS)[]).filter((face) => !here.includes(face)); },
  }));
  let heard = room.store.get().gift?.key;
  const unwatch = room.store.subscribe(() => {
    const { gift } = room.store.get();
    if (!gift || gift.key === heard) return;
    heard = gift.key;
    if (PLANT_IDS.includes(gift.plant)) planted().receive(gift.plant, gift.from.name);
  });
  return {
    open(game) {
      if (game === 'word') return { what: game, session: (frames = createFrames({ plain, lang: language() })) };
      if (game === 'snack') { bar().show(true); return { what: game, session: bar(), friends }; }
      planted().show(true);
      return { what: game, session: planted() };
    },
    put(solo) {
      if (solo.what === 'word') { solo.session.leave(); frames = null; } else solo.session.show(false);
    },
    away(on) { frames?.away(on); garden?.away(on); snack?.away(on); },
    close() { unwatch(); frames?.leave(); garden?.close(); snack?.close(); frames = garden = snack = null; },
  };
}
