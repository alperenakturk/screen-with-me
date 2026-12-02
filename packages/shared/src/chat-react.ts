import { CHAT_PAGE_SIZE, type ChatKV } from './chat-store.ts';
import type { ChatReact, ChatReacts } from './protocol.ts';

/**
 * Card CHAT1: emoji reactions on chat messages, kept only on the server. Each reacted message has `chatr:<id>` =
 * [kind, owner tags][] (kind = an emoji, or `s:<sticker id>` for a custom emoji; owner tag = the MSG1 salted tag of the
 * browser, never sent to clients); `chatrIds` lists them, oldest first. Clients get counts and whether they themselves
 * reacted (`me`). Only the newest `CHAT_REACT_MESSAGES_MAX` reacted messages keep their reactions; the room's newest
 * two chat pages can get new ones (the server checks).
 */
export const CHAT_REACT_INDEX = 'chatrIds';
export const chatReactKey = (id: string) => `chatr:${id}`;
/** Different emojis on one message. */
export const CHAT_REACT_KINDS_MAX = 8;
/** People per emoji on one message (a room holds at most 50 at a time). */
export const CHAT_REACT_PEOPLE_MAX = 100;
export const CHAT_REACT_MESSAGES_MAX = CHAT_PAGE_SIZE * 2;

/** The kind of a reaction: the emoji itself, or `s:` + a custom emoji's id. */
export const reactKind = (r: { emoji?: string; sticker?: string }): string => (r.sticker !== undefined ? `s:${r.sticker}` : r.emoji ?? '');

type Entry = [kind: string, tags: string[]][];

export class ChatReactStore {
  private map = new Map<string, Entry>();

  constructor(private readonly kv: ChatKV) {}

  async load(): Promise<void> {
    const ids = (await this.kv.get<string[]>(CHAT_REACT_INDEX)) ?? [];
    const loaded = await Promise.all(ids.map(async (id) => [id, (await this.kv.get<Entry>(chatReactKey(id))) ?? []] as const));
    this.map = new Map(loaded.filter(([, e]) => e.length));
  }

  /**
   * Adds my reaction of this kind, or takes it away when I already gave it. False when nothing changed (the message
   * has the most kinds already, or this kind the most people).
   */
  async toggle(id: string, kind: string, tag: string): Promise<boolean> {
    const entry: Entry = (this.map.get(id) ?? []).map(([k, tags]) => [k, [...tags]]);
    const at = entry.findIndex(([k]) => k === kind);
    if (at >= 0) {
      const tags = entry[at]![1];
      const mine = tags.indexOf(tag);
      if (mine >= 0) tags.splice(mine, 1);
      else if (tags.length >= CHAT_REACT_PEOPLE_MAX) return false;
      else tags.push(tag);
      if (!tags.length) entry.splice(at, 1);
    } else {
      if (entry.length >= CHAT_REACT_KINDS_MAX) return false;
      entry.push([kind, [tag]]);
    }
    const isNew = !this.map.has(id);
    if (entry.length) {
      this.map.delete(id);
      this.map.set(id, entry);
      await this.kv.put(chatReactKey(id), entry);
    } else {
      this.map.delete(id);
      await this.kv.delete([chatReactKey(id)]);
    }
    const drop: string[] = [];
    while (this.map.size > CHAT_REACT_MESSAGES_MAX) {
      const oldest = this.map.keys().next().value!;
      this.map.delete(oldest);
      drop.push(chatReactKey(oldest));
    }
    if (drop.length) await this.kv.delete(drop);
    if (isNew || !entry.length || drop.length) await this.kv.put(CHAT_REACT_INDEX, [...this.map.keys()]);
    return true;
  }

  /** What one person sees of a message: counts, in the order they were first given, and `me` on mine. */
  view(id: string, tag: string | null): ChatReacts {
    const r: ChatReact[] = (this.map.get(id) ?? []).map(([k, tags]) => (tag && tags.includes(tag) ? { k, n: tags.length, me: true } : { k, n: tags.length }));
    return { id, r };
  }

  /** The views of the given messages that have reactions (for a joiner, or an older page). */
  views(ids: readonly string[], tag: string | null): ChatReacts[] {
    return ids.filter((id) => this.map.has(id)).map((id) => this.view(id, tag));
  }

  has(id: string): boolean {
    return this.map.has(id);
  }

  /** A deleted message loses its reactions. */
  async forget(id: string): Promise<void> {
    if (!this.map.delete(id)) return;
    await this.kv.delete([chatReactKey(id)]);
    await this.kv.put(CHAT_REACT_INDEX, [...this.map.keys()]);
  }

  /** A sticker left the room: its reactions go too. Returns the messages that changed. */
  async dropKind(kind: string): Promise<string[]> {
    const changed: string[] = [];
    for (const [id, entry] of [...this.map]) {
      const next = entry.filter(([k]) => k !== kind);
      if (next.length === entry.length) continue;
      changed.push(id);
      if (next.length) {
        this.map.set(id, next);
        await this.kv.put(chatReactKey(id), next);
      } else {
        this.map.delete(id);
        await this.kv.delete([chatReactKey(id)]);
      }
    }
    if (changed.length) await this.kv.put(CHAT_REACT_INDEX, [...this.map.keys()]);
    return changed;
  }

  reset(): void {
    this.map.clear();
  }
}
