/**
 * Card RAIL-ALWAYS (owner, 6 Dec 2026): the rail beside the video works in every frame state. Its Test Lab command
 * `rail.sweep` (registered by the lab, ui/test-lab.ts, so it stays out of the room's JS budget) checks the state my
 * frame is in now: every rail button that shows is the thing under the pointer at its middle (nothing of the video's
 * place lies over it), and a click there reaches it.
 *
 * - A button with a window of the rail's own (emojis, ⋯, speed, volume, quick chat) is pressed for real: its window must
 *   open, the first button inside that window must be under the pointer too, then it is closed again.
 * - Any other button (🎮, which brings an open table back; mic, camera, stream, pin, skip, full screen, leave …) would do
 *   something, so its click is caught on the way (capture phase, before any handler) and only where it landed is
 *   written down.
 * - In the Shorts view the Shorts bar and ▲ ▼ are the rail: their buttons are checked the same way (clicks caught).
 * - A view change (room ↔ Shorts) runs a View Transition for ≈ 0.4 s, during which every click goes to the page's root;
 *   the sweep waits it out first.
 *
 * The cause it guards against: "The room is watching X. Join in?" (`#frame-join`, inset 0 in the video's place) lay
 * over the rail (z-index 5 over 4) and took every click meant for it. Anything else that later covers the rail in some
 * frame state shows up here the same way, by the id or class of what was hit instead.
 */

export interface RailButton {
  id: string;
  /** What is under the pointer at the button's middle when it is not the button itself. */
  under?: string;
  /** The click reached the button. */
  clicked: boolean;
  /** A button with a window: its window opened and its first button was reachable. */
  opened?: boolean;
}
export interface RailSweep {
  frame: string;
  shorts: boolean;
  /** The rail was resting (hidden) and had to be woken by the mouse first. */
  woke: boolean;
  buttons: RailButton[];
  /** Ids of the buttons that failed (empty = the rail works). */
  bad: string[];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

function name(e: Element | null): string {
  if (!e) return 'nothing';
  if (e.id) return `#${e.id}`;
  const own = e.closest('[id]');
  return `${e.tagName.toLowerCase()}${e.classList.length ? `.${[...e.classList].join('.')}` : ''}${own ? ` in #${own.id}` : ''}`;
}

function middle(e: Element): { x: number; y: number } {
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** A button a person can see and press now. */
function pressable(b: HTMLElement): boolean {
  if (b.hidden || b.closest('[hidden]')) return false;
  const r = b.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  const s = getComputedStyle(b);
  return s.display !== 'none' && s.pointerEvents !== 'none';
}

/** The rail's window that a button with `aria-expanded` opens. */
function windowOf(b: HTMLElement): HTMLElement | null {
  const controls = b.getAttribute('aria-controls');
  const byControls = controls ? document.getElementById(controls) : null;
  if (byControls) return byControls;
  const map: Record<string, string> = {
    'dock-chat': '#dock-chat-form',
    'dock-react': '#dock-react-pop',
    'dock-vol': '#dock-vol-pop',
    'dock-speed': '#dock-speed-pop',
    'dock-more': '#dock-more-pop',
  };
  return map[b.id] ? document.querySelector<HTMLElement>(map[b.id]!) : null;
}

/** Where a click at the button's middle lands: on the button (true) or on what covers it. No handler runs. */
function clickLands(b: HTMLElement): { clicked: boolean; under?: string } {
  const { x, y } = middle(b);
  const top = document.elementFromPoint(x, y);
  let landed: EventTarget | null = null;
  const catcher = (event: Event) => {
    landed = event.target;
    event.stopImmediatePropagation();
    event.preventDefault();
  };
  window.addEventListener('click', catcher, { capture: true });
  try {
    top?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window }));
  } finally {
    window.removeEventListener('click', catcher, { capture: true });
  }
  const clicked = !!landed && b.contains(landed as Node);
  return clicked ? { clicked } : { clicked, under: name(top) };
}

/** The Test Lab's own drawer lies over the button (a sideways tablet): not the room's fault, so not counted. */
function underLab(b: HTMLElement): boolean {
  const { x, y } = middle(b);
  return !!document.elementFromPoint(x, y)?.closest('#debug-panel-root');
}

/** Presses a button with a window for real (at its middle, as a mouse would), checks the window, closes it again. */
async function opens(b: HTMLElement): Promise<{ reached: boolean; opened: boolean; under?: string }> {
  const { x, y } = middle(b);
  const top = document.elementFromPoint(x, y);
  if (!top || !b.contains(top)) return { reached: false, opened: false, under: name(top) };
  const was = b.getAttribute('aria-expanded') === 'true';
  b.click();
  let pop: HTMLElement | null = null;
  for (let i = 0; i < 30; i++) {
    await frames();
    pop = windowOf(b);
    if (b.getAttribute('aria-expanded') !== String(was) && (!pop || pressable(pop) || pop.getClientRects().length > 0)) break;
  }
  const flipped = b.getAttribute('aria-expanded') !== String(was);
  let inside: string | undefined;
  if (flipped && pop) {
    const first = [...pop.querySelectorAll<HTMLElement>('button, input, select')].find(pressable);
    if (first) {
      const at = middle(first);
      const hit = document.elementFromPoint(at.x, at.y);
      if (!hit || !first.contains(hit)) inside = `its window's ${name(first)} is under ${name(hit)}`;
    }
  }
  // Close it again (the same button, as a person would); Escape if that did not.
  if (b.getAttribute('aria-expanded') !== String(was)) b.click();
  await frames();
  if (b.getAttribute('aria-expanded') !== String(was)) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await frames();
  if (!flipped) return { reached: true, opened: false, under: 'its window did not open' };
  return inside ? { reached: true, opened: false, under: inside } : { reached: true, opened: true };
}

/** Wakes a resting rail with the mouse (moves over its place), as a person reaching for it would. */
async function wake(dock: HTMLElement): Promise<boolean> {
  const rested = () => document.getElementById('theater')?.classList.contains('dock-idle') ?? false;
  const hiddenNow = () => getComputedStyle(dock).visibility === 'hidden' || Number(getComputedStyle(dock).opacity) < 0.5;
  if (!rested() && !hiddenNow()) return false;
  const r = dock.getBoundingClientRect();
  const x = Math.min(innerWidth - 2, r.right - 8);
  const y = r.top + r.height / 2;
  for (let i = 0; i < 12 && (rested() || hiddenNow()); i++) {
    const target = document.elementFromPoint(x, y) ?? document.body;
    for (const type of ['pointermove', 'mousemove', 'mouseover', 'mouseenter']) target.dispatchEvent(new MouseEvent(type, { bubbles: type !== 'mouseenter', clientX: x, clientY: y, view: window }));
    await wait(80);
  }
  // Its own transitions (opacity, sliding in) end.
  await wait(350);
  if (rested() || hiddenNow()) throw new Error('the resting rail did not come out at the edge');
  return true;
}

/** A view change's View Transition (room ↔ Shorts, ≈ 0.4 s) sends every hit to the root: wait until it is over. */
async function settle(probe: Element): Promise<void> {
  for (let i = 0; i < 20; i++) {
    const { x, y } = middle(probe);
    if (document.elementFromPoint(x, y) !== document.documentElement) return;
    await wait(100);
  }
}

export async function sweep(): Promise<RailSweep> {
  const dock = document.getElementById('fs-dock');
  const frame = document.documentElement.dataset.frame ?? '?';
  const shorts = document.documentElement.classList.contains('shorts-view');
  const docked = !!dock && getComputedStyle(dock).display !== 'none';
  const shortsButtons = shorts ? [...document.querySelectorAll<HTMLElement>('#shorts-bar button, #shorts-nav button')].filter(pressable) : [];
  if (!docked && !shortsButtons.length) return { frame, shorts, woke: false, buttons: [], bad: ['no rail on this screen'] };
  const woke = docked ? await wake(dock!) : false;
  await settle(docked ? dock! : shortsButtons[0]!);
  const buttons: RailButton[] = [];
  const list = docked ? [...dock!.querySelectorAll<HTMLElement>(':scope > .dock-group > .dock-btn, :scope > .rail-hide')].filter(pressable) : [];
  for (const b of [...list, ...shortsButtons]) {
    // A button that went away meanwhile (📌 leaves when a table takes the frame) is not a covered one.
    if (!b.isConnected || !pressable(b) || underLab(b)) continue;
    const id = b.id || name(b);
    if (b.closest('#fs-dock') && windowOf(b)) {
      const r = await opens(b);
      buttons.push({ id, clicked: r.reached, opened: r.opened, ...(r.under ? { under: r.under } : {}) });
    } else {
      buttons.push({ id, ...clickLands(b) });
    }
  }
  const bad = buttons.filter((b) => !b.clicked || b.opened === false).map((b) => `${b.id}${b.under ? ` (${b.under})` : ''}`);
  if (!buttons.length) bad.push('no rail button shows');
  return { frame, shorts, woke, buttons, bad };
}

/**
 * The lab command's line: ✓ with the buttons checked, or ✗ with what covered which. `strict` (the lab's own run) makes a
 * ✗ a failed command (a red line); the scenario and the harness read the JSON either way.
 */
export async function run(strict = false): Promise<string> {
  const r = await sweep();
  const head = `${r.bad.length ? '✗' : '✓'} frame ${r.frame}${r.shorts ? ' (Shorts)' : ''}${r.woke ? ', woken' : ''}`;
  const line = `${head} · ${r.bad.length ? `covered: ${r.bad.join(', ')}` : `${r.buttons.length} buttons: ${r.buttons.map((b) => b.id).join(' ')}`} ${JSON.stringify(r)}`;
  if (strict && r.bad.length) throw new Error(line);
  return line;
}
