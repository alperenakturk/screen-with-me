import * as SecureStore from 'expo-secure-store';
import { openDatabaseSync } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { keepOutOfBackups } from '../native.ts';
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

/** The store's own file (expo-sqlite/kv-store). */
const FILE = 'ExpoSQLiteStorage';

/** What was deleted still stands in the file's free pages, room ids too. This writes the file anew without them. */
function rewriteFile(): void {
  const file = openDatabaseSync(FILE);
  try { file.execSync('VACUUM'); } finally { file.closeSync(); }
}

keepOutOfBackups();
/** The app's own folder. No phone copies it into a backup or to another phone (src/native.ts). */
export const phoneStore: PlainStore = {
  get: (key) => Storage.getItemSync(key),
  set: (key, value) => Storage.setItemSync(key, value),
  clear() {
    Storage.clearSync();
    try { rewriteFile(); } catch { /* It needs room for a copy. On a full phone the entries are gone all the same. */ }
  },
};
