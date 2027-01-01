/**
 * Where a question with buttons stands (cards APP31 and FROM-APP). It is put into the video's place; with YouTube the room
 * moves it to the chat's notes at once (`placeNotices`, nothing of ours over the player). Whoever looks at another tab
 * of the side panel would not see it there: then it goes to the top of the tab that is open, in a box called `id`.
 */
import { el } from '../dom.ts';

export function intoOpenTab(card: HTMLElement, id: string): void {
  setTimeout(() => {
    if (!card.isConnected || card.getClientRects().length) return;
    const panel = [...document.querySelectorAll<HTMLElement>('.tab-panel')].find((p) => p.getClientRects().length);
    document.getElementById(id)?.remove();
    panel?.prepend(el('div', { class: 'yt-notices', id }, card));
  }, 60);
}
