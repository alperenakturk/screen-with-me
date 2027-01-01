// Card APP31: "Pick together" on the site (the phone app has it since APP17). Everyone gets the same cards and says yes or
// no in secret; the first video all of them want starts for the room (the server decides, `shared/both.ts`; where I am in
// it: `shared/both-view.ts`, the app's own rules). It stands in the drawer beside the video, never over it. The others are
// asked where the room's notes go ("Pick a video with Sam · Join in"), and the Queue's button says it for as long as it
// runs. A lazy chunk with its own texts and styles (the room page's size budget). Test Lab: `both.*`.
import './both.css';
import { type BothCard } from '@swm/shared/both';
import { answered, bothView, cardsOf, nextCard, queueCards, wanted, type MyBoth } from '@swm/shared/both-view';
import { personOf, type ClientMessage, type Member, type QueueItem, type ServerMessage } from '@swm/shared/protocol';
import { formatDuration, normalizeQuery, parseSearchAnswer, wordsRequest, type SearchAnswer, type SearchError } from '@swm/shared/youtube-search';
import type { LabHooks } from '../debug-lab.ts';
import { hasMouse } from '../device.ts';
import { el } from '../dom.ts';
import { lang, t } from '../i18n.ts';
import { foundTitle } from '../media-info.ts';
import { avatarNode } from './avatar.ts';
import { openDrawer, type Drawer } from './drawer.ts';
import { flashHint } from './hint.ts';
import { LAB_CARDS } from './lab-cards.ts';
import { ytLogo } from './yt-logo.ts';

/** This chunk's own words (EN + TR; `check-game-text.mjs` checks the keys match). */
const TEXT = {
  en: {
    close: 'Close',
    lead: 'Everyone gets the same cards and says yes or no in secret. The first one you all want starts by itself.',
    what: 'What should the cards be about?',
    words: 'Something else',
    go: 'Find',
    queue: 'The {n} videos in the queue',
    looking: 'Looking for videos…',
    none: 'Nothing found. Try other words.',
    failed: 'Search does not answer right now. Try again in a moment.',
    quota: 'Search is full for today. Put two videos in the queue, then pick from them here.',
    party: 'Party songs',
    karaoke: 'Karaoke',
    standup: 'Stand-up',
    animals: 'Funny animals',
    films: 'Short films',
    calm: 'Calm music',
    picking: 'Pick a video with {name}',
    pickingMore: 'Pick a video with {name} and {n} more',
    waiting: 'Your cards are waiting',
    join: 'Join in',
    later: 'Not now',
    yes: 'Yes',
    no: 'No',
    back: 'The card before',
    count: 'Card {n} of {all}',
    secret: 'Only you see your answers',
    nobody: 'Nobody else is in yet',
    keys: 'Or press ← for no and → for yes.',
    all: 'Those were all the cards',
    allBody: 'These are the ones you want. As soon as everyone wants the same one, it starts.',
    allNone: 'You said no to every one. You can go through them again.',
    alone: 'You said yes to these. Nobody else has joined in yet; your friends can press “Join in” in the room.',
    again: 'Go through them again',
    leave: 'Stop picking',
    over: 'No card that you all want',
    overBody: 'Try it with cards about something else.',
    fresh: 'New cards',
    match: 'You all said yes!',
    matchTwo: 'You both said yes!',
    lost: 'That did not go through. Try again.',
  },
  tr: {
    close: 'Kapat',
    lead: 'Herkese aynı kartlar gelir, herkes gizlice evet ya da hayır der. Hepinizin istediği ilk video kendiliğinden başlar.',
    what: 'Kartlar ne hakkında olsun?',
    words: 'Başka bir şey',
    go: 'Bul',
    queue: 'Sıradaki {n} video',
    looking: 'Videolar aranıyor…',
    none: 'Bir şey bulunamadı. Başka kelimeler dene.',
    failed: 'Arama şu an cevap vermiyor. Biraz sonra yeniden dene.',
    quota: 'Bugünlük arama hakkı doldu. Sıraya iki video ekle, sonra buradan onların arasından seçin.',
    party: 'Parti şarkıları',
    karaoke: 'Karaoke',
    standup: 'Stand-up',
    animals: 'Komik hayvanlar',
    films: 'Kısa filmler',
    calm: 'Sakin müzik',
    picking: '{name} ile video seç',
    pickingMore: '{name} ve {n} kişiyle video seç',
    waiting: 'Kartların bekliyor',
    join: 'Katıl',
    later: 'Şimdi değil',
    yes: 'Evet',
    no: 'Hayır',
    back: 'Önceki kart',
    count: '{all} karttan {n}. kart',
    secret: 'Cevaplarını yalnızca sen görürsün',
    nobody: 'Senden başka katılan yok',
    keys: 'Klavyede ← hayır, → evet demek.',
    all: 'Kartlar bu kadardı',
    allBody: 'Senin istediklerin bunlar. Herkes aynı videoyu istediği anda başlar.',
    allNone: 'Hepsine hayır dedin. İstersen baştan bakabilirsin.',
    alone: 'Bunlara evet dedin. Henüz başka katılan yok; arkadaşların odada “Katıl”a basabilir.',
    again: 'Baştan bak',
    leave: 'Seçmeyi bırak',
    over: 'Hepinizin istediği bir kart çıkmadı',
    overBody: 'Başka bir konuda kartlarla deneyin.',
    fresh: 'Yeni kartlar',
    match: 'Hepiniz evet dediniz!',
    matchTwo: 'İkiniz de evet dediniz!',
    lost: 'Bu gönderilemedi. Yeniden dene.',
  },
};
const tx = () => TEXT[lang() === 'tr' ? 'tr' : 'en'];
const IDEAS = ['party', 'karaoke', 'standup', 'animals', 'films', 'calm'] as const;
const WHY: Record<SearchError, 'failed' | 'quota'> = { quota: 'quota', off: 'failed', busy: 'failed', failed: 'failed' };

/** So long the question stays beside (or, for a video file, on) the video; the Queue's button keeps saying it. */
const ASK_MS = 30_000;
/** So long the ticket stands whole before the video is all there is. */
const MATCH_MS = 2200;
/** One clear dot: the picture's dark background shows through it. */
const NO_PICTURE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
/** Pushed so far (a part of the card's width), or thrown so fast (px / ms), it is an answer. */
const FAR = 0.26;
const FAST = 0.7;

export interface BothRoom {
  send(message: ClientMessage): boolean;
  me(): string | null;
  members(): readonly Member[];
  queue(): readonly QueueItem[];
  /** False where only the host chooses videos and that is not me. */
  may(): boolean;
  playing(): QueueItem | null;
  /** Out of the full screen: the cards stand beside the video. */
  leaveFull(): unknown;
  /** The sound of an invitation (the room's own sounds: importing them here would split the room's chunk). */
  ring(): void;
  /** The room's clock, the same for everybody (ui/hand.ts). */
  now(): number;
  /** Somebody I blocked for me. */
  blocked(member: Member): boolean;
}

let room: BothRoom;
let both: MyBoth | null = null;
let drawer: Drawer | null = null;
/** The card I look at: another one than the next without an answer only after I went back. */
let at: number | null = null;
/** Who took part: the room forgets it with the round. */
let crew: string[] = [];
let match: BothCard | null = null;
/** The round I was asked about (answered, or the question ran out). */
let asked = '';
let note: 'looking' | 'none' | 'failed' | 'quota' | null = null;
let words = '';
/** A card is on its way out. */
let going = false;

/** The people of the room, each once: my own other tabs and TVs left out. */
function people(): Member[] {
  const me = room.members().find((m) => m.id === room.me());
  return room.members().filter((m) => !m.tv && (m === me || !me || personOf(m) !== personOf(me)));
}
const queued = () => queueCards(room.queue().map((item) => ({ ...item, title: foundTitle(item) })));
const view = () => bothView({ both, members: people(), me: room.me() });
const pickingWords = (who: readonly Member[]) => (who.length > 1 ? tx().pickingMore.replace('{n}', String(who.length - 1)) : tx().picking).replace('{name}', () => who[0]!.name);

function say(message: ClientMessage): boolean {
  const sent = room.send(message);
  if (!sent && drawer) flashHint(drawer.dialog, tx().lost, 3500);
  return sent;
}

/** Everything the room says about a round comes here (`null`: a new connection, whose round follows by itself). */
export function bothCame(message: Extract<ServerMessage, { t: 'both' }> | null, ctx: BothRoom): void {
  room = ctx;
  const mine = both?.mine ?? null;
  const last = both?.round.id;
  both = message?.both ? { round: message.both, mine: message.mine ?? null } : null;
  if (both) crew = both.round.in;
  if (both?.round.id !== last) at = null;
  if (message?.found && drawer && mine !== null) {
    match = message.found;
    const shown = drawer;
    setTimeout(() => {
      match = null;
      if (drawer === shown) shown.close();
    }, MATCH_MS);
  }
  if (both) note = null;
  draw();
  button();
  ask();
}

/** The Queue's button says what runs. */
function button(): void {
  const open = document.querySelector<HTMLElement>('#both-open');
  if (!open) return;
  const now = view();
  const text = now.kind === 'join' ? pickingWords(now.who) : now.kind === 'cards' ? tx().waiting : t('both.title');
  open.lastElementChild!.textContent = text;
  open.classList.toggle('on', now.kind !== 'start');
}

/** "Pick a video with Sam · Join in / Not now", where the room's notes go (room.ts `placeNotices`). */
function ask(): void {
  const now = view();
  const old = document.getElementById('both-invite');
  const id = both?.round.id ?? '';
  if (now.kind !== 'join' || drawer || (asked === id && !old)) return old?.remove();
  const text = pickingWords(now.who);
  if (old?.dataset.round === id) {
    old.firstElementChild!.textContent = text;
    return;
  }
  old?.remove();
  asked = id;
  const join = el('button', { type: 'button', class: 'btn small-btn primary', id: 'both-join' }, tx().join);
  const later = el('button', { type: 'button', class: 'btn small-btn', id: 'both-later' }, tx().later);
  const card = el('div', { id: 'both-invite', class: 'home-ask both-invite', role: 'status', 'data-round': id }, el('span', { title: text }, text), join, later);
  join.addEventListener('click', () => {
    openBoth(room);
    if (both) say({ t: 'both', op: 'join', id: both.round.id });
  });
  later.addEventListener('click', () => card.remove());
  document.querySelector('.player-wrap')?.append(card);
  // With YouTube the notes wait in the chat: whoever looks at another tab gets the question there.
  setTimeout(() => {
    if (!card.isConnected || card.getClientRects().length) return;
    const panel = [...document.querySelectorAll<HTMLElement>('.tab-panel')].find((p) => p.getClientRects().length);
    document.getElementById('both-ask')?.remove();
    panel?.prepend(el('div', { class: 'yt-notices', id: 'both-ask' }, card));
  }, 60);
  room.ring();
  setTimeout(() => card.remove(), ASK_MS);
}

export function openBoth(ctx: BothRoom): void {
  room = ctx;
  if (drawer) return void drawer.dialog.focus();
  room.leaveFull();
  // Cinema mode gives the video the side panel's place too: the cards need it back.
  if (document.documentElement.classList.contains('cinema-on')) document.getElementById('cinema-exit')?.click();
  document.getElementById('both-invite')?.remove();
  const status = el('p', { class: 'sr-only', role: 'status' });
  const mine = openDrawer({ id: 'both', cls: 'both', titleId: 'both-title', closeWord: tx().close, under: true, least: 320, onClose: () => { drawer = null; at = null; note = null; going = false; ask(); } });
  drawer = mine;
  mine.closeX.id = 'both-close';
  mine.dialog.tabIndex = -1;
  mine.dialog.append(status);
  mine.dialog.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    const press = document.getElementById(event.key === 'ArrowRight' ? 'both-yes' : 'both-no');
    if (!press) return;
    event.preventDefault();
    if (!event.repeat) press.click();
  });
  draw();
  mine.dialog.focus();
}

// ---- What the window shows ----

const face = (m: Member) => avatarNode(m.avatar, 'both-face');
const faces = (who: readonly Member[], most = 4) => el('span', { class: 'both-faces', 'aria-hidden': 'true' }, ...who.slice(0, most).map(face));
const press = (id: string, text: string, onClick: () => void, cls = 'btn') => {
  const b = el('button', { type: 'button', class: cls, id }, text);
  b.addEventListener('click', onClick);
  return b;
};
/** Card Y1 / YTQ1: found videos say where they come from. */
const credit = () => el('p', { class: 'yt-attrib small' }, ytLogo(), el('span', {}, `${t('yt.from')} · `, el('a', { href: 'https://www.youtube.com/t/terms', target: '_blank', rel: 'noopener' }, t('yt.terms'))));
const lengthOf = (card: BothCard) => (card.seconds ? `YouTube · ${formatDuration(card.seconds)}` : 'YouTube');

/** The video's own picture; one that does not come leaves its dark place, not a broken sign. */
function pictureOf(card: BothCard, size: 'hqdefault' | 'mqdefault'): HTMLElement {
  const picture = el('img', { src: `https://i.ytimg.com/vi/${card.id}/${size}.jpg`, alt: '', draggable: 'false' });
  picture.addEventListener('error', () => (picture.src = NO_PICTURE), { once: true });
  return picture;
}

/** A cinema ticket with the video's own picture, whole and with nothing on it (YouTube's rules), its title and length. */
function ticket(card: BothCard, cls = ''): HTMLElement {
  const picture = pictureOf(card, 'hqdefault');
  return el('div', { class: `both-ticket ${cls}` }, el('div', { class: 'both-stub' }, picture), el('div', { class: 'both-foot' }, el('b', {}, card.title), el('span', {}, lengthOf(card))));
}

function draw(): void {
  if (!drawer) return;
  const { dialog, body, closeX } = drawer;
  const now = view();
  const inside = now.kind === 'cards' || now.kind === 'all' || now.kind === 'over';
  // What had the focus gets it again (the buttons are made anew), with the words still in their box.
  const had = dialog.contains(document.activeElement) ? (document.activeElement as HTMLElement).id : null;
  const title = match ? (crew.length === 2 ? tx().matchTwo : tx().match) : t('both.title');
  const leave = press('both-leave', tx().leave, () => {
    if (!both || !say({ t: 'both', op: 'leave', id: both.round.id })) return;
    drawer?.close();
  }, 'btn small-btn');
  const head = el('div', { class: 'both-head' }, el('h3', { id: 'both-title' }, title), inside && !match && leave, closeX);
  const card = both && at !== null && at < both.round.cards.length ? at : both?.mine ? nextCard(both.mine) : null;
  const deck = !match && both && card !== null && (now.kind === 'cards' || (now.kind === 'all' && at !== null));
  body.replaceChildren(head, ...(match ? matched(match) : deck ? cards(both!, card!, now.others) : now.kind === 'start' ? start() : now.kind === 'join' ? joining(now.who) : ended(now.kind === 'over', now.kind === 'all' ? now.others : [])));
  dialog.dataset.view = match ? 'match' : deck ? 'cards' : now.kind;
  const status = dialog.querySelector('[role="status"]');
  const read = match ? `${title} ${match.title}` : deck ? `${tx().count.replace('{n}', String(card! + 1)).replace('{all}', String(both!.round.cards.length))}: ${both!.round.cards[card!]!.title}` : '';
  if (status && status.textContent !== read) status.textContent = read;
  if (had !== null) (document.getElementById(had) ?? dialog).focus();
}

/** What the cards are about: a topic, my own words, or what waits in the queue anyway. */
function start(): HTMLElement[] {
  if (!room.may()) return [el('p', {}, t('error.not_host'))];
  const queue = queued();
  const busy = note === 'looking';
  const input = el('input', { id: 'both-words', autocomplete: 'off', maxlength: '100', 'aria-label': tx().words, placeholder: tx().words });
  input.value = words;
  input.addEventListener('input', () => (words = input.value));
  const form = el('form', { class: 'both-form' }, input, el('button', { class: 'btn', id: 'both-go', ...(busy ? { disabled: '' } : {}) }, tx().go));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void search(input.value);
  });
  return [
    el('p', { class: 'both-lead' }, tx().lead),
    ...(queue.length >= 2 ? [press('both-queue', tx().queue.replace('{n}', String(queue.length)), () => say({ t: 'both', op: 'open', cards: queue }), 'btn primary')] : []),
    el('p', { class: 'both-what', role: 'status' }, note ? tx()[note] : tx().what),
    el('div', { class: 'both-ideas' }, ...IDEAS.map((key) => {
      const b = press(`both-idea-${key}`, tx()[key], () => void search(tx()[key]), 'btn both-idea');
      b.disabled = busy;
      return b;
    })),
    form,
    credit(),
  ];
}

async function search(text: string): Promise<void> {
  const query = normalizeQuery(text);
  if (query === null || note === 'looking') return;
  const shown = drawer;
  note = 'looking';
  draw();
  let answer: SearchAnswer;
  try {
    const response = await fetch(`/api/youtube/search?hl=${lang()}`, wordsRequest(query));
    answer = response.ok ? parseSearchAnswer(await response.json()) : { error: 'failed' };
  } catch {
    answer = { error: 'failed' };
  }
  // Closed meanwhile, or somebody else's cards were quicker.
  if (drawer !== shown || view().kind !== 'start') return;
  const found = 'items' in answer ? cardsOf(answer.items) : [];
  note = 'error' in answer ? WHY[answer.error] : found.length < 2 ? 'none' : null;
  if (note === null) say({ t: 'both', op: 'open', cards: found });
  draw();
}

function joining(who: readonly Member[]): HTMLElement[] {
  return [el('div', { class: 'both-end' }, faces(who), el('b', {}, pickingWords(who)), el('p', { class: 'muted' }, tx().lead), press('both-join', tx().join, () => both && say({ t: 'both', op: 'join', id: both.round.id }), 'btn primary'))];
}

/** The cards on each other, "No" and "Yes": what a push does and what the buttons do is the same. */
function cards({ round, mine }: MyBoth, now: number, others: readonly Member[]): HTMLElement[] {
  const said = mine![now];
  const me = people().find((m) => m.id === room.me());
  const next = nextCard(`${mine!.slice(0, now)}.${mine!.slice(now + 1)}`, now + 1);
  const top = ticket(round.cards[now]!, 'top');
  const deck = el('div', { class: 'both-deck' }, next !== null && next !== now && ticket(round.cards[next]!, 'under'), top);
  deck.firstElementChild!.toggleAttribute('inert', deck.children.length > 1);
  const no = press('both-no', tx().no, () => void out(false), 'btn');
  const yes = press('both-yes', tx().yes, () => void out(true), 'btn primary');
  if (said !== '-') {
    no.setAttribute('aria-pressed', String(said === 'n'));
    yes.setAttribute('aria-pressed', String(said === 'y'));
  }
  const back = press('both-back', '‹', () => { at = now - 1; draw(); }, 'icon-btn');
  back.title = tx().back;
  back.setAttribute('aria-label', tx().back);
  const count = el('span', { class: 'both-count', id: 'both-count', title: tx().count.replace('{n}', String(now + 1)).replace('{all}', String(round.cards.length)) }, `${now + 1} / ${round.cards.length}`);

  /** The card flies out, then the answer is given: the next one lies under it already. */
  async function out(want: boolean): Promise<void> {
    if (going) return;
    going = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const side = want ? 1 : -1;
      await top.animate([{}, { transform: `translateX(${side * 130}%) rotate(${side * 7}deg)`, opacity: 0.4 }], { duration: 210, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    }
    going = false;
    if (!both || both.round.id !== round.id || both.mine === null || !drawer) return;
    if (say({ t: 'both', op: 'say', id: round.id, card: now, yes: want })) {
      both = { ...both, mine: answered(both.mine, now, want) };
      at = null;
    }
    draw();
    button();
  }
  let from: { x: number; at: number; id: number } | null = null;
  const pull = (x: number) => {
    top.style.transform = x ? `translateX(${x}px) rotate(${x / 40}deg)` : '';
    const strength = Math.min(1, Math.abs(x) / (top.offsetWidth * FAR));
    yes.style.scale = String(1 + (x > 0 ? 0.08 * strength : 0));
    no.style.scale = String(1 + (x < 0 ? 0.08 * strength : 0));
  };
  top.addEventListener('pointerdown', (event) => {
    if (going || event.button !== 0) return;
    from = { x: event.clientX, at: event.timeStamp, id: event.pointerId };
    top.setPointerCapture(event.pointerId);
    top.classList.add('pulled');
  });
  top.addEventListener('pointermove', (event) => from?.id === event.pointerId && pull(event.clientX - from.x));
  const drop = (event: PointerEvent, counts: boolean) => {
    if (from?.id !== event.pointerId) return;
    const x = event.clientX - from.x;
    const speed = Math.abs(x) / Math.max(1, event.timeStamp - from.at);
    from = null;
    top.classList.remove('pulled');
    if (counts && (Math.abs(x) > top.offsetWidth * FAR || (Math.abs(x) > 40 && speed > FAST))) return void out(x > 0);
    pull(0);
  };
  top.addEventListener('pointerup', (event) => drop(event, true));
  top.addEventListener('pointercancel', (event) => drop(event, false));

  return [
    el('div', { class: 'both-line' }, now > 0 ? back : faces([...(me ? [me] : []), ...others]), now > 0 && faces([...(me ? [me] : []), ...others], 3), el('span', { class: 'both-secret muted small' }, others.length === 0 ? tx().nobody : tx().secret), count),
    deck,
    el('div', { class: 'both-answers' }, no, yes),
    ...(hasMouse() ? [el('p', { class: 'both-keys muted small' }, tx().keys)] : []),
    credit(),
  ];
}

/** Mine are all answered (the others' may not be), or everybody's are and there is none they all want. */
function ended(over: boolean, others: readonly Member[]): HTMLElement[] {
  const mine = both ? wanted(both.round.cards, both.mine ?? '') : [];
  const line = over ? tx().overBody : mine.length === 0 ? tx().allNone : others.length === 0 ? tx().alone : tx().allBody;
  const box = el('div', { class: 'both-end' }, el('b', {}, over ? tx().over : tx().all), el('p', { class: 'muted' }, line));
  if (over) {
    box.append(press('both-new', tx().fresh, () => both && say({ t: 'both', op: 'leave', id: both.round.id }), 'btn primary'));
    return [box];
  }
  box.append(
    el('div', { class: 'both-mine' }, ...mine.slice(0, 6).map((card) => {
      const b = press(`both-mine-${card.at}`, '', () => { at = card.at; draw(); }, 'both-small');
      b.title = card.title;
      b.setAttribute('aria-label', `${tx().yes}: ${card.title}`);
      b.append(pictureOf(card, 'mqdefault'));
      return b;
    })),
    press('both-again', tx().again, () => { at = 0; draw(); }),
  );
  return mine.length ? [box, credit()] : [box];
}

/** All of them want this one: the two halves of its ticket come together. */
function matched(card: BothCard): HTMLElement[] {
  return [el('div', { class: 'both-match' }, ticket(card, 'whole'), faces(people().filter((m) => crew.includes(m.id)), 5))];
}

addEventListener('langchange', () => {
  if (!room) return;
  draw();
  button();
});

/** Test Lab: the round as I see it, a round of four open films, joining, and my answers in one go. */
export function bothLab(ctx: BothRoom): LabHooks {
  return {
    commands: [
      {
        id: 'both.state',
        tab: 'status',
        run: () => {
          room = ctx;
          const media = ctx.playing()?.media;
          return JSON.stringify({ view: view().kind, round: both?.round ?? null, mine: both?.mine ?? null, open: !!drawer, shows: drawer?.dialog.dataset.view ?? null, asks: !!document.getElementById('both-invite'), may: ctx.may(), fromQueue: queued().length, playing: media?.kind === 'youtube' ? media.id : null });
        },
      },
      { id: 'both.start', tab: 'screen', run: () => { openBoth(ctx); ctx.send({ t: 'both', op: 'open', cards: LAB_CARDS }); }, undo: () => { if (both) ctx.send({ t: 'both', op: 'close', id: both.round.id }); drawer?.close(); } },
      { id: 'both.join', tab: 'screen', available: () => both !== null || { en: 'nobody is picking', tr: 'kimse seçmiyor' }, run: () => { openBoth(ctx); ctx.send({ t: 'both', op: 'join', id: both!.round.id }); } },
      {
        id: 'both.say',
        tab: 'screen',
        available: () => !!both?.mine || { en: 'join a round first', tr: 'önce seçmeye katıl' },
        // "yyn": an answer for each card in order (all yes without it).
        run: (arg?: string) => {
          const letters = (arg ?? '').replace(/[^yn]/g, '') || 'y'.repeat(both!.round.cards.length);
          for (let i = 0; i < both!.round.cards.length && i < letters.length; i++) {
            if (!ctx.send({ t: 'both', op: 'say', id: both!.round.id, card: i, yes: letters[i] === 'y' })) break;
            both = { ...both!, mine: answered(both!.mine!, i, letters[i] === 'y') };
          }
          draw();
          button();
        },
      },
    ],
  };
}
