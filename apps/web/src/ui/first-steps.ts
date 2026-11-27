import { debugHooks } from '../debug-lab.ts';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { confirmDialog } from './confirm.ts';

/**
 * Card ALT3 (Alt 1 / Alt 2 extensions): before "Go to the film" opens the film's own window / tab, the room asks
 * (never a redirect without asking). "Don't ask again in this room" is kept as `altNoAsk:<room>`.
 */
let asked = 0;
let answer: 'open' | 'cancel' | null = null;

export async function askAltOpen(roomId: string, tab: boolean): Promise<boolean> {
  if (load(`altNoAsk:${roomId}`) === '1') return true;
  asked++;
  answer = null;
  const box = el('input', { type: 'checkbox', id: 'alt-noask' }) as HTMLInputElement;
  const extra = el('label', { class: 'alt-noask', for: 'alt-noask' }, box, ' ', t('altAskNoMore'));
  const yes = await confirmDialog({ icon: '🎬', title: t(tab ? 'altAskTitleTab' : 'altAskTitleWindow'), text: t('altAskText'), yes: t('altAskOpen'), extra });
  answer = yes ? 'open' : 'cancel';
  if (yes && box.checked) save(`altNoAsk:${roomId}`, '1');
  return yes;
}

/** A way into the games (hall, tables, side games) that a person can see here (none in the Alt film layer). */
const gamesShown = (): boolean =>
  [...document.querySelectorAll<HTMLElement>('#dock-game, #game-btn, .chat-game-join, #shorts-game')].some((e) => e.getClientRects().length > 0);

/** 🐞 Test Lab: the question (room tab), the film page's first steps guide (1 / 2) and whether a games entry shows. */
export function registerFirstSteps(roomId: string): void {
  debugHooks.register('ext-first-steps', () => ({
    commands: [
      {
        id: 'ext.firstSteps',
        tab: 'status',
        run: () => {
          const guide = document.getElementById('film-help');
          return JSON.stringify({
            ask: { asked, answer },
            noAsk: load(`altNoAsk:${roomId}`) === '1',
            guide: guide ? { shown: !guide.hidden, step: Number(guide.dataset.step ?? 0) } : null,
            games: gamesShown(),
          });
        },
      },
    ],
  }));
}
