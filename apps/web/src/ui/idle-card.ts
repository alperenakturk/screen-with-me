/**
 * Card ROOM-IDLE (owner, 6 Dec 2026): everyone left a playing room; after a grace the server paused it where it was
 * (`PlaybackState.idle`). Whoever comes back finds that video paused with one clear "▶ Continue" in the frame; a press
 * plays it for everyone (and the server drops `idle`, so the card goes for all). Lazy: loaded only when a room is idle.
 */
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import './idle-card.css';

const TEXT = {
  en: {
    note: 'The room paused while everyone was away.',
    go: 'Continue',
    host: 'The host can continue it.',
  },
  tr: {
    note: 'Herkes uzaktayken oda durakladı.',
    go: 'Devam et',
    host: 'Yönetici devam ettirebilir.',
  },
};
const tx = (key: keyof typeof TEXT.en) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];

let card: HTMLElement | null = null;

/** Shows (or hides) the card in the video's place; `play` runs on the press (null: a guest in a host-only room). */
export function show(wrap: HTMLElement, on: boolean, play: (() => void) | null): void {
  if (!on) {
    card?.remove();
    card = null;
    return;
  }
  if (card?.isConnected) return;
  const button = play ? el('button', { type: 'button', id: 'frame-idle-btn', class: 'btn primary' }, `▶ ${tx('go')}`) : el('span', { class: 'muted' }, tx('host'));
  if (play)
    button.addEventListener('click', () => {
      play();
      (button as HTMLButtonElement).disabled = true;
    });
  card = el('div', { id: 'frame-idle', class: 'frame-idle', role: 'status' }, el('span', {}, tx('note')), button);
  wrap.append(card);
}
