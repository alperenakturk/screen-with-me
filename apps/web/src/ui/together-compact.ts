import { debugHooks } from '../debug-lab.ts';
import { isPhoneLayout } from '../device.ts';

/**
 * Card TG1 (owner, 19 Nov 2026, "the card gets shorter"): a side game's free window lines up with the side panel down to
 * the chat's message box, so at 1366 a tall one (Five Frames) covered the Together card's "Join voice" and "Share".
 * While a game window lies over the side panel, the card is compact (`.together-card.compact`, room.css): the title,
 * small faces and the counts share one row, the buttons one more, so they stay clear above the window. Back to full when
 * the window closes or moves off the panel. Computers and tablets only (the phone room has its own strip).
 */
export function watchTogetherCompact(card: HTMLElement): void {
  /** Test Lab: `on` / `off` hold the card that way, null follows the game window. */
  let forced: boolean | null = null;
  let watched: HTMLElement | null = null;

  const overPanel = (): boolean => {
    const stage = document.getElementById('game-stage');
    const side = card.closest<HTMLElement>('.side');
    if (!stage || stage.hidden || !side || isPhoneLayout()) return false;
    const g = stage.getBoundingClientRect();
    const s = side.getBoundingClientRect();
    if (g.width < 1 || s.width < 1) return false;
    // Over at least half of the panel's width, anywhere in its height.
    const across = Math.min(g.right, s.right) - Math.max(g.left, s.left);
    return across > s.width / 2 && g.top < s.bottom && g.bottom > s.top;
  };

  // Card ROOM2 (8, owner 2 Dec 2026: "the voice / people box keeps its normal size"): a game window over the panel no
  // longer makes the card compact. The window is placed below the card instead (stage.ts `clearOfTogether`, GL4), so
  // "Join voice" and "Share" stay clear; the compact look is left for the Test Lab's `on` only.
  const update = () => {
    const on = forced ?? false;
    if (card.classList.contains('compact') !== on) card.classList.toggle('compact', on);
  };

  const watch = () => {
    const stage = document.getElementById('game-stage');
    if (stage && stage !== watched) {
      watched = stage;
      new MutationObserver(update).observe(stage, { attributes: true, attributeFilter: ['hidden', 'style', 'data-place'] });
    }
    update();
  };
  // The game window comes with the games chunk, the first time a game opens.
  new MutationObserver(watch).observe(document.body, { childList: true });
  addEventListener('resize', update);
  watch();

  debugHooks.register('together', () => ({
    commands: [
      {
        id: 'together.compact',
        tab: 'video',
        run: (arg?: string) => {
          const want = arg?.trim();
          if (want === 'on' || want === 'off') forced = want === 'on';
          else if (want === 'auto') forced = null;
          update();
          const join = document.getElementById('voice-join');
          const share = document.getElementById('live-share');
          const clear = (b: HTMLElement | null) => {
            const r = b?.getBoundingClientRect();
            if (!b || !r || r.width < 1) return 'hidden';
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return b.contains(hit) ? 'clear' : 'covered';
          };
          const text = JSON.stringify({
            compact: card.classList.contains('compact'),
            forced,
            gameOverPanel: overPanel(),
            cardHeight: Math.round(card.getBoundingClientRect().height),
            join: clear(join),
            share: clear(share),
          });
          return { en: text, tr: text };
        },
      },
      {
        // Card TG2: every visible control of the Together card with its name and size, whether one spills out of the
        // card or wraps, and (`sound`) the 🔊 sound settings window opened with what it holds.
        id: 'together.layout',
        tab: 'video',
        run: async (arg?: string) => {
          if (arg?.trim() === 'sound') {
            const sound = document.getElementById('voice-sound');
            const pop = document.getElementById('sound-pop');
            if (sound && !sound.hidden && pop?.hidden) sound.click();
            await new Promise((r) => requestAnimationFrame(r));
          }
          const box = card.getBoundingClientRect();
          const shown = (e: Element) => (e as HTMLElement).offsetParent !== null && e.getBoundingClientRect().width > 0;
          const controls = [...card.querySelectorAll<HTMLElement>('button, input, select')].filter(shown).map((e) => {
            const r = e.getBoundingClientRect();
            return {
              id: e.id || e.className.split(' ')[0],
              name: e.getAttribute('aria-label') || e.title || e.textContent?.trim() || (e.closest('label')?.textContent?.trim() ?? ''),
              size: `${Math.round(r.width)}x${Math.round(r.height)}`,
              ...(r.right > box.right + 1 || r.left < box.left - 1 ? { outside: true } : {}),
            };
          });
          const pop = document.getElementById('sound-pop');
          const p = pop && !pop.hidden ? pop.getBoundingClientRect() : null;
          const text = JSON.stringify({
            title: !!card.querySelector('.together-title'),
            counter: !!card.querySelector('#voice-limit'),
            cardHeight: Math.round(box.height),
            controls,
            unnamed: controls.filter((c) => !c.name).map((c) => c.id),
            soundPop: p ? { open: true, fits: p.top >= 0 && p.bottom <= innerHeight && p.left >= 0 && p.right <= innerWidth } : { open: false },
          });
          return { en: text, tr: text };
        },
      },
    ],
  }));
}
