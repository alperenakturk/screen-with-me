/**
 * Card SHW1: Shorts move like Reels. A lazy chunk, loaded with the Shorts view (with `shorts.css`), so the room page
 * pays nothing for it until a Short plays.
 *
 * - One Short per gesture (`step`): a mouse-wheel notch, a trackpad flick with its long tail of momentum, a phone's
 *   scroll: every scroll step lands here; a gesture ends after GESTURE_GAP_MS without steps, and moves once, when its
 *   steps add up to MOVE_AT pixels. The move is the room's "next" / "previous", so everyone moves together.
 * - The wheel over the video: YouTube's frame is another site, so its wheel events never reach our page; a wheel (or a
 *   finger) there that YouTube does not use scrolls the nearest scrollable box around the frame instead. In the Shorts
 *   view `#player` is that box (shorts.css: an invisible margin above and below, the slot in the middle): each scroll
 *   is read as a step and the box goes straight back to the middle. Nothing of ours covers the player.
 * - The slide (`swipe`): the old Short (its picture: the player is reused, so the old frame is gone) goes out at the
 *   top while the new one comes in from below ('up'; 'down' = back, the other way). Both stay inside the video's own
 *   rounded box and side by side, never on top of each other. Off with reduce motion.
 */
const GESTURE_GAP_MS = 220;
const MOVE_AT = 40;
const MOVE_EVERY_MS = 450;

export interface ShortsMotionDeps {
  wrap: HTMLElement;
  catcher: HTMLElement;
  /** The Shorts view is on. */
  on: () => boolean;
  /** A game is open (its keys and wheel are its own). */
  busy: () => boolean;
  next: () => void;
  prev: () => void;
}

export function createShortsMotion(deps: ShortsMotionDeps) {
  const { wrap, catcher } = deps;
  const stats = { events: 0, gestures: 0, moves: 0, last: null as null | { dir: 'up' | 'down'; ghost: boolean; at: number } };
  let gesture = { last: 0, sum: 0, moved: false };
  let lastMove = 0;

  function step(dy: number): void {
    const now = performance.now();
    stats.events++;
    if (now - gesture.last > GESTURE_GAP_MS) {
      gesture = { last: now, sum: 0, moved: false };
      stats.gestures++;
    }
    gesture.last = now;
    gesture.sum += dy;
    if (gesture.moved || Math.abs(gesture.sum) < MOVE_AT || now - lastMove < MOVE_EVERY_MS) return;
    gesture.moved = true;
    lastMove = now;
    stats.moves++;
    if (gesture.sum > 0) deps.next();
    else deps.prev();
  }

  const restAt = () => Math.round((catcher.scrollHeight - catcher.clientHeight) / 2);
  let resetting = false;
  function rest(): void {
    if (!deps.on()) return;
    resetting = true;
    catcher.scrollTop = restAt();
  }
  catcher.addEventListener(
    'scroll',
    () => {
      if (resetting) {
        resetting = false;
        return;
      }
      const middle = restAt();
      const dy = catcher.scrollTop - middle;
      if (!deps.on() || middle === 0 || dy === 0) return;
      rest();
      if (!deps.busy()) step(dy);
    },
    { passive: true },
  );
  new ResizeObserver(rest).observe(catcher);

  function swipe(direction: 'up' | 'down', oldYouTubeId: string | null): void {
    wrap.querySelector('.short-ghost')?.remove();
    wrap.classList.remove('swipe-up', 'swipe-down');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    stats.last = { dir: direction, ghost: !still && oldYouTubeId !== null, at: Date.now() };
    if (still) return;
    if (oldYouTubeId) {
      const ghost = document.createElement('div');
      ghost.className = 'short-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.backgroundImage = `url("https://i.ytimg.com/vi/${encodeURIComponent(oldYouTubeId)}/hqdefault.jpg")`;
      ghost.addEventListener('animationend', () => ghost.remove(), { once: true });
      // A tab in the background never runs the animation: never leave the picture behind.
      setTimeout(() => ghost.remove(), 1000);
      wrap.append(ghost);
    }
    void wrap.offsetWidth; // the animation starts from its beginning
    wrap.classList.add(`swipe-${direction}`);
    setTimeout(() => wrap.classList.remove(`swipe-${direction}`), 1000);
  }

  return {
    step,
    rest,
    swipe,
    /** Test Lab `shorts.slide`. */
    report: () => ({ ...stats, catcher: deps.on() ? { rest: restAt(), at: catcher.scrollTop } : null, reduceMotion: matchMedia('(prefers-reduced-motion: reduce)').matches }),
  };
}

export type ShortsMotion = ReturnType<typeof createShortsMotion>;
