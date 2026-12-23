import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';
import type { PlainStore, SecretStore } from './stores.ts';

const KEY = 'identity';
/** Readable only while the phone is unlocked, never copied to another phone. */
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** Apple's Keychain, Android's key store. */
export const phoneSecret: SecretStore = {
  get: () => SecureStore.getItemAsync(KEY, OPTIONS),
  set: (value) => SecureStore.setItemAsync(KEY, value, OPTIONS),
  remove: () => SecureStore.deleteItemAsync(KEY, OPTIONS),
};

/** The app's own folder. Android leaves it out of every backup (plugins/with-no-backup.js); iPhone does not yet, so no room may be kept here before it does. */
export const phoneStore: PlainStore = {
  get: (key) => Storage.getItemSync(key),
  set: (key, value) => Storage.setItemSync(key, value),
  clear: () => { Storage.clearSync(); },
};
