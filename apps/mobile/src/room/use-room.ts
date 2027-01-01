import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import type { Media } from '@swm/shared/protocol';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { chimeOf } from '../core/chimes.ts';
import type { LiveState } from '../core/live.ts';
import { films, playableOf } from '../core/playable.ts';
import type { RoomSession } from '../core/room-session.ts';
import type { RoomState } from '../core/room-store.ts';
import type { VoiceState } from '../core/voice.ts';
import { chime } from '../phone.ts';
import { countOf, nextLook, type Count } from './count.ts';
import { JUMP_MS, jumpOf, type Jump } from '@swm/shared/jump';
import { whoActed } from './people.ts';

/** So long the line may be gone before it is worth a word. */
const LOST_MS = 2000;
/** Coming in takes longer than coming back. */
const COMING_MS = 5000;
/** So long the light stays on whoever wrote, reacted or steered (owner, 27 Dec 2026). */
const LIGHT_MS = 3000;
const TOAST_MS = 3500;
export const REACTION_MS = 2200;
export type Reaction = RoomState['reactions'][number];

/** Voice of this room; `null` where this phone has none. */
export const useVoice = ({ voice }: RoomSession): VoiceState | null => useSyncExternalStore(voice?.subscribe ?? never, voice?.get ?? nothing);
/** The same for shared screens. */
export const useLive = ({ live }: RoomSession): LiveState | null => useSyncExternalStore(live?.subscribe ?? never, live?.get ?? nothing);
const never = () => () => {};
const nothing = () => null;

export const useRoom = (session: RoomSession): RoomState => useSyncExternalStore(session.store.subscribe, session.store.get);

/** The place a file comes from, while this phone waits for a yes to it. */
export const useAsks = (media: Media | null | undefined): string | null => useSyncExternalStore(films.subscribe, () => films.waits(playableOf(media) && media));

/** Tells the room when the phone is locked or shows another app. The iPhone's "inactive" (control centre, a call coming in) still counts as here. */
export function useAway(session: RoomSession): boolean {
  const [here, setHere] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    // The phone may have built the screens anew while the app was out of sight: nobody told this one of the way back.
    session.away(AppState.currentState === 'background');
    const watching = AppState.addEventListener('change', (next) => {
      if (next !== 'background' && next !== 'active') return;
      setHere(next === 'active');
      session.away(next === 'background');
    });
    return () => watching.remove();
  }, [session]);
  return here;
}

/** The screen does not go dark while the room's video plays; after a pause it may again. */
export function useAwake(playing: boolean): void {
  useEffect(() => {
    if (!playing) return;
    const tag = 'film';
    // The phone may say no for a moment (its window is just going away); then it keeps its own time.
    activateKeepAwakeAsync(tag).catch(() => undefined);
    return () => { void deactivateKeepAwake(tag).catch(() => undefined); };
  }, [playing]);
}

export function useLost(state: RoomState, here: boolean): boolean {
  const off = here && state.place !== 'ended' && state.link !== 'open';
  const wait = state.place === 'in' ? LOST_MS : COMING_MS;
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (!off) return;
    const timer = setTimeout(() => setLost(true), wait);
    return () => { clearTimeout(timer); setLost(false); };
  }, [off, wait]);
  return off && lost;
}

/** The id of whoever did something last, for a few seconds. */
export function useLight(session: RoomSession): string | null {
  const [lit, setLit] = useState<string | null>(null);
  useEffect(() => {
    let before = session.store.get();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = session.store.subscribe(() => {
      const after = session.store.get();
      const who = whoActed(before, after);
      before = after;
      if (!who) return;
      setLit(who);
      clearTimeout(timer);
      timer = setTimeout(() => setLit(null), LIGHT_MS);
    });
    return () => { stop(); clearTimeout(timer); };
  }, [session]);
  return lit;
}

/** The jump whose way back is offered right now. */
export function useJump(session: RoomSession): Jump | null {
  const [jump, setJump] = useState<Jump | null>(null);
  useEffect(() => {
    let was = session.store.get();
    let open: Jump | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const put = (next: Jump | null) => {
      clearTimeout(timer);
      open = next;
      setJump(next?.small ? null : next);
      if (next) timer = setTimeout(() => put(null), JUMP_MS);
    };
    const stop = session.store.subscribe(() => {
      const is = session.store.get();
      const next = jumpOf(was, is, open, Date.now() + session.facts().offset);
      // Another video has no way back into the old one.
      const moved = is.playback?.item?.id !== was.playback?.item?.id;
      was = is;
      if (next !== undefined) put(next); else if (moved && open) put(null);
    });
    return () => { stop(); clearTimeout(timer); };
  }, [session]);
  return jump;
}

/** What happens in the room, as a small sound (card APP21). */
export function useChimes(session: RoomSession): void {
  useEffect(() => {
    let was = session.store.get();
    return session.store.subscribe(() => {
      const is = session.store.get();
      const what = chimeOf(was, is, Date.now() + session.facts().offset);
      was = is;
      if (what) chime(what);
    });
  }, [session]);
}

/** The newest reaction of each sender, for as long as it is to be seen. */
export function useReactions(session: RoomSession): ReadonlyMap<string, Reaction> {
  const [shown, setShown] = useState<ReadonlyMap<string, Reaction>>(new Map());
  useEffect(() => {
    let last = session.store.get().reactions.at(-1)?.key ?? 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const stop = session.store.subscribe(() => {
      const fresh = session.store.get().reactions.filter((r) => r.key > last);
      if (fresh.length === 0) return;
      last = fresh.at(-1)!.key;
      setShown((before) => new Map([...before, ...fresh.map((r) => [r.by, r] as const)]));
      const timer = setTimeout(() => {
        timers.delete(timer);
        setShown((before) => new Map([...before].filter(([, r]) => !fresh.includes(r))));
      }, REACTION_MS);
      timers.add(timer);
    });
    return () => { stop(); for (const timer of timers) clearTimeout(timer); };
  }, [session]);
  return shown;
}

/** One short sentence that goes by itself. */
export function useToast(): [string | null, (words: string) => void] {
  const [words, setWords] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = useCallback((next: string) => {
    clearTimeout(timer.current);
    setWords(next);
    timer.current = setTimeout(() => setWords(null), TOAST_MS);
  }, []);
  return [words, say];
}

/** 3-2-1 on the room's clock, drawn anew only when it changes. */
export function useCount(session: RoomSession, state: RoomState): Count | null {
  const { playback, members } = state;
  const [looks, look] = useState(0);
  const roomNow = () => {
    const { offset, rtt } = session.facts();
    return rtt === null ? null : Date.now() + offset;
  };
  const count = state.settings.countdown === false ? null : countOf(playback, members, roomNow());
  useEffect(() => {
    const now = roomNow();
    const wait = count === null && now !== null ? null : nextLook(playback, now);
    if (wait === null) return;
    const timer = setTimeout(() => look((n) => n + 1), wait + 5);
    return () => clearTimeout(timer);
    // `looks` too: the room's clock can move between two looks (the first pings), and then nothing has changed yet.
  }, [session, playback, count, looks]);
  return count;
}

/** `now` once a second, for a time that runs on the screen. */
export function useSecond(running: boolean): void {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
}
