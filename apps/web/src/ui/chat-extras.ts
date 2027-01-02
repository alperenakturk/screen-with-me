// Card CHAT1 (a lazy chunk, loaded as the chat starts: the room page's size budget): @mentions and emoji reactions on
// chat messages. The chat panel (chat.ts) calls `decorate` for every message line it draws; this chunk adds the
// mention highlight, the reaction chips under the bubble and the "add a reaction" button, the @ suggestions above the
// box and the reaction picker. Nothing here is written with innerHTML: names and texts go in as text nodes.
import './chat-extras.css';
import './chat-menu.css';
import { CHAT_REACTIONS, REACTIONS, type ChatMessage, type ChatReact, type ClientMessage, type Member, type Reaction } from '@swm/shared/protocol';
import { mentionMatches, mentionParts, mentionQuery, mentions } from '@swm/shared/mention';
import { el } from '../dom.ts';
import type { avatarNode } from './avatar.ts';
import { lang, t } from '../i18n.ts';
import '../i18n-more.ts';
import type { menuKeys } from './menu-keys.ts';
import type { confirmDialog } from './confirm.ts';
import { debugHooks } from '../debug-lab.ts';
import { musicCard, musicListIn } from './music-link.ts';

const TEXT = {
  en: {
    add: 'Add a reaction',
    picker: 'Reactions',
    more: 'More emojis',
    react: 'React with {e} ({n})',
    undo: 'Take back your {e} ({n})',
    people: 'People to mention',
    custom: 'custom emoji',
  },
  tr: {
    add: 'Tepki ekle',
    picker: 'Tepkiler',
    more: 'Daha çok emoji',
    react: '{e} ile tepki ver ({n})',
    undo: '{e} tepkini geri al ({n})',
    people: 'Bahsedilecek kişiler',
    custom: 'özel emoji',
  },
};
type Key = keyof typeof TEXT.en;
const tx = (key: Key, vars: Record<string, string | number> = {}) =>
  TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

/** What the room gives the chat for this (people, custom emojis). */
export interface ChatLink {
  members: () => Member[];
  /** A drawn emoji or custom emoji (null: that custom emoji is not in the room any more). */
  content: (emoji?: string, sticker?: string) => HTMLElement | null;
  /** The room's custom emoji ids, oldest first. */
  stickers: () => string[];
}

/** Helpers the room already has (handed over, not imported: the room page's chunk split stays as it was). */
export interface ChatTools {
  avatarNode: typeof avatarNode;
  menuKeys: typeof menuKeys;
  confirmDialog: typeof confirmDialog;
}

/**
 * The quick bar, as in messaging apps (owner, 2 Dec 2026: "okay, I'll be there in 5" → 👌): one tap, no typing. Its
 * "+" opens every emoji of the emoji bar (hands without a tone) and the room's custom emojis.
 */
const QUICK: readonly Reaction[] = ['👍', '❤️', '😂', '😮', '😢', '🙏', '👌'];

export function createChatExtras(o: {
  list: HTMLUListElement;
  input: HTMLInputElement;
  send: (message: ClientMessage) => void;
  myId: () => string | null;
  isMe: (by: Member) => boolean;
  reacts: Map<string, ChatReact[]>;
  link: ChatLink;
  /** The newest room message that can get a reaction (Test Lab). */
  newest: () => ChatMessage | undefined;
  tools: ChatTools;
  /** The chat panel itself (its Test Lab commands live here: the room's JS budget). */
  chat: { history(): unknown; gameLines(): unknown; deleteState(): { mine: string | null; deleted: number } };
}) {
  const { list, input, send, link, reacts } = o;
  const { avatarNode, menuKeys, confirmDialog } = o.tools;
  const myName = () => link.members().find((m) => m.id === o.myId())?.name ?? null;

  const mentionsMe = (message: ChatMessage): boolean => !message.deleted && !o.isMe(message.by) && mentions(message.text, myName());

  // ── Mentions in a drawn line ──────────────────────────────────────────────────────────────────────────────────
  function highlight(text: HTMLElement): void {
    const names = link.members().map((m) => m.name);
    const me = myName();
    for (const node of [...text.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const parts = mentionParts(node.textContent ?? '', names);
      if (!parts.some((p) => p.name)) continue;
      node.replaceWith(...parts.map((p) => (p.name ? el('span', { class: p.name === me ? 'mention me' : 'mention' }, p.text) : p.text)));
    }
  }

  // ── Reactions ─────────────────────────────────────────────────────────────────────────────────────────────────
  function chips(message: ChatMessage): HTMLElement | null {
    const r = reacts.get(message.id) ?? [];
    const row = el('div', { class: 'chat-reacts' });
    for (const one of r) {
      const sticker = one.k.startsWith('s:') ? one.k.slice(2) : undefined;
      const shown = sticker ? link.content(undefined, sticker) : el('span', {}, one.k);
      if (!shown) continue;
      const label = sticker ? tx('custom') : one.k;
      const title = tx(one.me ? 'undo' : 'react', { e: label, n: one.n });
      const chip = el('button', { type: 'button', class: 'chat-react', 'aria-pressed': String(!!one.me), title, 'aria-label': title }, shown, el('span', { class: 'chat-react-n' }, String(one.n)));
      chip.addEventListener('click', () => send(sticker ? { t: 'chat-react', id: message.id, sticker } : { t: 'chat-react', id: message.id, emoji: one.k as Reaction }));
      row.append(chip);
    }
    return row.childElementCount ? row : null;
  }

  function addButton(message: ChatMessage): HTMLElement {
    const b = el('button', { type: 'button', class: 'chat-react-add', 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: tx('add'), 'aria-label': tx('add') }, '☺+');
    b.addEventListener('click', (event) => {
      event.stopPropagation();
      if (pickFor?.button === b) closePicker();
      else openPicker(message, b, false);
    });
    return b;
  }

  /** Adds the mention highlight, the reaction chips and the add button to a drawn message line. */
  function decorate(line: HTMLElement, message: ChatMessage): void {
    if (message.deleted) return;
    const text = line.querySelector<HTMLElement>('.chat-text');
    if (text) highlight(text);
    if (mentionsMe(message)) line.classList.add('mention-me');
    // Card MUS2: a Spotify / Apple Music / TIDAL list link gets the card with the ways that work.
    const service = message.text ? musicListIn(message.text) : null;
    if (service) line.querySelector('.chat-body')?.append(musicCard(service));
    // Private messages are never stored, so they can't keep reactions.
    if (message.to) return;
    const row = chips(message);
    if (row) line.querySelector('.chat-body')?.append(row);
    const add = addButton(message);
    if (line.classList.contains('me')) line.prepend(add);
    else line.append(add);
  }

  /** A message's reactions changed: its chips are drawn again in place (the reader's place kept). */
  function refresh(id: string, message: ChatMessage | undefined): void {
    const line = list.querySelector<HTMLElement>(`.chat-line[data-id="${CSS.escape(id)}"]`);
    if (!line || !message) return;
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    line.querySelector('.chat-reacts')?.remove();
    const row = chips(message);
    if (row) line.querySelector('.chat-body')?.append(row);
    if (atBottom) list.scrollTop = list.scrollHeight;
  }

  // The picker: the emoji bar's first pages and the room's custom emojis, under the ☺+ that opened it, inside the
  // chat panel (never over the video), arrow keys between the items (menuKeys), Esc back to the button.
  const picker = el('div', { class: 'chat-react-pick', role: 'menu', hidden: '' });
  document.body.append(picker);
  let pickFor: { message: ChatMessage; button: HTMLElement } | null = null;
  let opener: HTMLElement | null = null;
  const keys = menuKeys(picker, { focus: () => opener?.isConnected && opener.focus() } as unknown as HTMLElement, () => closePicker());
  function closePicker(): void {
    picker.hidden = true;
    pickFor?.button.setAttribute('aria-expanded', 'false');
    pickFor?.button.closest('.chat-line')?.classList.remove('pick-open');
    pickFor = null;
  }
  function openPicker(message: ChatMessage, button: HTMLElement, full: boolean, over: HTMLElement | null = null): void {
    closePicker();
    pickFor = { message, button };
    opener = button;
    picker.setAttribute('aria-label', tx('picker'));
    picker.classList.toggle('quick', !full);
    const item = (shown: Node | string, label: string, pick: ClientMessage) => {
      const b = el('button', { type: 'button', role: 'menuitem', class: 'chat-react-item', title: label, 'aria-label': label }, shown);
      b.addEventListener('click', () => {
        send(pick);
        closePicker();
        if (opener?.isConnected) opener.focus();
      });
      return b;
    };
    const more = el('button', { type: 'button', role: 'menuitem', class: 'chat-react-item chat-react-more', title: tx('more'), 'aria-label': tx('more') }, '+');
    more.addEventListener('click', () => {
      openPicker(message, button, true, over);
    });
    picker.replaceChildren(
      ...(full ? [...new Set([...CHAT_REACTIONS, ...REACTIONS])] : QUICK).map((e) => item(e, e, { t: 'chat-react', id: message.id, emoji: e })),
      ...(full
        ? link.stickers().flatMap((s) => {
            const shown = link.content(undefined, s);
            return shown ? [item(shown, tx('custom'), { t: 'chat-react', id: message.id, sticker: s })] : [];
          })
        : [more]),
    );
    picker.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.closest('.chat-line')?.classList.add('pick-open');
    // Below the whole message (its chips included, so none is covered), centred on the ☺+; above it near the bottom.
    // A long press puts the quick bar over the message (its menu goes under it).
    const b = (over ?? button).getBoundingClientRect();
    const line = (button.closest('.chat-line') ?? button).getBoundingClientRect();
    place(picker, new DOMRect(b.left, Math.min(b.top, line.top), b.width, Math.max(b.bottom, line.bottom) - Math.min(b.top, line.top)), !!over);
    keys.focusFirst();
  }
  /** Under (or above, near the bottom) the anchor, inside the chat list's box. */
  function place(pop: HTMLElement, r: DOMRect, above = false): void {
    const box = list.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const min = Math.max(8, box.left + 4);
    const max = Math.max(min, Math.min(window.innerWidth - 8, box.right - 4) - w);
    pop.style.left = `${Math.max(min, Math.min(max, r.left + r.width / 2 - w / 2))}px`;
    const up = above || r.bottom + 6 + h > window.innerHeight - 8;
    pop.style.top = `${up ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
  }
  document.addEventListener('pointerdown', (event) => {
    if (pickFor && !picker.contains(event.target as Node) && !pickFor.button.contains(event.target as Node)) closePicker();
    if (!pop.hidden && !pop.contains(event.target as Node) && event.target !== input) closeMentions();
  });
  list.addEventListener('scroll', () => pickFor && closePicker(), { passive: true });
  window.addEventListener('resize', () => {
    if (pickFor) closePicker();
    closeMentions();
  });

  // ── MSG1's message menu ("Delete for everyone"; moved here from chat.ts by CHAT1, the room's JS budget) ─────────
  // The ⋯ on hover or focus on a computer, a long press on a phone: my own messages, and anyone's room message for the
  // host (chat.ts decides who gets a ⋯). The server checks again and has the last word.
  const menuItem = el('button', { type: 'button', role: 'menuitem', class: 'chat-menu-item' });
  const menu = el('div', { class: 'chat-menu', role: 'menu', hidden: '' }, menuItem);
  document.body.append(menu);
  let menuFor: { message: ChatMessage; button: HTMLElement } | null = null;
  const closeMenu = () => {
    menu.hidden = true;
    menuFor?.button.setAttribute('aria-expanded', 'false');
    menuFor?.button.closest('.chat-line')?.classList.remove('menu-open');
    menuFor = null;
  };
  // Esc gives the focus back to the ⋯ that opened the menu (menuKeys focuses this stand-in after closing).
  let menuOpener: HTMLElement | null = null;
  const menuKeysOf = menuKeys(menu, { focus: () => menuOpener?.isConnected && menuOpener.focus() } as unknown as HTMLElement, closeMenu);
  // The menu opens under its anchor (the ⋯, or the bubble after a long press) and stays inside the chat panel, so it
  // never reaches over the video (QA1 first look).
  function openMenu(message: ChatMessage, button: HTMLElement, anchor: HTMLElement = button): void {
    closeMenu();
    if (!button.isConnected) return;
    menuFor = { message, button };
    menuOpener = button;
    menuItem.textContent = t('chat.delete');
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.closest('.chat-line')?.classList.add('menu-open');
    const r = anchor.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    const mine = !!button.closest('.chat-line.me');
    const min = Math.max(8, box.left + 4);
    const max = Math.min(window.innerWidth - 8, box.right - 4) - w;
    const left = Math.max(min, Math.min(max, mine ? r.right - w : r.left));
    const top = r.bottom + 4 + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 4) : r.bottom + 4;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menuKeysOf.focusFirst();
  }
  menuItem.addEventListener('click', () => {
    const target = menuFor;
    closeMenu();
    if (target) void askDelete(target.message, target.button);
  });
  async function askDelete(message: ChatMessage, focusBack: HTMLElement): Promise<void> {
    const yes = await confirmDialog({ icon: '🗑', title: t('chat.deleteTitle'), text: t('chat.deleteText'), yes: t('chat.deleteYes'), danger: true, destructive: true });
    if (yes) send({ t: 'chat-delete', id: message.id });
    else if (focusBack.isConnected) focusBack.focus();
  }
  document.addEventListener('pointerdown', (event) => {
    if (menuFor && !menu.contains(event.target as Node) && !menuFor.button.contains(event.target as Node)) closeMenu();
  });
  list.addEventListener('scroll', () => menuFor && closeMenu(), { passive: true });
  window.addEventListener('resize', () => menuFor && closeMenu());

  // ── @ suggestions above the box ──────────────────────────────────────────────────────────────────────────────
  const pop = el('ul', { class: 'mention-pop', role: 'listbox', id: 'mention-pop', hidden: '' });
  document.body.append(pop);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', 'mention-pop');
  let options: { name: string; node: HTMLElement }[] = [];
  let active = 0;
  function closeMentions(): void {
    if (pop.hidden) return;
    pop.hidden = true;
    options = [];
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function mark(): void {
    options.forEach((op, i) => op.node.setAttribute('aria-selected', String(i === active)));
    const id = options[active]?.node.id;
    if (id) input.setAttribute('aria-activedescendant', id);
  }
  function choose(name: string): void {
    const caret = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, caret);
    const at = before.lastIndexOf('@');
    if (at < 0) return;
    const insert = `@${name} `;
    const next = input.value.slice(0, at) + insert + input.value.slice(caret).replace(/^ /, '');
    if (next.length > input.maxLength && input.maxLength > 0) return;
    input.value = next;
    const pos = at + insert.length;
    input.setSelectionRange(pos, pos);
    closeMentions();
    input.focus();
  }
  function suggest(): void {
    const caret = input.selectionStart ?? input.value.length;
    const typed = input.selectionStart === input.selectionEnd ? mentionQuery(input.value.slice(0, caret)) : null;
    const people = link.members();
    const names = typed === null ? [] : mentionMatches(typed, people.map((m) => m.name), myName());
    if (!names.length) return closeMentions();
    active = 0;
    options = names.map((name, i) => {
      const who = people.find((m) => m.name === name);
      const node = el('li', { class: 'mention-option', role: 'option', id: `mention-op-${i}` }, avatarNode(who?.avatar, 'mention-avatar'), el('span', {}, name));
      // pointerdown, not click: the box keeps the focus (and the caret) while a name is picked.
      node.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        choose(name);
      });
      return { name, node };
    });
    pop.setAttribute('aria-label', tx('people'));
    pop.replaceChildren(...options.map((op) => op.node));
    pop.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    mark();
    const r = input.getBoundingClientRect();
    pop.style.minWidth = `${Math.min(260, r.width)}px`;
    pop.style.left = `${Math.max(8, r.left)}px`;
    pop.style.top = `${Math.max(8, r.top - pop.offsetHeight - 6)}px`;
  }
  input.addEventListener('input', suggest);
  input.addEventListener('blur', () => setTimeout(closeMentions, 120));
  // Capture: the box's own Esc (leave a private chat) and Enter (send) wait while the list is open.
  input.addEventListener(
    'keydown',
    (event) => {
      if (pop.hidden || !options.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') active = (active + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
      else if (event.key === 'Enter' || event.key === 'Tab') choose(options[active]!.name);
      else if (event.key === 'Escape') closeMentions();
      else return;
      event.preventDefault();
      event.stopImmediatePropagation();
      mark();
    },
    true,
  );

  // Test Lab: try the suggestions and a reaction without a second person typing.
  debugHooks.register('chat-extras', () => ({
    commands: [
      // CH1, GN1 and MSG1's commands (their titles are in ui/lab-texts.ts), moved here from room.ts by CHAT1.
      { id: 'chat.history', tab: 'status', run: () => JSON.stringify(o.chat.history()) },
      // GN1: the chat's "opened a table" lines (table, game, who, closed, Join shown).
      { id: 'chat.gameInvite', tab: 'status', run: () => JSON.stringify(o.chat.gameLines()) },
      {
        id: 'chat.fill',
        tab: 'friends',
        run: () => {
          send({ t: 'lab', op: 'chat-fill' });
          return 'sent';
        },
      },
      {
        // MSG1: delete my newest message for everyone (no question asked); what was sent and how many lines read "deleted".
        id: 'chat.delete',
        tab: 'status',
        run: () => {
          const { mine, deleted } = o.chat.deleteState();
          if (mine) send({ t: 'chat-delete', id: mine });
          return JSON.stringify({ sent: mine, deleted });
        },
      },
      {
        id: 'chat.mention',
        tab: 'status',
        title: { en: 'Chat: type "@…" (who is suggested)', tr: 'Sohbet: "@…" yaz (kimler öneriliyor)' },
        help: { en: 'Types the text into the chat box (default "@") and lists the names offered; nothing is sent.', tr: 'Yazıyı sohbet kutusuna yazar (yoksa "@") ve önerilen adları listeler; bir şey gönderilmez.' },
        run: (arg?: string) => {
          const newest = o.newest();
          return JSON.stringify({ suggestions: type(arg || '@'), newestMentionsMe: newest ? mentionsMe(newest) : null, highlighted: list.querySelectorAll('.mention').length });
        },
      },
      {
        id: 'chat.react',
        tab: 'status',
        title: { en: 'Chat: react to the newest message', tr: 'Sohbet: en yeni mesaja tepki ver' },
        help: { en: 'Puts 😂 (or the emoji you type) on the newest message; again takes it back. Shows the counts.', tr: 'En yeni mesaja 😂 (ya da yazdığın emojiyi) koyar; tekrar basınca geri alır. Sayıları gösterir.' },
        run: (arg?: string) => {
          const newest = o.newest();
          if (newest) send({ t: 'chat-react', id: newest.id, emoji: (arg || '😂') as Reaction });
          return JSON.stringify({ sent: newest?.id ?? null, reacts: [...reacts].map(([id, r]) => ({ id, r })), ...state() });
        },
      },
    ],
  }));

  function state() {
    return { suggestions: options.map((op) => op.name), picker: !picker.hidden, pickerItems: picker.childElementCount };
  }
  function type(value: string): string[] {
    input.focus();
    input.value = value;
    input.setSelectionRange(value.length, value.length);
    suggest();
    return options.map((op) => op.name);
  }

  return {
    /** MSG1: the ⋯ was pressed (again: closes). */
    toggleMenu(message: ChatMessage, button: HTMLElement): void {
      if (menuFor?.button === button) closeMenu();
      else openMenu(message, button);
    },
    /** A long press on a touch screen: the quick bar over a room message, MSG1's menu under one I may delete. */
    longPress(message: ChatMessage, line: HTMLElement, canDelete: boolean): void {
      const add = line.querySelector<HTMLElement>('.chat-react-add');
      const body = line.querySelector<HTMLElement>('.chat-body') ?? line;
      if (add && !message.to) openPicker(message, add, false, body);
      if (canDelete) openMenu(message, line.querySelector<HTMLElement>('.chat-more') ?? line, body);
    },
    /** MSG1: the message was deleted: its open menu goes. */
    closeMenu(id: string): void {
      if (menuFor?.message.id === id) closeMenu();
    },
    decorate,
    refresh,
    mentionsMe,
    /** Test Lab / harness: what the suggestion list offers now, and the picker. */
    state,
    /** Test Lab / harness: type into the box as a person would (the suggestion list follows). */
    type,
  };
}

export type ChatExtras = ReturnType<typeof createChatExtras>;
