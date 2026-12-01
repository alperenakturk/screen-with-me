// "How to play" cards for the side games (card GP, Design's `side-games-polish.md` §5): 2–4 picture cards shown the
// first time a game opens (`<game>:howSeen`) and again from the "?" button in the game's own top bar. A layer over the
// game, the same size; the game keeps ticking behind it. ✕ and Esc skip it; ← / → and Enter work while it has the
// focus (it never takes the focus by itself, like the games' own buttons: the room's keys stay the room's). The
// pictures carry no words, so one set serves every language; each game passes its own titles and lines.

import './how-to-play.css';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { addGameKeys } from '../ui/keys.ts';

const TEXT = {
  en: { next: 'Next', play: "Let's play", back: 'Back', skip: 'Skip', open: 'How to play', card: 'Card {n} of {all}' },
  tr: { next: 'İleri', play: 'Hadi oynayalım', back: 'Geri', skip: 'Geç', open: 'Nasıl oynanır', card: 'Kart {n} / {all}' },
} as const;
type Key = keyof (typeof TEXT)['en'];
const t = (key: Key, values: Record<string, number> = {}) =>
  (lang() === 'tr' ? TEXT.tr : TEXT.en)[key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));

export interface HowCard {
  /** Our own static SVG (never user data). */
  art: string;
  title: string;
  line: string;
}

let idCounter = 0;
/** The picture with its ids made unique (two games' cards may share a page). */
function picture(raw: string): HTMLElement {
  const prefix = `htp${++idCounter}-`;
  const svg = raw.replace(/id="([^"]+)"/g, `id="${prefix}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`).replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`);
  const box = el('div', { class: 'htp-art', 'aria-hidden': 'true' });
  box.innerHTML = svg;
  return box;
}

export interface HowToPlay {
  /** The "?" for the game's top bar. */
  button: HTMLButtonElement;
  show(): void;
  close(): void;
  destroy(): void;
}

/**
 * GL7 (local hand tests round 6: at 1000 × 680 the first-time cards hid the Quiz result until Skip): the cards never
 * cover a result card or a running round. While `busy` is true (by default: a result card shows inside `host`) they
 * close; first-time cards closed that way are not marked seen and come back once the game is calm again.
 */
const resultShows = (host: HTMLElement) => !!host.querySelector('.gr-layer:not([hidden])');

/** Mounts the layer into `host` (the game's root box, `position: relative`) and shows it once if `key` is not set. */
export function howToPlay(host: HTMLElement, key: string, cards: () => HowCard[], autoShow = true, busy?: () => boolean): HowToPlay {
  const layer = el('div', { class: 'htp', role: 'dialog', tabindex: '0', 'data-how': '' });
  layer.hidden = true;
  const art = el('div', { class: 'htp-picture' });
  const title = el('b', { class: 'htp-title' });
  const line = el('p', { class: 'htp-line' });
  const dots = el('div', { class: 'htp-dots', 'aria-hidden': 'true' });
  const back = el('button', { type: 'button', class: 'htp-btn htp-back', 'data-how': 'back' });
  const next = el('button', { type: 'button', class: 'htp-btn htp-next', 'data-how': 'next' });
  // THEMEG: one obvious way out: "Skip" in words beside Back / Next (a corner ✕ sat 60 px from the game window's own ✕,
  // and nobody could tell which closed what). Esc still skips.
  const skip = el('button', { type: 'button', class: 'htp-skip', 'data-how': 'skip' });
  layer.append(art, el('div', { class: 'htp-words' }, title, line), dots, el('div', { class: 'htp-actions' }, skip, back, next));
  host.append(layer);
  const button = el('button', { type: 'button', class: 'htp-open', 'data-how': 'open' }, '?');
  // Like the games' own buttons: a press never takes the focus.
  for (const b of [button, back, next, skip]) b.addEventListener('mousedown', (event) => event.preventDefault());

  let index = 0;
  const pictures = new Map<number, HTMLElement>();
  function draw(): void {
    const list = cards();
    index = Math.min(index, list.length - 1);
    const card = list[index]!;
    let pic = pictures.get(index);
    if (!pic) pictures.set(index, (pic = picture(card.art)));
    art.replaceChildren(pic);
    title.textContent = card.title;
    line.textContent = card.line;
    dots.replaceChildren(...list.map((_, i) => el('span', { class: `htp-dot${i === index ? ' on' : ''}` })));
    layer.setAttribute('aria-label', `${t('open')} · ${t('card', { n: index + 1, all: list.length })}`);
    back.textContent = t('back');
    back.hidden = index === 0;
    next.textContent = index === list.length - 1 ? t('play') : t('next');
    skip.textContent = t('skip');
    skip.hidden = index === list.length - 1;
    button.title = t('open');
    button.setAttribute('aria-label', t('open'));
  }
  function show(): void {
    index = 0;
    layer.hidden = false;
    draw();
  }
  /** First-time cards that gave way to a result or a running round (GL7): shown again when the game is calm. */
  let waiting = false;
  const isBusy = () => resultShows(host) || !!busy?.();
  function close(seen = true): void {
    if (layer.hidden) return;
    layer.hidden = true;
    if (seen) save(key, '1');
    if (layer.contains(document.activeElement)) layer.blur();
    // BUG6: a word game takes the keys back when the cards close.
    layer.dispatchEvent(new Event('htp-close', { bubbles: true }));
  }
  function go(step: number): void {
    const all = cards().length;
    if (index + step >= all) return close();
    index = Math.max(0, index + step);
    draw();
  }
  button.addEventListener('click', () => (layer.hidden ? show() : close()));
  next.addEventListener('click', () => go(1));
  back.addEventListener('click', () => go(-1));
  skip.addEventListener('click', () => close());
  const keys: Record<string, () => void> = { Escape: () => close(), ArrowRight: () => go(1), Enter: () => go(1), ArrowLeft: () => go(-1) };
  // Card KB1: while the cards show, their keys work without a click on them (the room's key router asks here first).
  const offKeys = addGameKeys({
    id: 'howToPlay',
    keys: '← / → / Enter / Esc',
    root: host,
    wants: (event) => !layer.hidden && layer.getClientRects().length > 0 && !event.ctrlKey && !event.metaKey && !event.altKey && Object.hasOwn(keys, event.key),
    run: (event) => keys[event.key]?.(),
  });
  layer.addEventListener('keydown', (event) => {
    const fn = Object.hasOwn(keys, event.key) ? keys[event.key] : undefined;
    if (!fn) return;
    // The game's keys: the room never sees them while the cards have the focus.
    event.preventDefault();
    event.stopPropagation();
    fn();
  });
  const onLang = () => !layer.hidden && draw();
  addEventListener('langchange', onLang);
  draw();
  // GL7: a result showing or a round starting closes the cards (never over them); the game's state comes after the
  // cards mount, so this watches the game's phase and its result layer.
  const yieldToGame = () => {
    if (isBusy()) {
      if (!layer.hidden) {
        if (!load(key)) waiting = true;
        close(false);
      }
    } else if (waiting && layer.hidden && host.isConnected) {
      waiting = false;
      if (!load(key)) show();
    }
  };
  const watch = new MutationObserver(yieldToGame);
  watch.observe(host, { subtree: true, attributes: true, attributeFilter: ['hidden', 'data-phase'] });
  if (autoShow && !load(key)) {
    if (isBusy()) waiting = true;
    else show();
  }
  return {
    button,
    show,
    close: () => close(),
    destroy: () => {
      watch.disconnect();
      offKeys();
      removeEventListener('langchange', onLang);
      layer.remove();
    },
  };
}

/**
 * GP2 (one "How to play" pattern for every game): the tables (Classics boards, Sea Battle, Quiz, Draw & Guess) get the
 * side games' picture cards, shown the first time (`key`) and from a "?" in the game window's head (its slot, beside
 * "Change game"), on a phone too (QA2); the game's own top bar (`bar`) only when there is no window head.
 * Automated browsers see them only with `opt:tableHow` = '1' (the other harnesses would be covered).
 */
export function tableHowTo(app: HTMLElement, key: string, cards: () => HowCard[], busy?: () => boolean): HowToPlay {
  const auto = !navigator.webdriver || load('opt:tableHow') === '1';
  const how = howToPlay(app, key, cards, auto, busy);
  how.button.classList.add('btn', 'small-btn', 'htp-head');
  // GT1: "❓ How to play" in words beside the head's other buttons whenever they fit (stage.ts `fitHeadLabels`), else ❓.
  const words = el('span', { class: 'game-head-text' });
  const label = () => (words.textContent = ` ${t('open')}`);
  label();
  how.button.replaceChildren(el('span', { 'aria-hidden': 'true' }, '❓'), words);
  addEventListener('langchange', label);
  // QA2 (B2's sweep), QA2-W (0.9.97.124): the "?" is in the game window's head on every device (it sat in each game's
  // body, alone in a row on some); with no game window around it (a test page) it goes at the top of the game.
  const slot = app.closest('#game-stage')?.querySelector('.game-head-slot');
  if (slot) slot.prepend(how.button);
  else app.prepend(how.button);
  // The head has one more button now: the window measures again whether its words fit.
  app.dispatchEvent(new Event('swm-game-size', { bubbles: true }));
  const destroy = how.destroy;
  return {
    ...how,
    destroy: () => {
      destroy();
      removeEventListener('langchange', label);
      how.button.remove();
    },
  };
}

/**
 * The only reset a solo idle game has (owner, 4 Nov 2026: Snack Bar and Window Garden have no "close", at most a
 * reset to zero): a small ↺ beside "?" in the game's top bar that asks first, then calls `reset`.
 */
export function restartButton(texts: () => { label: string; title: string; text: string; yes: string }, reset: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'htp-open sg-restart';
  button.textContent = '↺';
  const label = () => {
    button.title = texts().label;
    button.setAttribute('aria-label', texts().label);
  };
  label();
  addEventListener('langchange', label);
  button.addEventListener('click', async () => {
    const { confirmDialog } = await import('../ui/confirm.ts');
    const words = texts();
    if (await confirmDialog({ icon: '↺', title: words.title, text: words.text, yes: words.yes, danger: true })) reset();
  });
  return button;
}
