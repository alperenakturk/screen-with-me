import { t, type I18nKey } from '../i18n.ts';
import { debugHooks } from '../debug-lab.ts';
import { el } from '../dom.ts';
import type { Source } from './sources.ts';

/**
 * Card SRCPICK: the compact source picker inside the room's search box ("▶ YouTube ▾" at its left edge). It lists what
 * typed words can search today (YouTube, Vimeo, radio, the web) and says that pasting a link from any site works too.
 * The pick is the same one ⠿'s big tiles make (sources.ts `choose`): for this page only, never stored (card SET1), so
 * a reload is back on YouTube. A menu button: Enter / Space / ↓ / ↑ open it on the current source, ↑ ↓ Home End move,
 * Enter / Space pick, Esc closes (focus back on the button), Tab or a click outside closes. Test Lab `search.source`.
 * Card MUS6: a last item, "📷 Songs from a screenshot" (with a one-line hint), opens MUS5's picture picker
 * (`#shot-pick` in room.ts) instead of choosing a source.
 */
const ITEMS: readonly { id: Source; icon: string; name: I18nKey }[] = [
  { id: 'youtube', icon: '▶', name: 'sources.youtube' },
  { id: 'vimeo', icon: '🎞️', name: 'sources.vimeo' },
  { id: 'radio', icon: '📻', name: 'sources.radio' },
  { id: 'web', icon: '🌐', name: 'srcpick.web' },
];

export interface SourcePickOptions {
  current: () => Source;
  choose: (source: Source) => void;
  /** Vimeo on the server: false shows "not available yet" on its line. */
  vimeoOn: () => boolean | null;
  checkVimeo: () => Promise<boolean>;
}

export function createSourcePick(field: HTMLElement, input: HTMLInputElement, options: SourcePickOptions) {
  const icon = el('span', { class: 'src-pick-icon', 'aria-hidden': 'true' });
  const name = el('span', { class: 'src-pick-name' });
  const button = el(
    'button',
    { type: 'button', id: 'src-pick', class: 'src-pick', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': 'src-pick-menu' },
    icon,
    name,
    el('span', { class: 'src-pick-caret', 'aria-hidden': 'true' }, '▾'),
  );
  const menu = el('div', { id: 'src-pick-menu', class: 'src-pick-menu', role: 'menu' });
  const foot = el('p', { class: 'src-pick-foot' });
  const pop = el('div', { class: 'src-pick-pop' }, menu, foot);
  pop.hidden = true;
  field.prepend(button);
  field.append(pop);

  const sources = ITEMS.map((item) => {
    const row = el(
      'button',
      { type: 'button', role: 'menuitemradio', class: 'src-pick-item', tabindex: '-1', 'data-source': item.id },
      el('span', { class: 'src-pick-icon', 'aria-hidden': 'true' }, item.icon),
      el('span', { class: 'src-pick-label' }),
      el('span', { class: 'src-pick-off' }),
    );
    row.addEventListener('click', () => pick(item.id));
    menu.append(row);
    return row;
  });
  // Card MUS6: the screenshot reader's door (a picker, not a source: no check mark).
  const shotHint = el('span', { class: 'src-pick-hint' });
  const shot = el(
    'button',
    { type: 'button', role: 'menuitem', class: 'src-pick-item src-pick-shot', tabindex: '-1', 'data-shot-open': '' },
    el('span', { class: 'src-pick-icon', 'aria-hidden': 'true' }, '📷'),
    el('span', { class: 'src-pick-label' }, el('span', { class: 'src-pick-shot-name' }), shotHint),
  );
  shot.addEventListener('click', () => {
    close();
    document.querySelector<HTMLInputElement>('#shot-pick')?.click();
  });
  menu.append(shot);
  const items = [...sources, shot];

  /** The box's text starts after the button, whatever its width (the source's name, the language). */
  const pad = () => {
    if (button.offsetWidth) input.style.paddingInlineStart = `${button.offsetWidth + 10}px`;
  };
  new ResizeObserver(pad).observe(button);

  function relabel(): void {
    const now = ITEMS.find((item) => item.id === options.current()) ?? ITEMS[0]!;
    icon.textContent = now.icon;
    name.textContent = t(now.name);
    button.setAttribute('aria-label', t('srcpick.button', { source: t(now.name) }));
    button.title = t('srcpick.button', { source: t(now.name) });
    menu.setAttribute('aria-label', t('srcpick.menu'));
    foot.textContent = t('srcpick.foot');
    shot.querySelector('.src-pick-shot-name')!.textContent = t('srcpick.shot');
    shotHint.textContent = t('srcpick.shotHint');
    sources.forEach((row, i) => {
      const item = ITEMS[i]!;
      row.setAttribute('aria-checked', String(item.id === now.id));
      row.querySelector('.src-pick-label')!.textContent = t(item.name);
      row.querySelector('.src-pick-off')!.textContent = item.id === 'vimeo' && options.vimeoOn() === false ? t('srcpick.off') : '';
    });
    pad();
  }

  const isOpen = () => !pop.hidden;
  function open(focus: 'current' | 'first' | 'last' | 'none' = 'current'): void {
    relabel();
    pop.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    void options.checkVimeo().then(() => isOpen() && relabel());
    const at = focus === 'first' ? 0 : focus === 'last' ? items.length - 1 : Math.max(0, ITEMS.findIndex((item) => item.id === options.current()));
    if (focus !== 'none') items[at]!.focus();
  }
  function close(focusButton = false): void {
    if (!isOpen()) return;
    pop.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (focusButton) button.focus();
  }
  function pick(source: Source): void {
    options.choose(source);
    relabel();
    close();
    // Ready to type the words for the new source.
    input.focus();
  }

  button.addEventListener('click', () => (isOpen() ? close() : open(button.matches(':focus-visible') ? 'current' : 'none')));
  button.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open(event.key === 'ArrowUp' ? 'last' : 'current');
    }
  });
  menu.addEventListener('keydown', (event) => {
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => items[(i + items.length) % items.length]!.focus();
    if (event.key === 'ArrowDown') go(at + 1);
    else if (event.key === 'ArrowUp') go(at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(items.length - 1);
    else if (event.key === 'Escape') close(true);
    else if (event.key === 'Tab') return close();
    else return;
    event.preventDefault();
    // Esc in the menu must not also close something behind it (the results, a panel).
    event.stopPropagation();
  });
  document.addEventListener('pointerdown', (event) => {
    if (isOpen() && !field.contains(event.target as Node)) close();
  });
  addEventListener('langchange', relabel);
  relabel();

  // 🐞 Test Lab (card SRCPICK): the search box's source (an argument picks one: youtube, vimeo, radio, web).
  debugHooks.register('search-source', () => ({
    commands: [
      {
        id: 'search.source',
        tab: 'status',
        run: (arg?: string) => {
          const wanted = ITEMS.find((item) => item.id === arg?.trim());
          if (wanted) pick(wanted.id);
          return JSON.stringify({ source: options.current(), label: name.textContent, open: isOpen(), items: ITEMS.map((item) => item.id) });
        },
      },
    ],
  }));

  return { relabel, close, isOpen };
}
