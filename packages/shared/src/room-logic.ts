// Odanın kuralları: bir komut geldiğinde oynatma durumu ve sıra nasıl değişir?
// Saf fonksiyonlar; sunucu bunları çağırır, testler de doğrudan dener.

import {
  QUEUE_MAX_LENGTH,
  expectedPosition,
  waitPausePosition,
  type ClientMessage,
  type ErrorCode,
  type HoldWhy,
  type PlaybackAction,
  type PlaybackState,
  type QueueItem,
} from './protocol.ts';

/** İstemcinin "şu anda yaptım" dediği zamana en fazla bu kadar geçmişe kadar güvenilir. */
export const MAX_CLIENT_LAG_MS = 2000;

export interface RoomData {
  state: PlaybackState;
  queue: QueueItem[];
}

/** Sunucunun uyguladığı komutlar. `load`/`enqueue` için sunucu, medyadan bir QueueItem hazırlar. */
export type RoomAction =
  | { t: 'load'; item: QueueItem }
  | { t: 'enqueue'; item: QueueItem }
  | Extract<ClientMessage, { t: 'dequeue' | 'move' | 'jump' | 'next' | 'play' | 'pause' | 'seek' | 'rate' }>
  /** Bir öncekine dön: `item` sunucunun hatırladığı son oynayan; şu an oynayan sıranın başına girer. */
  | { t: 'prev'; from: string; item: QueueItem }
  /** Card APP16: a pause with a reason; `by` is the name the server knows. */
  | { t: 'hold'; why: HoldWhy; by: string; pk?: string }
  /** Card APP16: on from the same second, `lead` ms from now for everybody (the "3-2-1"). */
  | { t: 'go'; lead: number }
  /** Döngü: biten video başa sarıp yeniden oynar. */
  | { t: 'restart'; from: string }
  /** Card MUS3: a pasted song list's items (still to find) at the end of the queue, as many as fit. */
  | { t: 'songs'; items: QueueItem[] };

/** Card MUS3: a song from a pasted list that is not found on YouTube yet: it waits in the queue and never plays. */
export function toFind(item: QueueItem | null | undefined): boolean {
  return item?.media.kind === 'song';
}

/** Card MUS3: puts a changed copy of an item (found, or its search state) where it is now: playing or queued. */
export function replaceItem(data: RoomData, item: QueueItem): RoomData | null {
  const playing = data.state.item?.id === item.id;
  const queued = data.queue.some((q) => q.id === item.id);
  if (!playing && !queued) return null;
  return {
    state: playing ? { ...data.state, item } : data.state,
    queue: queued ? data.queue.map((q) => (q.id === item.id ? item : q)) : data.queue,
  };
}

export interface RoomUpdate {
  data: RoomData;
  /** Oynatma durumu değiştiyse yayınlanacak eylem; değişmediyse null. */
  stateAction: PlaybackAction | null;
  /** Sıra değişti mi? */
  queueChanged: boolean;
  /** Son hareketlerde gösterilecek sıra değişikliği. */
  change: { kind: 'add' | 'remove' | 'move'; item: QueueItem } | null;
  error: ErrorCode | null;
  /**
   * Card QA6 (1): the queue ran out at the end of a video (`next` with nothing after it): the room stops on the last
   * frame by itself. Nobody pressed pause, so the server tells it as the room's own move (`ended` on the state).
   */
  queueEnded?: true;
}

/** Sonradan bulunan başlığı, öğe hâlâ oynuyorsa ya da sıradaysa yerine yazar. Bulamazsa null. */
export function setItemTitle(data: RoomData, itemId: string, title: string, at?: number): RoomData | null {
  const named = (item: QueueItem): QueueItem => (item.id === itemId ? { ...item, title, ...(at === undefined ? {} : { titleAt: at }) } : item);
  const playing = data.state.item?.id === itemId;
  const queued = data.queue.some((q) => q.id === itemId);
  if (!playing && !queued) return null;
  return {
    state: playing && data.state.item ? { ...data.state, item: named(data.state.item) } : data.state,
    queue: queued ? data.queue.map(named) : data.queue,
  };
}

/**
 * YouTube's Developer Policies let us keep data from YouTube (here: video titles) at most 30 days (card Y2). A stored
 * YouTube title without a lookup time, or older than this, is dropped; the room looks it up again when the item is in
 * use, and meanwhile the page shows its neutral fallback.
 */
export const TITLE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Is this item's title from YouTube and too old (or of unknown age) to keep? */
export function staleTitle(item: QueueItem, now: number): boolean {
  return item.media.kind === 'youtube' && item.title !== null && (item.titleAt === undefined || now - item.titleAt > TITLE_MAX_AGE_MS);
}

/** The item without a stale YouTube title (the same object when nothing changes). */
export function freshItem(item: QueueItem, now: number): QueueItem {
  if (!staleTitle(item, now)) return item;
  const { titleAt: _old, ...rest } = item;
  return { ...rest, title: null };
}

/** The room without stale YouTube titles (the same object when nothing changes). */
export function freshRoom(data: RoomData, now: number): RoomData {
  const item = data.state.item ? freshItem(data.state.item, now) : null;
  const queue = data.queue.map((q) => freshItem(q, now));
  if (item === data.state.item && queue.every((q, i) => q === data.queue[i])) return data;
  return { state: item === data.state.item ? data.state : { ...data.state, item }, queue };
}

export function initialRoom(now: number): RoomData {
  return { state: { item: null, paused: true, position: 0, rate: 1, updatedAt: now }, queue: [] };
}

function unchanged(data: RoomData, error: ErrorCode | null = null): RoomUpdate {
  return { data, stateAction: null, queueChanged: false, change: null, error };
}

/** Yeni bir videoyu baştan, oynayarak başlatır. Hız korunur. */
function start(state: PlaybackState, item: QueueItem, now: number): PlaybackState {
  return { item, paused: false, position: 0, rate: state.rate, updatedAt: now };
}

/** The state without its reason to stand still (card APP16). */
export function noHold(state: PlaybackState): PlaybackState {
  if (!state.hold) return state;
  const { hold: _hold, ...rest } = state;
  return rest;
}

export function applyRoomAction(data: RoomData, action: RoomAction, now: number): RoomUpdate {
  const { state, queue } = data;

  switch (action.t) {
    case 'load':
      return { ...unchanged({ state: start(state, action.item, now), queue }), stateAction: 'load' };

    case 'songs': {
      const items = action.items.slice(0, Math.max(0, QUEUE_MAX_LENGTH - queue.length));
      if (!items.length) return unchanged(data, 'queue_full');
      return { ...unchanged({ state, queue: [...queue, ...items] }), queueChanged: true, change: { kind: 'add', item: items[0]! } };
    }

    case 'enqueue': {
      if (state.item === null && !toFind(action.item)) {
        return { ...unchanged({ state: start(state, action.item, now), queue }), stateAction: 'load' };
      }
      if (queue.length >= QUEUE_MAX_LENGTH) return unchanged(data, 'queue_full');
      return {
        ...unchanged({ state, queue: [...queue, action.item] }),
        queueChanged: true,
        change: { kind: 'add', item: action.item },
      };
    }

    case 'dequeue': {
      const item = queue.find((q) => q.id === action.id);
      if (!item) return unchanged(data);
      return {
        ...unchanged({ state, queue: queue.filter((q) => q !== item) }),
        queueChanged: true,
        change: { kind: 'remove', item },
      };
    }

    case 'move': {
      const from = queue.findIndex((q) => q.id === action.id);
      const to = Math.min(action.to, queue.length - 1);
      if (from === -1 || from === to) return unchanged(data);
      const next = [...queue];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return { ...unchanged({ state, queue: next }), queueChanged: true, change: { kind: 'move', item: item! } };
    }

    case 'jump': {
      const item = queue.find((q) => q.id === action.id);
      if (!item || toFind(item)) return unchanged(data);
      return {
        data: { state: start(state, item, now), queue: queue.filter((q) => q !== item) },
        stateAction: 'load',
        queueChanged: true,
        change: null,
        error: null,
      };
    }

    case 'next': {
      // Herkesin oynatıcısı video bitince "sıradaki" der; sadece ilki uygulanır.
      if (state.item?.id !== action.from) return unchanged(data);
      // Card MUS3: a song still to find never plays: the first item that can play goes; the songs stay in the queue.
      const item = queue.find((q) => !toFind(q));
      const rest = queue.filter((q) => q !== item);
      if (!item || (action.past && action.hold)) {
        // Card ROOM-IDLE: the room's place is long past this item's end (left playing for hours): the room empties (and
        // with "auto next" off keeps its queue for someone to start).
        if (action.past) return { data: { state: { item: null, paused: true, position: 0, rate: state.rate, updatedAt: now }, queue }, stateAction: 'next', queueChanged: false, change: null, error: null };
        // Sıra bitti: son konumda dur.
        if (state.paused) return unchanged(data);
        return {
          ...unchanged({ state: { ...state, paused: true, position: expectedPosition(state, now), updatedAt: now }, queue }),
          stateAction: 'pause',
          queueEnded: true,
        };
      }
      return {
        data: { state: start(state, item, now), queue: rest },
        stateAction: 'next',
        queueChanged: true,
        change: null,
        error: null,
      };
    }

    case 'prev': {
      if (state.item?.id !== action.from) return unchanged(data);
      // Sıra doluysa şu anki geri giremez (yine de bir öncekine dönülür).
      const back = queue.length < QUEUE_MAX_LENGTH ? [state.item, ...queue] : queue;
      return {
        data: { state: start(state, action.item, now), queue: back },
        stateAction: 'load',
        queueChanged: back !== queue,
        change: null,
        error: null,
      };
    }

    case 'restart': {
      // Herkesin oynatıcısı "bitti" der; sadece ilki uygulanır: yeniden başlamış (başa yakın) video bir daha sarılmaz.
      if (state.item?.id !== action.from || expectedPosition(state, now) < 2) return unchanged(data);
      return { ...unchanged({ state: start(state, state.item, now), queue }), stateAction: 'seek' };
    }

    case 'hold':
      if (state.item === null) return unchanged(data);
      return {
        ...unchanged({ state: { ...state, paused: true, position: state.paused ? state.position : waitPausePosition(state, now), updatedAt: now, hold: { why: action.why, by: action.by, ...(action.pk ? { pk: action.pk } : {}) } }, queue }),
        stateAction: 'pause',
      };

    case 'go': {
      if (state.item === null || !state.paused) return unchanged(data);
      return { ...unchanged({ state: { ...noHold(state), paused: false, updatedAt: now + action.lead }, queue }), stateAction: 'play' };
    }

    case 'play':
    case 'pause':
    case 'seek':
    case 'rate': {
      if (state.item === null) return unchanged(data);
      // İstemci, komutu verdiği anın sunucu saatini (`at`) yollar; ağ gecikmesi
      // kadar geride kalmamak için o an kullanılır. Saçma değerlere karşı sınırlanır.
      const at = Math.min(now, Math.max(now - MAX_CLIENT_LAG_MS, action.at));
      const base: PlaybackState = { ...state, position: action.position, updatedAt: at };
      const next =
        action.t === 'play'
          ? { ...noHold(base), paused: false }
          : action.t === 'pause'
            ? { ...base, paused: true }
            : action.t === 'rate'
              ? { ...base, rate: action.rate }
              : base;
      return { ...unchanged({ state: next, queue }), stateAction: action.t };
    }
  }
}
