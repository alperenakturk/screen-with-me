/**
 * Card ROOM-IDLE (owner, 6 Dec 2026): everyone left a playing room; after a grace the server paused it where it was
 * (`PlaybackState.idle`). Whoever comes back finds that video paused with one clear "▶ Continue" in the frame; a press
 * plays it for everyone (and the server drops `idle`, so the card goes for all). Lazy: loaded only when a room is idle.
 * Card APP16: the same card says why somebody paused (`PlaybackState.hold`) or that a new video waits for a friend.
 */
import type { Hold } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import './idle-card.css';

const TEXT = {
  en: {
    note: 'The room paused while everyone was away.',
    go: 'Continue',
    host: 'The host can continue it.',
    tea: '{name} is making tea.',
    door: '{name} is at the door.',
    minute: '{name} will be back in a minute.',
    friend: 'Starts when your friend is here.',
    on: 'Go on',
    back: 'I’m back',
    now: 'Start now',
  },
  tr: {
    note: 'Herkes uzaktayken oda durakladı.',
    go: 'Devam et',
    host: 'Yönetici devam ettirebilir.',
    tea: '{name} çay koyuyor.',
    door: '{name} kapıya bakıyor.',
    minute: '{name} bir dakikaya dönüyor.',
    friend: 'Arkadaşın gelince başlar.',
    on: 'Devam et',
    back: 'Geldim',
    now: 'Şimdi başlat',
  },
};
const tx = (key: keyof typeof TEXT.en) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];

let card: HTMLElement | null = null;
let shownFor = '';

/** Shows (or hides) the card in the video's place; `play` runs on the press (null: a guest in a host-only room). `mine`: the reason is my own. */
export function show(wrap: HTMLElement, on: boolean, play: (() => void) | null, hold?: Hold, mine = false): void {
  const what = `${hold?.why} ${hold?.by} ${play !== null}`;
  if (what !== shownFor) card?.remove();
  shownFor = what;
  if (!on) {
    card?.remove();
    card = null;
    return;
  }
  if (card?.isConnected) return;
  const button = play ? el('button', { type: 'button', id: 'frame-idle-btn', class: 'btn primary' }, `▶ ${tx(!hold ? 'go' : hold.why === 'friend' ? 'now' : mine ? 'back' : 'on')}`) : el('span', { class: 'muted' }, tx('host'));
  if (play)
    button.addEventListener('click', () => {
      play();
      (button as HTMLButtonElement).disabled = true;
    });
  card = el('div', { id: 'frame-idle', class: 'frame-idle', role: 'status' }, el('span', {}, hold ? tx(hold.why).replace('{name}', hold.by) : tx('note')), button);
  wrap.append(card);
}
