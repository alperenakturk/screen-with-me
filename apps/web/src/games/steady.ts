// GL2 (owner, 28 Nov 2026: Five Frames "shrinks, jumps around, then returns to normal once I start typing"): the open
// game's first seconds, frame by frame. From the first frame the game shows, every block of its top three levels is
// measured (its layout box in screen px, so a change of the window's scale counts too); a block that moves or resizes
// by more than `tol` px, or comes or goes, is a jump. The first painted layout must be the final one.
//
// Self-contained on purpose (no imports, nothing from outside the function): the Test Lab runs it after opening a game
// (`games.openSteady`), and `scripts/harness/game-steady/run.cjs` injects this file's text before the page loads, to
// watch a reload back to a table from its very first frame.

export interface SteadyJump {
  /** ms after the game's first visible frame. */
  t: number;
  /** The block (a path of class names). */
  what: string;
  /** [x, y, w, h] before and after, or null when the block came or went. */
  from: number[] | null;
  to: number[] | null;
}
export interface SteadyReport {
  /** ms from the start of the watch to the game's first visible frame (-1: it never showed). */
  shown: number;
  frames: number;
  jumps: SteadyJump[];
  steady: boolean;
}

/** `when`: a selector the game's root must match to count as shown (`.duel[data-phase="play"]`: from the race's start). */
export function watchSteady(ms = 3000, tol = 2, when = '*'): Promise<SteadyReport> {
  const t0 = performance.now();
  let shownAt = -1;
  let frames = 0;
  let last: Map<string, number[]> | null = null;
  const jumps: SteadyJump[] = [];
  const name = (el: Element): string => el.classList[0] ?? el.tagName.toLowerCase();
  // Layout boxes, not painted ones: a designed entrance (a fade, a short slide) is no jump; a block that is laid out
  // elsewhere, resized, shown or hidden is.
  const shown = (el: HTMLElement): boolean => {
    if (!el.offsetWidth || !el.offsetHeight) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  };
  /** The game's blocks: its root and two levels below (deeper parts move only with them). */
  const snapshot = (): Map<string, number[]> | null => {
    const stage = document.getElementById('game-stage');
    // `.game-fit` is the box a game mounts into (stage.ts scales and places it); "…" holds its place while the code loads.
    const fit = stage?.querySelector<HTMLElement>('.game-fit');
    const root = fit?.firstElementChild;
    if (!stage || stage.hidden || !fit || !(root instanceof HTMLElement) || root.classList.contains('game-stage-loading') || !root.matches(when) || !shown(root)) return null;
    const scale = Number(/scale\(([\d.]+)\)/.exec(fit.style.transform)?.[1] ?? 1);
    const out = new Map<string, number[]>();
    // The window's own place and the game's scale in it: a change of either is a jump of the whole game.
    out.set('window', [fit.offsetLeft, fit.offsetTop, Math.round(fit.offsetWidth * scale), Math.round(fit.offsetHeight * scale)]);
    /** An element's box in the game's own pixels, from the game's root. */
    const box = (el: HTMLElement): number[] => {
      let x = 0;
      let y = 0;
      for (let at: HTMLElement | null = el; at && at !== fit; at = at.offsetParent as HTMLElement | null) {
        x += at.offsetLeft;
        y += at.offsetTop;
        if (!fit.contains(at.offsetParent)) break;
      }
      return [x, y, el.offsetWidth, el.offsetHeight].map((v) => Math.round(v * scale));
    };
    const walk = (el: Element, path: string, depth: number): void => {
      if (!(el instanceof HTMLElement) || !shown(el)) return;
      out.set(path, box(el));
      if (depth < 2) [...el.children].forEach((c, i) => walk(c, `${path} > ${name(c)}:${i}`, depth + 1));
    };
    walk(root, name(root), 0);
    return out;
  };
  return new Promise((done) => {
    // Measured just after each frame is drawn (a task queued from the frame's callbacks runs after its paint), so a
    // layout changed again by a later callback of the same frame, never on screen, is not counted.
    const after = new MessageChannel();
    const next = (): void => {
      requestAnimationFrame(() => after.port2.postMessage(0));
    };
    const tick = (): void => {
      const now = performance.now();
      const snap = snapshot();
      if (snap) {
        frames++;
        if (shownAt < 0) shownAt = now;
        const t = Math.round(now - shownAt);
        if (last) {
          for (const [what, to] of snap) {
            const from = last.get(what);
            if (!from) jumps.push({ t, what, from: null, to });
            else if (from.some((v, i) => Math.abs(v - to[i]!) > tol)) jumps.push({ t, what, from, to });
          }
          for (const [what, from] of last) if (!snap.has(what)) jumps.push({ t, what, from, to: null });
        }
        last = snap;
      } else if (last) {
        // The game went away again after it had shown (a "comes and goes").
        jumps.push({ t: Math.round(now - shownAt), what: 'game', from: [0, 0, 0, 0], to: null });
        last = null;
      }
      // Up to 10 s for the game to show, then `ms` from its first frame.
      if (shownAt < 0 ? now - t0 < 10_000 : now - shownAt < ms) next();
      else {
        after.port1.close();
        done({ shown: shownAt < 0 ? -1 : Math.round(shownAt - t0), frames, jumps: jumps.slice(0, 40), steady: shownAt >= 0 && jumps.length === 0 });
      }
    };
    after.port1.onmessage = tick;
    next();
  });
}
