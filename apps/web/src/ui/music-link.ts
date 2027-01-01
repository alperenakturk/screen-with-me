/**
 * Card MUS2 (lazy): a Spotify / Apple Music / TIDAL / Deezer playlist or album link can't be opened from the link (MUS1:
 * Spotify's 2026 API rules, no scraping). Instead of a dead end the add box, and a chat message with such a link,
 * show one short card with the ways that work: "📷 From a screenshot" (card MUS5, the main way), "Paste the song
 * names" (the same box, empty) and the YouTube Music tip. The buttons act by themselves (the room's 📷 picker, the
 * box's chunk), so the room carries no code for them (its JS budget).
 */
import { musicList } from '@swm/shared/media';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { loadChunk } from './lazy.ts';
import './music-link.css';

const TEXT = {
  en: {
    cant: "Moviemigo can't open {service} playlists from a link.",
    shot: '📷 From a screenshot',
    names: 'Paste the song names',
    tip: 'Or move the list to YouTube Music and paste that link.',
    close: 'Close',
  },
  tr: {
    cant: 'Moviemigo {service} çalma listelerini linkten açamıyor.',
    shot: '📷 Ekran görüntüsünden',
    names: 'Şarkı adlarını yapıştır',
    tip: "Ya da listeyi YouTube Music'e taşıyıp o linki yapıştır.",
    close: 'Kapat',
  },
};
const tx = (key: keyof typeof TEXT.en, service = '') => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace('{service}', service);

/** The music-service list link in a chat message's text, if any: its service's name. */
export function musicListIn(text: string): string | null {
  for (const word of text.split(/\s+/)) {
    // Sentence marks after the link ("…/playlist/x!"), trimmed one by one (no regex over the user's text).
    let end = word.length;
    while (end > 0 && '.,!?;:)]}\'"…'.includes(word[end - 1]!)) end--;
    const service = musicList(word.slice(0, end));
    if (service) return service;
  }
  return null;
}

/** The card. `onClose` adds a ✕ (the add box's card; the chat's stays with its message). */
export function musicCard(service: string, onClose?: () => void): HTMLElement {
  const act = (what: 'shot' | 'names') => {
    const button = el('button', { type: 'button', class: what === 'shot' ? 'btn primary' : 'btn', 'data-music': what }, tx(what));
    button.addEventListener('click', () => {
      // 📷: the room's own picker, clicked synchronously inside this click (a browser opens a file picker only then).
      if (what === 'shot') document.querySelector<HTMLInputElement>('#shot-pick')?.click();
      else void loadChunk(() => import('./shot-list.ts')).then((m) => m?.openShotList(null));
      onClose?.();
    });
    return button;
  };
  const card = el(
    'div',
    { class: 'music-card', role: 'note', 'data-service': service },
    el('p', { class: 'music-card-text' }, `🎵 ${tx('cant', service)}`),
    el('div', { class: 'music-card-actions' }, act('shot'), act('names')),
    el('p', { class: 'music-card-tip' }, tx('tip')),
  );
  if (onClose) {
    const close = el('button', { type: 'button', class: 'icon-btn music-card-close', 'aria-label': tx('close'), title: tx('close') }, '✕');
    close.addEventListener('click', onClose);
    card.prepend(close);
  }
  return card;
}

export function showAddBoxCard(service: string, form: HTMLElement): HTMLElement {
  const card = underAddBox(musicCard(service, () => card.remove()), form);
  card.querySelector<HTMLButtonElement>('[data-music=shot]')?.focus({ preventScroll: true });
  return card;
}

/** A `.music-card` right under the add box (one at a time; a new link replaces it). */
export function underAddBox(card: HTMLElement, form: HTMLElement): HTMLElement {
  document.querySelector('.music-card.in-add')?.remove();
  card.classList.add('in-add');
  form.append(card);
  // Card NIGHT1: on a computer the video's card is sized from the window's height minus what lies around it
  // (`--stage-over`, room.css), so the card's height joins that sum (`--add-card-h`, music-link.css) and the room
  // still fits the window instead of pushing the video's bottom off screen. Stops once the card is gone.
  const main = form.closest('main');
  // The next frame, and only on a change: setting it inside the callback resized the room under the card at once and
  // the browser reported a ResizeObserver loop (CI contrast job, lab sweep).
  const fit = new ResizeObserver(() =>
    requestAnimationFrame(() => {
      if (!card.isConnected) return fit.disconnect();
      const height = `${card.offsetHeight + (parseFloat(getComputedStyle(form).rowGap) || 0)}px`;
      if (main && main.style.getPropertyValue('--add-card-h') !== height) main.style.setProperty('--add-card-h', height);
    }),
  );
  fit.observe(card);
  // A phone's Search tab scrolls: the whole card comes into view.
  card.scrollIntoView({ block: 'nearest' });
  return card;
}
