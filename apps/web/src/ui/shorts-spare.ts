import type { PlayerAdapter } from '@swm/shared/player';

/**
 * Card VS2: the next Short waits in a second YouTube player, already cued (computer, Shorts view; a lazy chunk loaded
 * with the view). YouTube has fetched its details and the player is built, so a move only waits for its first seconds
 * to load. The spare never plays (YouTube's rules: nothing plays before it is visible) and is hidden (`.slot.spare`,
 * room.css); a move swaps the two players and the old one becomes the spare for the Short after.
 * See docs/internal/research/start-speed.md.
 */
export interface ShortsSpareDeps {
  /** `#player`: the spare's slot goes in here, behind the playing one. */
  playerEl: HTMLElement;
  /** The YouTube id of the Short the room plays next, or null when no spare is wanted now (not the Shorts view…). */
  nextId: () => string | null;
  /** The room's player now, and the number of the video it plays (a new video, a new number). */
  player: () => PlayerAdapter | null;
  token: () => number;
  /** The YouTube wrapper chunk (null when it failed to load). */
  youtube: () => Promise<typeof import('../players/youtube.ts') | null>;
  /** A player's error: the room shows it when that player is the playing one (the spare's own errors drop it). */
  onError: (player: PlayerAdapter, code: number) => void;
}

export function createShortsSpare(deps: ShortsSpareDeps) {
  let spare: { player: PlayerAdapter | null; slot: HTMLElement; id: string | null } | null = null;
  let token = 0;
  const stats = { built: 0, cued: 0, used: 0, missed: 0 };

  function hide(slot: HTMLElement, hidden: boolean): void {
    slot.classList.toggle('spare', hidden);
    slot.inert = hidden;
    if (hidden) slot.setAttribute('aria-hidden', 'true');
    else slot.removeAttribute('aria-hidden');
  }

  function drop(): void {
    token++;
    if (!spare) return;
    spare.player?.destroy();
    spare.slot.remove();
    spare = null;
  }

  /**
   * The playing video moves (it plays and is past its first 0.2 s): its start no longer needs the whole line. Not the
   * sync engine's "started", which comes up to a second late (a quick swiper moves every ~2 s).
   */
  function moving(): boolean {
    const player = deps.player();
    return !!player && !player.isPaused() && player.getTime() > 0.2;
  }

  /** Cue the next Short in the spare (built on first use), or drop the spare when nothing fits. */
  function prepare(): void {
    const id = deps.nextId();
    if (id === null) return drop();
    // Not while the playing Short is still loading: `afterStart` comes back for it.
    if (!moving()) return;
    if (spare?.id === id) return;
    if (spare?.player) {
      // The old player (after a swap) or a spare whose Short is no longer next: cue the new one.
      spare.id = id;
      stats.cued++;
      void spare.player.load?.(id);
      return;
    }
    if (spare) {
      // Still being built: it cues what is next once it is ready.
      spare.id = id;
      return;
    }
    const mine = ++token;
    const slot = document.createElement('div');
    slot.className = 'slot';
    hide(slot, true);
    deps.playerEl.append(slot);
    spare = { player: null, slot, id };
    void (async () => {
      const youtube = await deps.youtube();
      if (!youtube || mine !== token) return;
      let made: PlayerAdapter | null = null;
      // A spare that cannot load its Short is dropped; once it plays as the room's player it reports like any other.
      const onError = (code: number) => {
        if (!made) return;
        if (spare?.player === made) drop();
        else deps.onError(made, code);
      };
      try {
        await youtube.loadYouTubeApi();
        made = await youtube.createYouTubePlayer(slot, id, onError);
      } catch {
        if (mine === token) drop();
        return;
      }
      if (mine !== token || spare?.slot !== slot) return made.destroy();
      spare.player = made;
      stats.built++;
      // The queue moved on while it was built: cue what is next now.
      if (spare.id !== id) {
        const want = spare.id;
        spare.id = null;
        if (want !== null) prepare();
      }
    })();
  }

  /**
   * The room moves to the Short `id`: when the spare holds it, the two players swap (the spare's slot shows, the old
   * one hides, is paused and becomes the spare, cued later by `prepare`). Returns the player to attach, or null.
   */
  function take(id: string, old: { player: PlayerAdapter; slot: HTMLElement }): { player: PlayerAdapter; slot: HTMLElement } | null {
    if (!spare?.player || spare.id !== id) {
      stats.missed++;
      return null;
    }
    const { player, slot } = spare;
    stats.used++;
    // The sound follows the person, not the player.
    const volume = old.player.getVolume?.();
    if (volume !== undefined) player.setVolume?.(volume);
    const muted = old.player.isMuted?.();
    if (muted !== undefined) player.setMuted?.(muted);
    old.player.pause();
    hide(slot, false);
    hide(old.slot, true);
    spare = { player: old.player, slot: old.slot, id: null };
    return { player, slot };
  }

  /** Once the video that started now (still the room's) moves, cue the next Short (looks for up to 20 s). */
  function afterStart(): void {
    const video = deps.token();
    const until = performance.now() + 20_000;
    const look = () => {
      if (video !== deps.token()) return;
      if (moving()) return prepare();
      if (performance.now() < until) setTimeout(look, 100);
    };
    setTimeout(look, 100);
  }

  return {
    prepare,
    afterStart,
    take,
    drop,
    /** Test Lab `video.startTiming` → `spare`. */
    report: () => ({ holds: spare?.id ?? null, ready: !!spare?.player, ...stats }),
  };
}

export type ShortsSpare = ReturnType<typeof createShortsSpare>;
