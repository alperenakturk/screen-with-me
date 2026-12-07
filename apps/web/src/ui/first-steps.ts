import { debugHooks } from '../debug-lab.ts';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { confirmDialog } from './confirm.ts';
import type { FilmFaces } from './film-cams.ts';
import { loadChunk } from './lazy.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/**
 * Card ALT3 (the tab model): before "Go to the film" opens the film's own tab, the room asks (never a redirect without
 * asking). Card ALT4 (owner, 27 Nov 2026): only for the first film in each room in this browser: a "yes" is kept as
 * `altNoAsk:<room>` (the key ALT3's "Don't ask again" box used) and later films open at once.
 */
let asked = 0;
let answer: 'open' | 'cancel' | null = null;

export async function askAltOpen(roomId: string): Promise<boolean> {
  if (load(`altNoAsk:${roomId}`) === '1') return true;
  asked++;
  answer = null;
  const yes = await confirmDialog({ icon: '🎬', title: t('altAskTitleTab'), text: t('altAskText'), yes: t('altAskOpen') });
  answer = yes ? 'open' : 'cancel';
  if (yes) save(`altNoAsk:${roomId}`, '1');
  return yes;
}

/** A way into the games (hall, tables, side games) that a person can see here (none in the Alt film layer). */
const gamesShown = (): boolean =>
  [...document.querySelectorAll<HTMLElement>('#dock-game, #game-btn, .chat-game-join, #shorts-game')].some((e) => e.getClientRects().length > 0);

/** Card ALT4: what the room tab's floating camera window hook reads (the room's voice and its "Faces on top"). */
export interface FacesLab {
  faces: { supported: boolean; friends(): number; isOpen(): boolean; count(): number; layout(): string } & FilmFaces;
  open(): Promise<boolean>;
  asked(): boolean;
}

/**
 * 🐞 Test Lab: the question (room tab), the film page's first steps guide (1 / 2) and whether a games entry shows;
 * card ALT4's `ext.facesPip` (room tab): the floating camera window (friends' cameras, open or not, its tiles and
 * layout, the room tab's note). `open` opens it (the Test Lab's own click is the user activation Chrome asks for).
 */
export function registerFirstSteps(roomId: string, lab: FacesLab): void {
  // Card CAM-FILM: the friends' cameras on the film page, started from here (a chunk every page with the extension loads),
  // so the room page's own chunk stays small.
  void loadChunk(() => import('./film-cams.ts')).then((mod) => mod?.filmCams(lab.faces));
  debugHooks.register('ext-faces-pip', () => ({
    commands: [
      {
        id: 'ext.facesPip',
        tab: 'status',
        run: async (arg?: string) => {
          if (arg?.trim() === 'open') await lab.open();
          const line = document.getElementById('alt-cams');
          const { faces } = lab;
          return JSON.stringify({
            supported: faces.supported,
            friends: faces.friends(),
            open: faces.isOpen(),
            tiles: faces.count(),
            layout: faces.layout(),
            asked: lab.asked(),
            note: line ? { shown: !line.hidden, text: line.querySelector('.alt-cams-text')?.textContent ?? '', button: !line.querySelector<HTMLElement>('#alt-cams-open')?.hidden } : null,
          });
        },
      },
    ],
  }));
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
