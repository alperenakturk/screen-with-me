import { getRandomValues } from 'expo-crypto';

/** React Native has no `crypto`; the shared code makes room ids with it. Imported before everything else (_layout.tsx). */
const global = globalThis as { crypto?: { getRandomValues?: unknown } };
if (typeof global.crypto?.getRandomValues !== 'function') global.crypto = { ...global.crypto, getRandomValues };
