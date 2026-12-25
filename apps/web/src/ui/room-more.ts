import { menuKeys } from './menu-keys.ts';
import { el } from '../dom.ts';
import { t, type I18nKey } from '../i18n.ts';

import type { SettingsSection } from './settings-dialog.ts';
export type { SettingsSection };

export interface MoreItem {
  icon: string;
  label: I18nKey;
  run: () => void;
  /** Dimmed (shown, not pressable) with this reason as its title. */
  dimmed?: string | null;
  /** Card PARTY1: a switch (the row says On / Off at its end). */
  on?: boolean;
}

/** Card PARTY1: the party lights' switch, as the room hands it to its menus. */
export interface PartySwitch {
  on: () => boolean;
  /** Why I may not switch it (a host-only room), or null. */
  locked: () => string | null;
  flip: () => void;
}

/**
 * The room's "⋯ More" list (card 6, owner's pick C; R9: the room's things only): one place for what used to be spread over the settings dialog,
 * the profile menu and the empty room's card. The computer's top-bar menu and the phone's ⋯ sheet use this same list
 * in the same order.
 */
export function roomMoreItems(deps: {
  openSettings: (section: SettingsSection) => void;
  press: (selector: string) => void;
  /** Opens the games hall (the computer's own anchor under ⋯ More; the phone presses its sheet's 🎮). */
  games: () => void;
  isHost: () => boolean;
  hasItem: () => boolean;
  desktop: boolean;
  /** Card PARTY1: not on the film page (no room of ours to light there). */
  party?: PartySwitch;
  /** Card MB: a keyboard is likely (a mouse is there); a touch-only tablet gets no shortcuts card. */
  keys?: boolean;
}): MoreItem[] {
  // Card 6g.2 (owner: "not in two places"): on a computer the rail's 🎮 is the one way to the games; phones have no rail.
  const items: MoreItem[] = deps.desktop ? [] : [{ icon: '🎮', label: 'more.games', run: deps.games }];
  if (deps.party) items.push({ icon: '', label: 'party', run: deps.party.flip, on: deps.party.on(), dimmed: deps.party.locked() });
  if (deps.isHost()) items.push({ icon: '⏰', label: 'more.filmTime', run: () => deps.openSettings('schedule') });
  items.push(
    { icon: '💾', label: 'more.save', run: () => deps.openSettings('room') },
    { icon: '✨', label: 'more.recap', run: () => deps.press('#recap-open') },
  );
  if (deps.desktop && deps.keys !== false) items.push({ icon: '⌨️', label: 'more.shortcuts', run: () => deps.press('#profile-keys') });
  items.push(
    // The sync test replaces what plays for everyone, so only from an empty room.
    { icon: '🧪', label: 'more.syncTest', run: () => deps.press('#sync-test'), dimmed: deps.hasItem() ? t('more.syncTestBusy') : null },
    { icon: '👑', label: 'more.rules', run: () => deps.openSettings('rules') },
  );
  // R9 (Planner's pick): ⋯ More holds the room's things only. Help, Feedback and Privacy are one small line in the
  // profile menu (on a phone: ⋯ → Profile), the privacy policy also on the join card (L9).
  return items;
}

/** The computer's "⋯ More" menu under its top-bar button. */
export function createRoomMoreMenu(button: HTMLButtonElement, items: () => MoreItem[], place: 'below' | 'beside' = 'below') {
  const pop = el('div', { class: 'room-more-pop', role: 'menu', 'aria-label': t('more.button'), hidden: 'hidden' });
  document.body.append(pop);
  const close = () => {
    pop.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  };
  const open = () => {
    pop.replaceChildren(
      ...items().map((item) => {
        const row = el('button', { type: 'button', class: 'room-more-item', role: 'menuitem' }, el('span', { 'aria-hidden': 'true' }, item.icon), el('span', {}, t(item.label)));
        if (item.on !== undefined) {
          row.setAttribute('role', 'menuitemcheckbox');
          row.setAttribute('aria-checked', String(item.on));
          row.firstElementChild!.className = 'party-ball';
          row.append(el('span', { class: 'room-more-end', 'aria-hidden': 'true' }, t(item.on ? 'settings.on' : 'settings.off')));
        }
        if (item.dimmed) {
          row.setAttribute('aria-disabled', 'true');
          row.title = item.dimmed;
        }
        row.addEventListener('click', () => {
          if (item.dimmed) return;
          close();
          item.run();
        });
        return row;
      }),
    );
    const r = button.getBoundingClientRect();
    pop.hidden = false;
    if (place === 'beside') {
      // UI4: the Shorts rail's ⋯ More: right of the rail where there is room, else left of it; its bottom at the
      // button's, kept inside the window.
      const w = pop.offsetWidth;
      const h = pop.offsetHeight;
      // Never over the video (nothing of ours over the YouTube player): with no room on the right it covers the rail.
      const video = document.querySelector('.player-wrap')?.getBoundingClientRect();
      const leftOf = r.left - 8 - w;
      const left = r.right + 8 + w <= innerWidth - 8 ? r.right + 8 : video && leftOf < video.right ? Math.max(8, innerWidth - 8 - w) : Math.max(8, leftOf);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.right = '';
      pop.style.top = `${Math.round(Math.min(Math.max(8, r.bottom - h), innerHeight - 8 - h))}px`;
    } else {
      pop.style.top = `${Math.round(r.bottom + 6)}px`;
      pop.style.right = `${Math.max(8, Math.round(innerWidth - r.right))}px`;
    }
    button.setAttribute('aria-expanded', 'true');
    keys.focusFirst();
  };
  const keys = menuKeys(pop, button, () => close());
  button.addEventListener('click', () => (pop.hidden ? open() : close()));
  document.addEventListener('pointerdown', (event) => {
    if (!pop.hidden && !pop.contains(event.target as Node) && !button.contains(event.target as Node)) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !pop.hidden) close();
  });
  return { close };
}
