import { describe, expect, it } from 'vitest';
import { CHAT_REACT_KINDS_MAX, CHAT_REACT_MESSAGES_MAX, ChatReactStore, chatReactKey, reactKind } from './chat-react.ts';
import type { ChatKV } from './chat-store.ts';

function kv(): ChatKV & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return {
    data,
    get: async <T>(key: string) => structuredClone(data.get(key)) as T | undefined,
    put: async (key, value) => void data.set(key, structuredClone(value)),
    delete: async (keys) => keys.forEach((k) => data.delete(k)),
  };
}

describe('ChatReactStore', () => {
  it('toggles, counts per person and marks mine', async () => {
    const store = new ChatReactStore(kv());
    expect(await store.toggle('m1', '😂', 'a')).toBe(true);
    await store.toggle('m1', '😂', 'b');
    await store.toggle('m1', 's:abc', 'a');
    expect(store.view('m1', 'a')).toEqual({ id: 'm1', r: [{ k: '😂', n: 2, me: true }, { k: 's:abc', n: 1, me: true }] });
    expect(store.view('m1', 'b').r).toEqual([{ k: '😂', n: 2, me: true }, { k: 's:abc', n: 1 }]);
    await store.toggle('m1', '😂', 'a');
    expect(store.view('m1', null).r).toEqual([{ k: '😂', n: 1 }, { k: 's:abc', n: 1 }]);
  });
  it('survives a reload and forgets emptied messages', async () => {
    const storage = kv();
    const store = new ChatReactStore(storage);
    await store.toggle('m1', '👍', 'a');
    await store.toggle('m2', '👍', 'a');
    await store.toggle('m2', '👍', 'a');
    const again = new ChatReactStore(storage);
    await again.load();
    expect(again.has('m1')).toBe(true);
    expect(again.has('m2')).toBe(false);
    expect(storage.data.has(chatReactKey('m2'))).toBe(false);
  });
  it('caps kinds per message and the messages kept', async () => {
    const storage = kv();
    const store = new ChatReactStore(storage);
    for (let i = 0; i < CHAT_REACT_KINDS_MAX; i++) expect(await store.toggle('m', `e${i}`, 'a')).toBe(true);
    expect(await store.toggle('m', 'extra', 'a')).toBe(false);
    for (let i = 0; i < CHAT_REACT_MESSAGES_MAX; i++) await store.toggle(`x${i}`, '👍', 'a');
    expect(store.has('m')).toBe(false);
    expect(storage.data.has(chatReactKey('m'))).toBe(false);
    expect((storage.data.get('chatrIds') as string[]).length).toBe(CHAT_REACT_MESSAGES_MAX);
  });
  it('forgets a deleted message and a removed sticker', async () => {
    const store = new ChatReactStore(kv());
    await store.toggle('m1', 's:x', 'a');
    await store.toggle('m1', '👍', 'a');
    await store.toggle('m2', 's:x', 'a');
    expect(await store.dropKind('s:x')).toEqual(['m1', 'm2']);
    expect(store.view('m1', 'a').r).toEqual([{ k: '👍', n: 1, me: true }]);
    expect(store.has('m2')).toBe(false);
    await store.forget('m1');
    expect(store.views(['m1', 'm2'], 'a')).toEqual([]);
  });
  it('names kinds', () => {
    expect(reactKind({ emoji: '😂' })).toBe('😂');
    expect(reactKind({ sticker: 'abc' })).toBe('s:abc');
  });
});
