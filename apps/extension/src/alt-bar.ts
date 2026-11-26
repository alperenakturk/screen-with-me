// Card ALT1 (Alt 1 / Alt 2 builds only): the small bar on the film page while the film plays in its own window / tab.
// Room name, ▶ / ❚❚ state, "🏠 Show room" (to the room's tab) and "✕ Close film". Inside a closed shadow root, so the
// film site's styles and scripts can't change it; every text is set with textContent. The film site's own fullscreen
// hides it (an element in fullscreen covers the page).

import { t } from './i18n.ts';

let host: HTMLElement | null = null;
let stateEl: HTMLElement | null = null;

export function showAltBar(room: string, onHome: () => void, onClose: () => void): void {
  removeAltBar();
  host = document.createElement('div');
  host.setAttribute('data-swm-alt-bar', '');
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    .bar { position: fixed; top: 8px; right: 8px; z-index: 2147483646; display: flex; align-items: center; gap: 6px;
      padding: 4px 6px 4px 10px; border-radius: 999px; background: rgba(12, 14, 30, 0.82); color: #fff;
      font: 13px/1.2 system-ui, sans-serif; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35); opacity: 0.55;
      transition: opacity 0.2s; }
    .bar:hover, .bar:focus-within { opacity: 1; }
    .name { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .state { min-width: 1.2em; text-align: center; }
    button { all: unset; cursor: pointer; padding: 4px 10px; min-height: 24px; border-radius: 999px;
      background: rgba(255, 255, 255, 0.14); color: #fff; font: inherit; }
    button:hover { background: rgba(255, 255, 255, 0.26); }
    button:focus-visible { outline: 2px solid #ffd166; outline-offset: 1px; }
  `;
  const bar = document.createElement('div');
  bar.className = 'bar';
  bar.setAttribute('role', 'toolbar');
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = room ? `🍿 Seatlit · ${room}` : '🍿 Seatlit';
  stateEl = document.createElement('span');
  stateEl.className = 'state';
  stateEl.textContent = '❚❚';
  const home = document.createElement('button');
  home.type = 'button';
  home.textContent = t('altShowRoom');
  home.addEventListener('click', onHome);
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = t('altCloseFilm');
  close.addEventListener('click', onClose);
  bar.append(name, stateEl, home, close);
  root.append(style, bar);
  (document.body ?? document.documentElement).append(host);
}

export function setAltBarState(paused: boolean): void {
  if (stateEl) stateEl.textContent = paused ? '❚❚' : '▶';
}

export function removeAltBar(): void {
  host?.remove();
  host = null;
  stateEl = null;
}
