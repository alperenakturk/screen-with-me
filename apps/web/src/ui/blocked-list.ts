// Card BLOCK2: "People I blocked" in the People tab: everybody blocked in this room, also those who have left, each with
// "Unblock". A lazy chunk, loaded once there is somebody in it (and for the Test Lab's `safety.state`).
import { el } from '../dom.ts';
import type { LabHooks } from '../debug-lab.ts';
import { lang } from '../i18n.ts';
import { avatarNode } from './avatar.ts';
import type { Blocks } from './blocks.ts';

const TEXT = {
  en: { title: 'People I blocked', unblock: 'Unblock', note: 'A block counts in this room only. They are not told.' },
  tr: { title: 'Engellediklerim', unblock: 'Engeli kaldır', note: 'Engel yalnızca bu odada geçerli. Haberleri olmaz.' },
};

let box: HTMLElement | null = null;

/** Draws the list above the people the host removed; nobody blocked, nothing there. */
export function drawBlocked(blocks: Blocks): void {
  const tx = TEXT[lang() === 'tr' ? 'tr' : 'en'];
  if (!box) {
    box = el('div', { id: 'blocked', class: 'bans' });
    document.getElementById('bans')?.before(box);
    addEventListener('langchange', () => drawBlocked(blocks));
  }
  box.hidden = blocks.list().length === 0;
  const rows = blocks.list().map((one) => {
    const button = el('button', { type: 'button', class: 'btn small-btn', 'aria-label': `${tx.unblock}: ${one.name}` }, tx.unblock);
    button.addEventListener('click', () => blocks.remove(one));
    return el('li', { class: 'person banned' }, avatarNode(one.avatar ?? undefined, 'person-avatar'), el('span', { class: 'person-name' }, one.name), button);
  });
  box.replaceChildren(el('h4', {}, tx.title), el('ul', { class: 'people' }, ...rows), el('p', { class: 'muted small' }, tx.note));
}

export const safetyLab = (blocks: Blocks): LabHooks => ({
  commands: [{ id: 'safety.state', tab: 'status', run: () => JSON.stringify({ blocked: blocks.list().map((one) => one.name), lastReport: blocks.lastReport }) }],
});
