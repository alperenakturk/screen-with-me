import { friendlyRoomName } from '@swm/shared/room-id';
import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { storedAppConfig, type Part, type System } from './core/app-config.ts';
import { createBlocks } from '@swm/shared/blocks';
import { createRing, LOUDNESS, loudOf, type Chime, type Loudness } from './core/chimes.ts';
import { createChoice } from './core/choice.ts';
import { createDeletion } from './core/deletion.ts';
import { createEmojis, TONES } from './core/emojis.ts';
import { createEvenings } from '@swm/shared/evenings';
import { forgetRooms, letGo } from './core/forget.ts';
import { createGlow } from './core/glow.ts';
import { createWardrobe } from './core/wardrobe.ts';
import { wear } from './ui/theme.ts';
import { forgetPhone, loadIdentity } from './core/identity.ts';
import { doorKey, outsideOf } from './core/outside.ts';
import { phoneSecret, phoneStore } from './core/phone-stores.ts';
import { profile } from './core/profile.ts';
import { createRoomSession } from './core/room-session.ts';
import { savedRooms, type SavedRoom } from './core/saved-rooms.ts';
import { createMover, myThings, type Line } from './core/move.ts';
import { createSiteApi } from './core/site-api.ts';
import { createVisits } from './core/visits.ts';
import { createRoomLive } from './core/live.ts';
import { createRoomVoice } from './core/voice.ts';
import { createDesk } from './games/desk.ts';
import { setHand, type Feel } from './games/feel.ts';
import { sitAt } from './games/sit.ts';
import { createAlone } from './games/solo/solo.ts';
import { onHand } from './hand.ts';
import { canTalk, clearTraces, onShowEnd, onTalkEnd, playChime, showOutside } from './native.ts';
import { getLanguage, onLanguage, setLanguage, t, type Language } from './texts/index.ts';
import { phoneLive } from './voice/phone-live.ts';
import { phoneVoice } from './voice/phone-voice.ts';

/** The one place where the app's logic meets this phone. The screens take from here, the logic never does. */
export const ORIGIN = String(Constants.expoConfig?.extra?.origin);
export const SYSTEM: System = Platform.OS === 'ios' ? 'ios' : 'android';
export const BUILD = Number((SYSTEM === 'ios' ? Constants.expoConfig?.ios?.buildNumber : Constants.expoConfig?.android?.versionCode) ?? 0);

export const rooms = savedRooms(phoneStore);
export const mine = profile(phoneStore);
export const blocks = createBlocks(phoneStore);
export const evenings = createEvenings(phoneStore, Date.now);
/** Does this phone show party lights? */
export const glow = createGlow(phoneStore);
/** Before the first screen draws anything. */
export const wardrobe = createWardrobe(phoneStore, wear);
/** "Hold a hand" (card APP20): off, nobody's hand is felt here and mine goes to nobody. */
export const hands = createGlow(phoneStore, 'hands');
/** The sounds of the foyer (card APP21), and how loud (APP53). */
export const sounds = createChoice(phoneStore, 'sounds', LOUDNESS, 'full');
/** The emojis others send; my own I always see. */
export const flying = createGlow(phoneStore, 'flying-emojis');
/** The emojis I made and keep, and the color of my hands among them (card APP56). */
export const emojis = createEmojis(phoneStore);
export const handTone = createChoice(phoneStore, 'hand-tone', TONES, '0');
/** The film gets quieter while somebody talks. Off at first, as on the website. */
export const quieter = createGlow(phoneStore, 'quieter-film', false);
/** Push to talk. */
export const pushed = createGlow(phoneStore, 'push-to-talk', false);
const ring = createRing();
export function chime(what: Chime): void {
  const playback = visits.current()?.session.store.get().playback;
  if (AppState.currentState !== 'active' || sounds.get() === 'off' || !ring(what, Date.now())) return;
  playChime(what, loudOf(what, playback?.item != null && !playback.paused, sounds.get()));
}
/** How loud that is: the bell on the counter, as it would be without a film. */
export const tryChime = (wanted: Loudness): void => { if (wanted !== 'off') playChime('join', loudOf('join', false, wanted)); };
export const site = createSiteApi(ORIGIN, (address, init) => fetch(address, init));
const identity = () => loadIdentity(phoneSecret, phoneStore, getRandomBytes);
/** This phone's id for a room. */
const cid = async (roomId: string) => (await identity()).roomClientId(roomId);
/** We have switched it off from the site, because it broke. */
export const isOff = (part: Part): boolean => storedAppConfig(phoneStore).off.includes(part);
export const visits = createVisits({
  origin: ORIGIN,
  rooms,
  blocks,
  evenings,
  cid,
  session: createRoomSession,
  desk: (room, who) => createDesk({ room, sit: sitAt(ORIGIN, who), alone: createAlone(phoneStore, getLanguage, room) }),
  ...(canTalk ? { voice: (room) => createRoomVoice({ ...room, phone: phoneVoice }), live: (room) => createRoomLive({ ...room, phone: phoneLive }) } : {}),
  flying: flying.get,
  quieter: quieter.get,
  feed: (source, kind, page) => site.feed(source, { kind, page, language: getLanguage() }),
  now: Date.now,
});

onTalkEnd(() => visits.current()?.session.voice?.leave());
onShowEnd(() => visits.current()?.session.live?.unshare());

/** Yes or no, kept on this phone. */
function flag(key: string) {
  return {
    get: (): boolean => phoneStore.get(key) === '1',
    set(on: boolean): void { try { phoneStore.set(key, on ? '1' : '0'); } catch { /* A full phone: nothing else depends on it. */ } },
  };
}
/** Whoever has moved a Short once needs no words about it. */
export const swiped = flag('swiped');
/** Whoever has read once what voice shows of them (an internet address) goes in with one tap. */
export const knowsVoice = flag('knows-voice');
/** The same for the first camera. */
export const knowsCam = flag('knows-cam');
/** The same for a friend's shown screen, and for my own. */
export const knowsWatch = flag('knows-watch');
export const knowsShare = flag('knows-share');
/** No light ticks in the hand. */
export const unfelt = flag('unfelt');
/** A board game takes the whole screen, the video rests meanwhile. */
export const wholeBoard = flag('whole-board');
/** Lying down, the film has the whole screen: no faces, no chat beside it. */
export const wholeFilm = flag('whole-film');
const HEARD: Partial<Record<Feel, Chime>> = { turn: 'your_turn', won: 'win', no: 'error' };
setHand((what) => {
  if (!unfelt.get()) onHand(what);
  const heard = HEARD[what];
  if (heard) chime(heard);
});

const LANGUAGE = 'language';
setLanguage(phoneStore.get(LANGUAGE) === 'tr' ? 'tr' : 'en');
export function chooseLanguage(language: Language): void {
  setLanguage(language);
  try { phoneStore.set(LANGUAGE, language); } catch { /* A full phone: it counts until the app is closed. */ }
}
export const nameOf = (room: SavedRoom): string => room.name ?? friendlyRoomName(room.id, getLanguage());

/** "Move to another phone" (card APP55). */
export const mover = createMover({
  origin: ORIGIN,
  things: myThings({ rooms, mine, emojis, plain: phoneStore, nameOf }),
  open: (address) => new WebSocket(address) as unknown as Line,
  code: () => String(100_000 + (getRandomBytes(4).reduce((all, byte) => all * 256 + byte, 0) % 900_000)),
});
/** The phone's own screens (the held icon, the widget, a reminder) follow the list of rooms and the language. */
function tellOutside(): void {
  const here = visits.current()?.roomId;
  showOutside({
    ...outsideOf(rooms.list(), Date.now(), nameOf), language: getLanguage(), here: here ? doorKey(here) : null,
    words: {
      fresh: t('outside.new'), gone: t('outside.gone'), channel: t('film.title'), soon: t('outside.soon'), now: t('outside.now'), begun: t('outside.begun'),
      none: t('outside.none'), next: t('outside.next'), today: t('film.today'), tomorrow: t('film.tomorrow'),
    },
  });
}
rooms.subscribe(tellOutside);
onLanguage(tellOutside);
tellOutside();
/** The rooms I host are no longer kept; how many could not be reached. */
async function letGoOfMyRooms(): Promise<number> {
  const who = mine.get();
  if (!who) return 0;
  // Without the phone's own secret (its key store is locked) the rooms do not know me as their host.
  const failed = await forgetRooms(rooms.list().filter((room) => room.mine).map((room) => room.id), async (id) => (await identity()).lasting && letGo(id, { ...who, origin: ORIGIN, cid: await cid(id) }));
  return failed.length;
}
/** Everything on this phone goes, only the language stays. Throws when the key store kept its secret. */
async function forgetPhoneData(): Promise<void> {
  try {
    // The slow part first, so nobody can write something new between the rest and the end.
    await clearTraces();
    await forgetPhone(phoneSecret, phoneStore, [rooms, blocks, evenings, glow, hands, sounds, flying, emojis, handTone, quieter, pushed, wardrobe]);
  } finally {
    chooseLanguage(getLanguage());
  }
}
export const deletion = createDeletion({ leave: () => visits.leave(), reach: letGoOfMyRooms, wipe: forgetPhoneData });

export const useGlow = (): boolean => useSyncExternalStore(glow.subscribe, glow.get);
export const useSounds = (): Loudness => useSyncExternalStore(sounds.subscribe, sounds.get);
export const useFlying = (): boolean => useSyncExternalStore(flying.subscribe, flying.get);
export const useHandTone = (): number => Number(useSyncExternalStore(handTone.subscribe, handTone.get));
export const useHandsOn = (): boolean => useSyncExternalStore(hands.subscribe, hands.get);
export const useQuieter = (): boolean => useSyncExternalStore(quieter.subscribe, quieter.get);
export const usePushed = (): boolean => useSyncExternalStore(pushed.subscribe, pushed.get);
/** Every screen that shows words calls it, so all of them change at once. */
export const useLanguage = (): Language => useSyncExternalStore(onLanguage, getLanguage);
