import { base64url, sha256 } from '@swm/shared/sha256';
import type { PlainStore, SecretStore } from './stores.ts';

/**
 * Who this phone is, without an account: one secret, and from it a different id for every room (login-backend.md §4a).
 * The id is what the room calls `cid`: host rights and bans hang on it, and two rooms cannot compare theirs. An account
 * can adopt the secret later. Neither the secret nor an id may ever appear in a log or an error text.
 */
export interface Identity {
  roomClientId(roomId: string): string;
  /** `false`: the phone could not keep or read the secret, so this identity ends with the app's process. */
  lasting: boolean;
}

const BYTES = 32;
const HEX = /^[0-9a-f]{64}$/;
/** Set once the secret is safe. Missing = first start: an iPhone may still hold the key of an app that was deleted. */
const INSTALLED = 'installed';
/** Starts in a row on which the key store could not be read. After this many it is broken for good, not just locked. */
const FAILED = 'identity-failed';
const GIVE_UP_AFTER = 5;

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => Uint8Array.from({ length: hex.length / 2 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));

function hmac(key: Uint8Array, text: string): Uint8Array {
  const message = new TextEncoder().encode(text);
  const pad = (byte: number) => Uint8Array.from({ length: 64 }, (_, i) => (key[i] ?? 0) ^ byte);
  const join = (a: Uint8Array, b: Uint8Array) => { const all = new Uint8Array(a.length + b.length); all.set(a); all.set(b, a.length); return all; };
  return sha256(join(pad(0x5c), sha256(join(pad(0x36), message))));
}

const identityFrom = (secret: Uint8Array, lasting: boolean): Identity => ({
  lasting,
  roomClientId: (roomId) => base64url(hmac(secret, `room:${roomId}`)).slice(0, 32),
});

function newSecret(random: (n: number) => Uint8Array): Uint8Array {
  const bytes = random(BYTES);
  if (bytes.length !== BYTES || new Set(bytes).size < 8) throw new Error('the phone gave no usable random numbers');
  return bytes;
}

const known = new WeakMap<SecretStore, Promise<Identity>>();

/** The phone's identity; made on the first start. One answer for as long as the app runs, however often it is asked. */
export function loadIdentity(secret: SecretStore, plain: PlainStore, random: (n: number) => Uint8Array): Promise<Identity> {
  const before = known.get(secret);
  if (before) return before;
  const next = load(secret, plain, random);
  known.set(secret, next);
  next.catch(() => known.delete(secret));
  return next;
}

async function load(secret: SecretStore, plain: PlainStore, random: (n: number) => Uint8Array): Promise<Identity> {
  // The app's own notes may fail too (a full phone). Nobody loses their identity over that.
  const noted = (key: string, otherwise: string | null) => { try { return plain.get(key); } catch { return otherwise; } };
  const note = (key: string, value: string) => { try { plain.set(key, value); } catch { /* The next start tries again. */ } };
  let kept: string | null = null;
  const failed = Number(noted(FAILED, null) ?? 0);
  try {
    if (noted(INSTALLED, 'unknown') === null) await secret.remove();
    kept = await secret.get();
  } catch {
    // Locked or broken for the moment. Writing a new secret now would take the old one's host rights away for good.
    if (failed + 1 < GIVE_UP_AFTER) {
      note(FAILED, String(failed + 1));
      return identityFrom(newSecret(random), false);
    }
  }
  if (failed) note(FAILED, '0');
  if (kept !== null && HEX.test(kept)) return identityFrom(fromHex(kept), true);
  const made = newSecret(random);
  try {
    await secret.set(toHex(made));
    plain.set(INSTALLED, '1');
    return identityFrom(made, true);
  } catch {
    return identityFrom(made, false);
  }
}

/**
 * "Delete my Moviemigo data", the phone's part. `lists`: what the running app still knows of it. Throws if the key store
 * kept the secret: then it is not done.
 */
export async function forgetPhone(secret: SecretStore, plain: PlainStore, lists: readonly { clear(): void }[] = []): Promise<void> {
  known.delete(secret);
  try {
    await secret.remove();
  } finally {
    plain.clear();
    for (const list of lists) list.clear();
  }
}
