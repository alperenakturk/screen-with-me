import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { isPhoneLayout } from '../device.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/**
 * Three short tips the first time someone enters a room (0.9.91.20, owner's choice for PDF item 1 "first-time
 * path"): invite a friend → paste a link or search → join voice. Each bubble points at its button; "Sonraki" goes on,
 * "Anladım" or ✕ / Esc ends them, and they never come back in this browser (`tipsSeen`). A tip whose button isn't on
 * screen (phones fold the link box into ＋) is pointed at the button that is.
 */
interface Tip {
  /** First match that is on screen wins. */
  anchors: string[];
  text: 'tips.invite' | 'tips.add' | 'tips.voice';
  /** NIGHT1 (H1, M3): the step is already done, so its tip is skipped. */
  done: () => boolean;
}

// A phone has no first-time tips (PH1, phone essentials: the bottom tabs say it all).
const TIPS: Tip[] = [
  // The invite window was shown in this visit (by itself in an empty room, or from 🔗 Invite; ui/invite.ts).
  { anchors: ['#invite-btn'], text: 'tips.invite', done: () => document.documentElement.dataset.invited === '1' },
  // A link is already in the box, or a video plays.
  {
    anchors: ['#media-input'],
    text: 'tips.add',
    done: () => !!document.querySelector<HTMLInputElement>('#media-input')?.value.trim() || !!document.querySelector('.room.has-item'),
  },
  // In voice (Join is hidden) or joining (Join is disabled).
  { anchors: ['#voice-join'], text: 'tips.voice', done: () => !!document.querySelector('#voice-join:is([hidden], :disabled)') },
];

const KEY = 'tipsSeen';

function visible(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  const r = element.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(element).visibility !== 'hidden';
}

/** QA4: one run per tab (a second call while the tips run does nothing). */
let running = false;
/** Ends the running tips (Test Lab `tips.show`'s undo). */
let stop: (() => void) | null = null;
export const labStopTips = (): void => stop?.();
/**
 * Test Lab `tips.state` (QA4): the bubble on screen, its step, the buttons kept clear it covers (NIGHT1: the link row
 * and the rail too) and the tips skipped because their step is done.
 */
export function tipsState(): { seen: boolean; running: boolean; text: string | null; step: string | null; covers: string[]; done: string[] } {
  const bubble = document.querySelector<HTMLElement>('.first-tip');
  return {
    seen: load(KEY) === '1',
    running,
    text: bubble?.querySelector('p')?.textContent ?? null,
    step: bubble?.querySelector('.first-tip-row span')?.textContent ?? null,
    covers: bubble ? KEEP_CLEAR.filter((sel) => overlaps(bubble.getBoundingClientRect(), document.querySelector(sel))) : [],
    done: TIPS.filter((tip) => tip.done()).map((tip) => tip.text),
  };
}

/** Test Lab `tips.show`: forgets that this browser saw the tips and starts them again (on a computer). */
export function labShowTips(): string {
  if (isPhoneLayout()) return 'phone: no tips';
  if (running) return 'already running';
  save(KEY, '');
  showFirstTips();
  return 'started (the first bubble shows in about 2 s)';
}

/**
 * QA4: buttons a tip never sits on (besides the other tips' own anchors): the room's main actions. NIGHT1 (H1, M3): the
 * link row's buttons (a bubble there swallowed the click on "Play now") and the rail beside the video; these five weigh
 * double in place() (index ≥ 4), keep them last.
 */
const KEEP_CLEAR = [
  '#invite-btn',
  '#media-input',
  '#voice-join',
  '#room-more',
  '#media-sources',
  '#media-form .media-search',
  '#media-form [value="enqueue"]',
  '#media-form [value="load"]',
  '#fs-dock',
];
const overlaps = (r: DOMRect | { left: number; right: number; top: number; bottom: number }, element: Element | null): boolean => {
  if (!visible(element)) return false;
  const o = element.getBoundingClientRect();
  return r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top;
};

export function showFirstTips(): void {
  if (load(KEY) === '1' || isPhoneLayout() || running) return;
  running = true;
  /** The next tip to look at (its index in TIPS) and how many bubbles were shown (the "2/3" count). */
  let at = 0;
  let step = 0;
  let bubble: HTMLElement | null = null;
  const shown = () => TIPS.slice(at).filter((tip) => !tip.done() && tip.anchors.some((sel) => visible(document.querySelector(sel))));

  const finish = () => {
    if (load(KEY) !== '1') save(KEY, '1');
    running = false;
    stop = null;
    bubble?.remove();
    bubble = null;
    notes.disconnect();
    removeEventListener('resize', place);
    removeEventListener('storage', onStorage);
    document.removeEventListener('keydown', onKey);
  };
  // QA4: Next / ✕ in another tab of this browser (the same room open twice) ends them here too; before, this tab's
  // "1/3" stayed and seemed to come back.
  const onStorage = () => {
    if (load(KEY) === '1') finish();
  };
  // QA4: Esc ends the tips only while a bubble shows; the Esc that closes the invite window before them used to mark
  // them seen, and the waiting tip then came back anyway.
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && bubble) finish();
  };

  // Card CLEAR-WIN: a note at a button (ui/hint.ts, "No microphone found") goes before a tip; one in its way is hidden
  // until the note is gone.
  const notes = new MutationObserver(giveWay);
  function giveWay(): void {
    if (bubble) bubble.style.visibility = overlaps(bubble.getBoundingClientRect(), document.querySelector('.hint-bubble')) ? 'hidden' : '';
  }

  let anchor: HTMLElement | null = null;
  function place(): void {
    if (!bubble || !anchor) return;
    // LAB3: a phone held sideways shows the video and one big "Watch fullscreen" (or a cramped room): the tip waits
    // hidden until the phone is upright again, where its anchors are.
    const sideways = document.documentElement.classList.contains('phone') && document.documentElement.classList.contains('sideways');
    bubble.style.display = sideways ? 'none' : '';
    if (sideways) return;
    const r = anchor.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    const edges = KEEP_CLEAR.map((sel) => document.querySelector(sel)).filter(visible).map((e) => e.getBoundingClientRect());
    // NIGHT1 (H1): where no spot is clear (1366 × 768: the bubble under Invite fits between the link row and the rail
    // only above "Join voice"), the bubble is tried compact (less padding: 93 px instead of 107), then wider too, before
    // the spot covering the least wins; the link row and the rail count double, as a bubble there blocks the page's
    // main action.
    let pick = { left: 8, top: r.bottom + 12 };
    let pickShape = 0;
    let best = Infinity;
    const shapes = ['', 'min(380px, calc(100vw - 16px))', 'min(460px, calc(100vw - 16px))'].flatMap((width) => [{ width, compact: false }, { width, compact: true }]);
    const shape = (i: number) => {
      bubble!.style.width = shapes[i]!.width;
      bubble!.classList.toggle('compact', shapes[i]!.compact);
    };
    for (let i = 0; i < shapes.length && best; i++) {
      shape(i);
      const b = bubble.getBoundingClientRect();
      const fitsBelow = r.bottom + 12 + b.height < innerHeight;
      const clampX = (x: number) => Math.min(Math.max(8, x), innerWidth - b.width - 8);
      // QA4: centred under its button first; if that sits on another main button ("Join voice" under Invite at 1366),
      // the bubble slides so its arrow is at one end, then tries the other side. The arrow keeps 10 px from the ends.
      // NIGHT1 (H1): also right beside each button kept clear, so the bubble can fit in a gap between two of them.
      const lefts = [
        clampX(mid - b.width / 2),
        clampX(mid - b.width + 26),
        clampX(mid - 26),
        clampX(mid - b.width + 10),
        clampX(mid - 10),
        ...edges.flatMap((e) => [clampX(e.right + 4), clampX(e.left - 4 - b.width)]),
      ];
      const tops = fitsBelow ? [r.bottom + 12, r.top - 12 - b.height] : [r.top - 12 - b.height];
      const cost = (left: number, top: number) => {
        const box = { left, right: left + b.width, top, bottom: top + b.height };
        if (top < 0) return Infinity;
        return KEEP_CLEAR.reduce((sum, sel, i) => sum + (document.querySelector(sel) !== anchor && overlaps(box, document.querySelector(sel)) ? (i < 4 ? 1 : 2) : 0), 0);
      };
      for (const top of tops) {
        for (const left of lefts) {
          if (mid - left < 10 || mid - left > b.width - 10) continue;
          const c = cost(left, top);
          if (c < best) {
            best = c;
            pick = { left, top };
            pickShape = i;
          }
          if (!best) break;
        }
        if (!best) break;
      }
    }
    shape(pickShape);
    bubble.classList.toggle('above', pick.top < r.top);
    bubble.style.top = `${Math.round(pick.top)}px`;
    bubble.style.left = `${Math.round(pick.left)}px`;
    bubble.style.setProperty('--arrow-x', `${Math.round(mid - pick.left)}px`);
    giveWay();
  }

  function show(): void {
    if (load(KEY) === '1') return finish();
    // A window is open (the invite window opens by itself in an empty room): the tips wait until it closes.
    const waiting = document.documentElement.classList.contains('invite-pending') || document.querySelector('.dialog-backdrop:not([hidden])');
    if (step === 0 && !bubble && waiting) return void setTimeout(show, 700);
    const tips = shown();
    if (!tips.length) return finish();
    // LAB3: held sideways on a phone the tips' anchors are hidden or cramped; start once it is upright.
    if (!bubble && document.documentElement.classList.contains('phone') && document.documentElement.classList.contains('sideways')) return void setTimeout(show, 700);
    const tip = tips[0]!;
    anchor = tip.anchors.map((sel) => document.querySelector(sel)).find(visible) ?? null;
    if (!anchor) return finish();
    const last = tips.length === 1;
    const next = el('button', { type: 'button', class: 'btn primary small-btn' }, t(last ? 'tips.done' : 'tips.next'));
    const close = el('button', { type: 'button', class: 'icon-btn first-tip-close', 'aria-label': t('close') }, '✕');
    bubble?.remove();
    // Card A11y (K6): the tip is named by its text, and its "Next" takes the focus unless the person is typing.
    bubble = el(
      'div',
      { class: 'first-tip', role: 'dialog', 'aria-live': 'polite', 'aria-labelledby': 'first-tip-text' },
      el('p', { id: 'first-tip-text' }, t(tip.text)),
      el('div', { class: 'first-tip-row' }, el('span', { class: 'muted small' }, `${step + 1}/${step + tips.length}`), next),
      close,
    );
    document.body.append(bubble);
    next.addEventListener('click', () => {
      at = TIPS.indexOf(tip) + 1;
      step++;
      show();
    });
    close.addEventListener('click', finish);
    place();
    if (!document.activeElement?.matches('input, textarea, [contenteditable]')) next.focus({ preventScroll: true });
  }

  stop = finish;
  notes.observe(document.body, { childList: true });
  addEventListener('resize', place);
  addEventListener('storage', onStorage);
  document.addEventListener('keydown', onKey);
  // After the room has drawn itself (and the intro animation has had its moment).
  setTimeout(show, 1600);
}
