import { createHmac, randomBytes } from 'node:crypto';
import { CLIENT_ID } from '@swm/shared/protocol';
import { describe, expect, it, vi } from 'vitest';
import { forgetPhone, loadIdentity } from './identity.ts';
import type { PlainStore, SecretStore } from './stores.ts';

const plainStore = (start: Record<string, string> = {}) => {
  const data = new Map(Object.entries(start));
  return { data, get: (key) => data.get(key) ?? null, set: (key, value) => void data.set(key, value), clear: () => data.clear() } satisfies PlainStore & { data: Map<string, string> };
};
const secretStore = (value: string | null = null) => {
  const store = { value, get: vi.fn(async () => store.value), set: vi.fn(async (next: string) => { store.value = next; }), remove: vi.fn(async () => { store.value = null; }) };
  return store satisfies SecretStore;
};
/** The app was closed and opened again: the same phone, a new process. */
const start = (secret: SecretStore, plain: PlainStore, from = random) => loadIdentity({ ...secret }, plain, from);
const random = (n: number) => new Uint8Array(randomBytes(n));
const KEY = '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';
const expected = (key: string, room: string) => createHmac('sha256', Buffer.from(key, 'hex')).update(`room:${room}`).digest('base64url').slice(0, 32);

describe('identity', () => {
  it('gives each room its own id, made from the secret as written down in login-backend.md §4a', async () => {
    const me = await loadIdentity(secretStore(KEY), plainStore({ installed: '1' }), random);
    expect(me.lasting).toBe(true);
    expect(me.roomClientId('friday-crew')).toBe(expected(KEY, 'friday-crew'));
    expect(me.roomClientId('friday-crew')).toMatch(CLIENT_ID);
    expect(me.roomClientId('friday-crew')).not.toBe(me.roomClientId('friday-crew2'));
  });

  it('is the same person after a restart', async () => {
    const [secret, plain] = [secretStore(), plainStore()];
    const first = (await start(secret, plain)).roomClientId('a1b2c3d4');
    expect((await start(secret, plain)).roomClientId('a1b2c3d4')).toBe(first);
    expect(secret.set).toHaveBeenCalledTimes(1);
  });

  it('forgets the key an iPhone kept from an app that was deleted', async () => {
    const [secret, plain] = [secretStore(KEY), plainStore()];
    const me = await loadIdentity(secret, plain, random);
    expect(me.roomClientId('a1b2c3d4')).not.toBe(expected(KEY, 'a1b2c3d4'));
    expect(secret.value).not.toBe(KEY);
    expect(me.lasting).toBe(true);
  });

  it('a key store that cannot be read: works for now and changes nothing, so host rights are back next time', async () => {
    const [secret, plain] = [secretStore(KEY), plainStore({ installed: '1' })];
    secret.get.mockRejectedValueOnce(new Error('locked'));
    const now = await loadIdentity(secret, plain, random);
    expect(now.lasting).toBe(false);
    expect(now.roomClientId('a1b2c3d4')).toMatch(CLIENT_ID);
    expect(secret.set).not.toHaveBeenCalled();
    expect(secret.remove).not.toHaveBeenCalled();
    expect((await start(secret, plain)).roomClientId('a1b2c3d4')).toBe(expected(KEY, 'a1b2c3d4'));
  });

  it('a key store that stays broken: after five starts in a row the phone gets a new lasting identity', async () => {
    const [secret, plain] = [secretStore(KEY), plainStore({ installed: '1' })];
    const next = async (broken: boolean) => { if (broken) secret.get.mockRejectedValueOnce(new Error('cannot decrypt')); return (await start(secret, plain)).lasting; };
    for (let i = 0; i < 4; i++) expect(await next(true)).toBe(false);
    expect(await next(false), 'one good start begins the count again').toBe(true);
    for (let i = 0; i < 4; i++) expect(await next(true)).toBe(false);
    expect(secret.value).toBe(KEY);
    expect(await next(true)).toBe(true);
    expect(secret.value).not.toBe(KEY);
  });

  it('a key store that cannot be written: works for now, and the next start tries again', async () => {
    const [secret, plain] = [secretStore(), plainStore()];
    secret.set.mockRejectedValueOnce(new Error('full'));
    expect((await loadIdentity(secret, plain, random)).lasting).toBe(false);
    expect(plain.data.size).toBe(0);
    expect((await start(secret, plain)).lasting).toBe(true);
  });

  it('a key store that cannot be read: however often the app asks, it is one person and one start', async () => {
    const [secret, plain] = [secretStore(KEY), plainStore({ installed: '1' })];
    secret.get.mockRejectedValue(new Error('locked'));
    const ids = new Set<string>();
    for (let i = 0; i < 8; i++) ids.add((await loadIdentity(secret, plain, random)).roomClientId('a1b2c3d4'));
    expect(ids.size).toBe(1);
    expect(secret.value).toBe(KEY);
  });

  it('a full phone: the own notes cannot be written or read, the identity is there all the same', async () => {
    const secret = secretStore(KEY);
    const noted = plainStore({ installed: '1', 'identity-failed': '1' });
    const full = { ...noted, set: () => { throw new Error('disk full'); } };
    expect((await start(secret, full)).roomClientId('a1b2c3d4')).toBe(expected(KEY, 'a1b2c3d4'));
    secret.get.mockRejectedValueOnce(new Error('locked'));
    expect((await start(secret, full)).lasting).toBe(false);
    const broken = { ...full, get: () => { throw new Error('broken'); } };
    expect((await start(secret, broken)).roomClientId('a1b2c3d4')).toBe(expected(KEY, 'a1b2c3d4'));
    expect(secret.remove, 'without its notes the app does not throw the key away').not.toHaveBeenCalled();
  });

  it('a failed attempt is not remembered', async () => {
    const [secret, plain] = [secretStore(), plainStore()];
    await expect(loadIdentity(secret, plain, () => new Uint8Array(32))).rejects.toThrow();
    expect((await loadIdentity(secret, plain, random)).lasting).toBe(true);
  });

  it('a broken key counts as none', async () => {
    for (const broken of ['', 'abc', KEY.slice(2), `${KEY}00`, KEY.replace('0a', 'zz')]) {
      const secret = secretStore(broken);
      const me = await loadIdentity(secret, plainStore({ installed: '1' }), random);
      expect(me.lasting).toBe(true);
      expect(secret.value).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('two calls at the same moment make one person', async () => {
    const [secret, plain] = [secretStore(), plainStore()];
    const [a, b] = await Promise.all([loadIdentity(secret, plain, random), loadIdentity(secret, plain, random)]);
    expect(a.roomClientId('a1b2c3d4')).toBe(b.roomClientId('a1b2c3d4'));
    expect(secret.set).toHaveBeenCalledTimes(1);
  });

  it('never makes an identity from bad randomness', async () => {
    await expect(loadIdentity(secretStore(), plainStore(), () => new Uint8Array(32))).rejects.toThrow();
    await expect(loadIdentity(secretStore(), plainStore(), () => new Uint8Array(8).fill(3))).rejects.toThrow();
  });

  it('forgetting empties the phone: the next start is a new person', async () => {
    const [secret, plain] = [secretStore(KEY), plainStore({ installed: '1', rooms: '["friday-crew"]' })];
    await forgetPhone(secret, plain);
    expect(secret.value).toBeNull();
    expect(plain.data.size).toBe(0);
    expect((await loadIdentity(secret, plain, random)).roomClientId('a1b2c3d4')).not.toBe(expected(KEY, 'a1b2c3d4'));
  });

  it('forgetting still empties the rest when the key store fails, and says so', async () => {
    const [secret, plain] = [secretStore(KEY), plainStore({ installed: '1', rooms: '[]' })];
    secret.remove.mockRejectedValueOnce(new Error('locked'));
    const lists = [{ clear: vi.fn() }, { clear: vi.fn() }];
    await expect(forgetPhone(secret, plain, lists)).rejects.toThrow('locked');
    expect(plain.data.size).toBe(0);
    // What stays in memory would write itself back with the next room.
    for (const list of lists) expect(list.clear).toHaveBeenCalledTimes(1);
  });
});
