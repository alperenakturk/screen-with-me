import './drawer.css';
import { el } from '../dom.ts';

/**
 * A drawer beside the video (the feeds, "Pick together"): it slides in on the right edge below the top bar, with no
 * backdrop, so the video stays whole and in sight; on an upright phone it is a sheet under the player, standing on the tab
 * bar. One at a time. Esc closes it while the focus is inside, and the focus goes back to where it came from.
 */
export interface Drawer {
  dialog: HTMLElement;
  body: HTMLElement;
  closeX: HTMLButtonElement;
  close(): void;
}

let open: Drawer | null = null;

export interface DrawerOptions {
  id: string;
  cls: string;
  titleId: string;
  /** The word on ✕. */
  closeWord: string;
  onClose(): void;
  /** Where the window leaves no room at the video's right (a narrow window, an upright tablet) it goes under the video. */
  under?: boolean;
  /** The narrowest it may be (px); it is as wide as the side panel it covers, so no strip of that is left over. */
  least?: number;
}

/** What it needs at the video's right, and under it, to be of use there. */
const RIGHT = 300;
const UNDER = 260;
/** Less than this and a tall thing in it does not fit (a small phone, under the player). */
const SHORT = 480;

export function openDrawer({ id, cls, titleId, closeWord, onClose, under = false, least = 400 }: DrawerOptions): Drawer {
  open?.close();
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const closeX = el('button', { type: 'button', class: 'icon-btn', title: closeWord, 'aria-label': closeWord }, '✕');
  const body = el('div', { class: 'drawer-body' });
  const dialog = el('div', { class: `side-drawer ${cls}`, id, role: 'dialog', 'aria-labelledby': titleId }, body);

  function close(): void {
    dialog.remove();
    document.removeEventListener('keydown', onKey, true);
    removeEventListener('resize', place);
    sizes.disconnect();
    open = null;
    onClose();
    if (opener?.isConnected) opener.focus();
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !dialog.contains(document.activeElement)) return;
    event.stopImmediatePropagation();
    close();
  };
  /** Below the room's top bar on a computer (the drawer covers the side panel, never the video). */
  function place(): void {
    const bar = document.querySelector('.topbar')?.getBoundingClientRect();
    dialog.style.top = bar && bar.height > 0 && bar.bottom < innerHeight / 3 ? `${Math.round(bar.bottom)}px` : '';
    // A phone's tab bar stays usable: the sheet stands on it.
    const tabs = document.querySelector('.ph-tabs')?.getBoundingClientRect();
    const floor = tabs && tabs.height > 0 && tabs.top > innerHeight / 2 ? tabs.top : innerHeight;
    dialog.style.bottom = floor < innerHeight ? `${Math.round(innerHeight - floor)}px` : '';
    // An upright phone's sheet never reaches over the player (nothing of ours over a YouTube player).
    const html = document.documentElement;
    const upright = html.classList.contains('phone') && !html.classList.contains('sideways');
    const playing = document.querySelector('#player .slot:not(.spare) iframe, #player video');
    const player = playing ? document.querySelector('.player-wrap')?.getBoundingClientRect() : undefined;
    const below = player && player.height > 0 && player.bottom < floor ? floor - Math.max(player.bottom, 0) - 4 : 0;
    const low = upright || (under && !!player && innerWidth - player.right < RIGHT && below >= UNDER);
    dialog.classList.toggle('low', low);
    const side = document.querySelector('.side')?.getBoundingClientRect();
    const beside = !low && !!side && side.width > 0 && side.left > innerWidth / 2 && side.right > innerWidth - 60;
    dialog.style.width = beside ? `${Math.max(least, innerWidth - side.left + 8)}px` : '';
    dialog.style.maxHeight = low && below > 0 ? `${Math.round(below)}px` : '';
    // How high it may be: what is inside fits itself to it (`--drawer-h`, `short`), so nothing scrolls.
    const room = low ? (below > 0 ? below : innerHeight * 0.72) : floor - (parseFloat(dialog.style.top) || 0);
    dialog.style.setProperty('--drawer-h', `${Math.floor(room)}px`);
    dialog.classList.toggle('short', room < SHORT);
  }
  closeX.addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  addEventListener('resize', place);
  document.body.append(dialog);
  place();
  // The player finds its size after the window has: the drawer follows it.
  const sizes = new ResizeObserver(place);
  const wrap = document.querySelector('.player-wrap');
  if (wrap) sizes.observe(wrap);
  return (open = { dialog, body, closeX, close });
}
