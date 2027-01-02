import { el } from '../dom.ts';
import { lang } from '../i18n.ts';

/**
 * Card FROM-APP-2 (lazy): the room has no place left. A page of its own with what can be done, instead of one line over
 * a room that never comes. `room_ip_full`: too many from this internet address, not too many in the room.
 */
const TEXT = {
  en: {
    title: 'The room is full',
    body: 'There is no free seat right now. Try again when somebody has left.',
    address: 'Too many connections to this room come from your internet address. Close this room in your other tabs, or try again in a moment.',
    again: 'Try again',
    home: 'Home',
  },
  tr: {
    title: 'Oda dolu',
    body: 'Şu an boş yer yok. Biri çıkınca yeniden dene.',
    address: 'Bu odaya senin internet adresinden çok fazla bağlantı var. Odayı öteki sekmelerinde kapat ya da biraz sonra yeniden dene.',
    again: 'Yeniden dene',
    home: 'Ana sayfa',
  },
};

export function showRoomFull(app: HTMLElement, why = 'room_full'): HTMLElement {
  const text = TEXT[lang() === 'tr' ? 'tr' : 'en'];
  app.querySelector('#room-full')?.remove();
  const again = el('button', { type: 'button', class: 'btn primary big' }, text.again);
  again.addEventListener('click', () => location.reload());
  const page = el(
    'div',
    { id: 'room-full', class: 'kicked-screen', role: 'alertdialog', 'aria-labelledby': 'room-full-title' },
    el(
      'div',
      { class: 'card' },
      el('div', { class: 'kicked-icon', 'aria-hidden': 'true' }, '🎟️'),
      el('h2', { id: 'room-full-title' }, text.title),
      el('p', { class: 'muted' }, why === 'room_ip_full' ? text.address : text.body),
      again,
      el('a', { class: 'btn', href: '/' }, text.home),
    ),
  );
  app.append(page);
  again.focus();
  return page;
}
