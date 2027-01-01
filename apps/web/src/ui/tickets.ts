/**
 * Card TICKET1: "Your tickets" on the home page: one for every evening of ten minutes or more with somebody, as in the
 * app. The newest opens by itself once, in the tab that has just left its room. Kept in this browser only (written by
 * ui/evening.ts). Without the video's picture: it would be fetched from YouTube just by looking at our home page.
 */
import { dateOf, dayName, dayOf, howLong, month, names, onlyOne, roomOf, toSend, whatWasOn, type EveningWord } from '@swm/shared/evening-words';
import type { Evening } from '@swm/shared/evenings';
import { isDrawnAvatar } from '@swm/shared/protocol';
import { canShareSheet, isPhoneLayout } from '../device.ts';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { sessionLoad, sessionSave } from '../storage.ts';
import { confirmDialog, copyTextDialog } from './confirm.ts';
import { evenings, SHOW_KEY } from './evening.ts';
import './tickets.css';

const TEXT = {
  en: {
    list: 'Your tickets',
    kept: 'One for every evening with friends. Kept in this browser only.',
    all: 'Show all {n}',
    open: 'Ticket from {date}, {room}, with {who}',
    title: 'That was {day}.',
    best: 'You stayed longest on this one',
    one: 'You watched this',
    talk: 'A whole evening of talking',
    share: 'Share the ticket',
    copied: 'Copied',
    away: 'Throw it away',
    awayAsk: 'Throw this ticket away?',
    awayBody: '{date}, {room}. You can’t get it back.',
    done: 'Done',
  },
  tr: {
    list: 'Biletlerin',
    kept: 'Arkadaşlarınla geçen her akşam için bir tane. Yalnızca bu tarayıcıda saklanır.',
    all: 'Hepsini göster ({n})',
    open: '{date} bileti, {room}, {who} ile',
    title: '{day} böyle geçti.',
    best: 'En uzun bunu izlediniz',
    one: 'Bunu izlediniz',
    talk: 'Baştan sona sohbet',
    share: 'Bileti paylaş',
    copied: 'Kopyalandı',
    away: 'At gitsin',
    awayAsk: 'Bu bilet atılsın mı?',
    awayBody: '{date}, {room}. Geri getiremezsin.',
    done: 'Tamam',
  },
};
/** The words the app's rules ask for (`@swm/shared/evening-words`). */
const WORDS: Record<'en' | 'tr', Record<EveningWord, string>> = {
  en: {
    'evening.time': '{h} h {n} min together',
    'evening.hours': '{h} h together',
    'evening.minutes': '{n} min together',
    'evening.video': '{n} video',
    'evening.videos': '{n} videos',
    'evening.short': '{n} Short',
    'evening.shorts': '{n} Shorts',
    'evening.game': '{n} game',
    'evening.games': '{n} games',
    'evening.best.line': 'The longest: {title}',
    'evening.watched': 'We watched: {title}',
    'evening.with': 'With {who}, {time}',
    'list.and': '{a} and {b}',
  },
  tr: {
    'evening.time': '{h} saat {n} dk birlikte',
    'evening.hours': '{h} saat birlikte',
    'evening.minutes': '{n} dk birlikte',
    'evening.video': '{n} video',
    'evening.videos': '{n} video',
    'evening.short': '{n} Shorts',
    'evening.shorts': '{n} Shorts',
    'evening.game': '{n} oyun',
    'evening.games': '{n} oyun',
    'evening.best.line': 'En uzunu: {title}',
    'evening.watched': 'İzlediğimiz: {title}',
    'evening.with': '{who} ile {time}',
    'list.and': '{a} ve {b}',
  },
};
/** So many lie on the home page before "Show all" (on a phone they lie one below the other). */
const shown = () => (isPhoneLayout() ? 3 : 6);
/** So many faces stand on a ticket, the others are a number. */
const FACES = 5;

const now = () => (lang() === 'tr' ? 'tr' : 'en');
// (One pass: a room's or a video's name with "{n}" in it stays as it is.)
const fill = (text: string, values: Record<string, string | number> = {}) => text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));
const tx = (key: keyof typeof TEXT.en, values?: Record<string, string | number>) => fill(TEXT[now()][key], values);
const say = (key: EveningWord, values?: Record<string, string | number>) => fill(WORDS[now()][key], values);

// (Not `avatarNode`: its file is the room page's own, and sharing it would cost that page a file more.)
const face = ({ avatar }: Evening['people'][number]) => el('span', { class: 'evening-face' }, isDrawnAvatar(avatar) ? el('img', { src: `/avatars/${avatar}.svg`, alt: '', draggable: 'false' }) : (avatar ?? '🙂'));
const faces = (e: Evening, most: number) => {
  const more = e.people.length - most;
  return el('span', { class: 'evening-faces' }, ...e.people.slice(0, most).map(face), ...(more > 0 ? [el('b', {}, `+${more}`)] : []));
};
const day = (e: Evening) => String(dayOf(e).getDate());
const when = (e: Evening) => ({ date: dateOf(e, now()), room: roomOf(e, now()) });

function paper(e: Evening): HTMLElement {
  const on = whatWasOn(e, say);
  return el('div', { class: 'evening-paper' },
    el('div', { class: 'evening-top' },
      el('img', { class: 'evening-stubby', src: '/mascot-happy.svg', alt: '', draggable: 'false' }),
      el('p', { class: 'evening-date' }, el('b', {}, day(e)), ' ', month(e, now())),
      el('p', { class: 'evening-room' }, roomOf(e, now())),
      faces(e, FACES),
      el('p', { class: 'evening-names' }, names(e, say)),
      el('p', { class: 'evening-time' }, el('b', {}, howLong(e, say)), ...(e.best && on ? [el('br'), on] : []))),
    el('div', { class: 'evening-foot' }, ...(e.best ? [el('b', { class: 'small' }, tx(onlyOne(e) ? 'one' : 'best')), el('p', { class: 'evening-best' }, e.best.title)] : [el('p', { class: 'evening-only' }, on ?? tx('talk'))])));
}

async function share(e: Evening, button: HTMLElement): Promise<void> {
  const text = toSend(e, now(), say);
  if (canShareSheet()) return void (await navigator.share({ text }).catch(() => {}));
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = `✓ ${tx('copied')}`;
  } catch {
    await copyTextDialog(tx('share'), text);
  }
}

function open(box: HTMLElement, e: Evening): void {
  const list = evenings();
  const give = el('button', { type: 'button', class: 'btn' }, tx('share'));
  give.addEventListener('click', () => void share(e, give));
  const away = el('button', { type: 'button', class: 'btn evening-away' }, tx('away'));
  away.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: tx('awayAsk'), text: tx('awayBody', when(e)), yes: tx('away'), danger: true, destructive: true }))) return;
    list.forget(e.id);
    renderTickets(box);
    done.click();
  });
  // (In a span: "Done" is the dialog's own button, and throwing the ticket away presses it.)
  const word = el('span', {}, tx('done'));
  const done = { click: () => word.closest('button')?.click() };
  void confirmDialog({ title: tx('title', { day: dayName(e, now()) }), text: '', yes: word, no: false, extra: el('div', { class: 'evening-open' }, paper(e), el('div', { class: 'evening-acts' }, give, away)) });
}

let all = false;
export function renderTickets(box: HTMLElement): void {
  const list = evenings().list();
  box.hidden = list.length === 0;
  const stub = (e: Evening) => {
    const button = el('button', { type: 'button', class: 'evening-stub', 'aria-label': tx('open', { ...when(e), who: names(e, say) }) },
      el('span', { class: 'evening-stub-date' }, el('b', {}, day(e)), month(e, now(), 'short')),
      el('span', { class: 'evening-stub-about' }, el('b', {}, roomOf(e, now())), faces(e, 4)));
    button.addEventListener('click', () => open(box, e));
    return el('li', {}, button);
  };
  const rest = el('button', { type: 'button', id: 'tickets-all', class: 'btn small-btn' }, tx('all', { n: list.length }));
  rest.addEventListener('click', () => {
    const first = shown();
    all = true;
    renderTickets(box);
    box.querySelectorAll<HTMLElement>('.evening-stub')[first]?.focus();
  });
  box.replaceChildren(
    el('h2', {}, tx('list')),
    el('ul', { class: 'evening-list' }, ...(all ? list : list.slice(0, shown())).map(stub)),
    ...(all || list.length <= shown() ? [] : [rest]),
    el('p', { class: 'muted small' }, tx('kept')),
  );
  const fresh = sessionLoad(SHOW_KEY);
  if (!fresh) return;
  sessionSave(SHOW_KEY, '');
  const mine = list.find((e) => e.id === fresh);
  if (mine) open(box, mine);
}
