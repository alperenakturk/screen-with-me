import type { LabHooks } from '../debug-lab.ts';
import { isPhoneLayout } from '../device.ts';

/**
 * Card TG1 (owner, 19 Nov 2026): the Together card in one short row (`.together-card.compact`, room.css). Since card
 * ROOM2 (8, owner 2 Dec 2026: "the voice / people box keeps its normal size") a game window is placed below the card
 * (stage.ts `clearOfTogether`, GL4) and nothing makes it compact by itself: the look is left for the Test Lab's `on`.
 * So the whole file is a lazy chunk of the lab's.
 */
export function togetherLab(card: HTMLElement): LabHooks {
  /** `on` / `off` hold the card that way, null is the room's own (never compact). */
  let forced: boolean | null = null;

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

  return {
    commands: [
      {
        id: 'together.compact',
        tab: 'video',
        run: (arg?: string) => {
          const want = arg?.trim();
          if (want === 'on' || want === 'off') forced = want === 'on';
          else if (want === 'auto') forced = null;
          card.classList.toggle('compact', forced ?? false);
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
  };
}
