import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import type { System } from './core/app-config.ts';
import { createBlocks } from './core/blocks.ts';
import { loadIdentity } from './core/identity.ts';
import { phoneSecret, phoneStore } from './core/phone-stores.ts';
import { profile } from './core/profile.ts';
import { createRoomSession } from './core/room-session.ts';
import { savedRooms } from './core/saved-rooms.ts';
import { createSiteApi } from './core/site-api.ts';
import { createVisits } from './core/visits.ts';
import { createDesk } from './games/desk.ts';
import { sitAt } from './games/sit.ts';
import { getLanguage, onLanguage, setLanguage, type Language } from './texts/index.ts';

/** The one place where the app's logic meets this phone. The screens take from here, the logic never does. */
export const ORIGIN = String(Constants.expoConfig?.extra?.origin);
export const SYSTEM: System = Platform.OS === 'ios' ? 'ios' : 'android';
export const BUILD = Number((SYSTEM === 'ios' ? Constants.expoConfig?.ios?.buildNumber : Constants.expoConfig?.android?.versionCode) ?? 0);

export const rooms = savedRooms(phoneStore);
export const mine = profile(phoneStore);
export const blocks = createBlocks(phoneStore);
export const site = createSiteApi(ORIGIN, (address, init) => fetch(address, init));
export const visits = createVisits({
  origin: ORIGIN,
  rooms,
  blocks,
  cid: (roomId) => loadIdentity(phoneSecret, phoneStore, getRandomBytes).then((identity) => identity.roomClientId(roomId)),
  session: createRoomSession,
  desk: (room, who) => createDesk({ room, sit: sitAt(ORIGIN, who) }),
  now: Date.now,
});

const LANGUAGE = 'language';
setLanguage(phoneStore.get(LANGUAGE) === 'tr' ? 'tr' : 'en');
export function chooseLanguage(language: Language): void {
  setLanguage(language);
  try { phoneStore.set(LANGUAGE, language); } catch { /* A full phone: it counts until the app is closed. */ }
}
/** Every screen that shows words calls it, so all of them change at once. */
export const useLanguage = (): Language => useSyncExternalStore(onLanguage, getLanguage);
