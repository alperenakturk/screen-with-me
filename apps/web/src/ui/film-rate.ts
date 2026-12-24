import { avatarText } from '@swm/shared/protocol';
import { actualPicks, allSameScore, cleanRateWord, guessVerdict, RATE_AGAIN, RATE_WORD_MAX, type FilmRate, type RateAgain, type RateAnswer, type RatePerson, type RatePick, type RateResults, type RateScore } from '@swm/shared/film-rate';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { sessionLoad, sessionSave } from '../storage.ts';
import './film-rate.css';

/**
 * Card FR1 (owner, 21 Nov 2026): "⭐ Rate the film". The host starts it from the film page's rail; everyone gets the
 * same five questions one after another in a small ticket-like window (the film page's hole closes while it is open,
 * like every dialog of ours), then the results card for all, which invites "why?" in the chat. The answers go to the
 * server once, after the last question; the results carry only counts and the names of the people picked.
 * Card FR2 (owner, 30 Nov 2026): more fun questions (who liked it most / least, who picks the next film, one typed
 * word), everyone's own score and a reveal of the guesses against the real scores; and the host is offered the
 * poll by itself when a long film ends (`offerRate`, room.ts decides when).
 */

/** This chunk's own words (EN + TR; `check-game-text.mjs` checks the keys match). */
const TEXT = {
  en: {
    title: 'Rate the film',
    startedBy: '{name} asks: how was the film?',
    step: 'Question {n} of {all}',
    stars: 'Your score',
    starsHint: 'Half stars too: press the left half of a star. Everyone sees the scores at the end.',
    starLabel: '{n} stars',
    most: 'Who liked the film most?',
    least: 'Who liked it least, do you think?',
    again: 'Would you watch it again?',
    next: 'Who should pick the next film?',
    word: 'Describe the film in one word',
    wordHint: 'e.g. gripping',
    yes: '👍 Yes',
    maybe: '🤔 Maybe',
    no: '👎 No',
    me: '(you)',
    back: '‹ Back',
    forward: 'Next ›',
    skip: 'Skip',
    send: 'Send ✓',
    later: 'Not now',
    waiting: 'Thanks! {done} of {all} answered.',
    waitingHint: 'The results show when everyone has answered.',
    showNow: 'Show the results now',
    close: 'Close',
    closeAll: 'Close for everyone',
    results: 'Our rating',
    votes1: 'from 1 person',
    votesN: 'from {n} people',
    noVotes: 'Nobody answered this time.',
    likedMost: 'Liked it most',
    likedLeast: 'Liked it least',
    guess: 'Guess',
    really: 'Really',
    right: 'Spot on!',
    wrong: 'Nope!',
    split: 'Split',
    same: 'Same score for everyone',
    sameHint: 'Nothing to guess this time.',
    picksNext: 'Picks the next film',
    againShort: 'Watch it again?',
    resultsBy: 'How the room rated it',
    inOneWord: 'In one word',
    offer: 'The film is over. Rate it together?',
    offerStart: '⭐ Rate it',
    offerNo: 'No thanks',
    why: 'Why? Tell each other in the chat',
    toChat: '💬 To the chat',
  },
  tr: {
    title: 'Filmi puanla',
    startedBy: '{name} soruyor: film nasıldı?',
    step: 'Soru {n} / {all}',
    stars: 'Senin puanın',
    starsHint: 'Yarım yıldız da olur: yıldızın sol yarısına bas. Sonda herkes puanları görür.',
    starLabel: '{n} yıldız',
    most: 'Filmi en çok kim beğendi?',
    least: 'Sence en az kim beğendi?',
    again: 'Yine izler miydin?',
    next: 'Sıradaki filmi kim seçsin?',
    word: 'Filmi tek kelimeyle anlat',
    wordHint: 'örn. sürükleyici',
    yes: '👍 Evet',
    maybe: '🤔 Belki',
    no: '👎 Hayır',
    me: '(sen)',
    back: '‹ Geri',
    forward: 'İleri ›',
    skip: 'Geç',
    send: 'Gönder ✓',
    later: 'Şimdi değil',
    waiting: 'Teşekkürler! {all} kişiden {done} kişi cevapladı.',
    waitingHint: 'Herkes cevaplayınca sonuçlar görünür.',
    showNow: 'Sonuçları şimdi göster',
    close: 'Kapat',
    closeAll: 'Herkes için kapat',
    results: 'Puanımız',
    votes1: '1 kişiden',
    votesN: '{n} kişiden',
    noVotes: 'Bu sefer kimse cevaplamadı.',
    likedMost: 'En çok beğenen',
    likedLeast: 'En az beğenen',
    guess: 'Tahmin',
    really: 'Aslında',
    right: 'Tam isabet!',
    split: 'Oda bölündü',
    same: 'Herkes aynı puanı verdi',
    sameHint: 'Bu sefer tahmin edilecek bir şey yok.',
    wrong: 'Tutmadı!',
    picksNext: 'Sıradaki filmi seçen',
    againShort: 'Yine izler miydiniz?',
    resultsBy: 'Herkesin cevabı bir arada',
    inOneWord: 'Tek kelimeyle',
    offer: 'Film bitti — birlikte puanlayalım mı?',
    offerStart: '⭐ Puanla',
    offerNo: 'Gerek yok',
    why: 'Neden? Sohbette anlatın',
    toChat: '💬 Sohbete',
  },
};
type Key = keyof (typeof TEXT)['en'];
/** QA26: a star count in the page's language (Turkish uses a decimal comma: "3,5"). */
const num = (n: number, digits = 0) => n.toLocaleString(lang() === 'tr' ? 'tr' : 'en', { minimumFractionDigits: digits, maximumFractionDigits: 1 });
const tx = (key: Key, params: Record<string, string | number> = {}) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

export interface RateContext {
  myId: () => string | null;
  host: () => boolean;
  send: (message: { t: 'rate-answer'; id: string } & RateAnswer) => void;
  showNow: () => void;
  closeAll: () => void;
  /** Opens the chat and puts the cursor in it. */
  toChat: () => void;
}

const STEPS = ['stars', 'most', 'least', 'again', 'next', 'word'] as const;
type Step = (typeof STEPS)[number];

let poll: FilmRate | null = null;
let ctx: RateContext | null = null;
let step = 0;
let answer: Partial<RateAnswer> = {};
let backdrop: HTMLElement | null = null;
/** The view now: the questions, the wait after sending, the results, or nothing. */
let view: 'ask' | 'wait' | 'results' | null = null;

const sentKey = (id: string) => `rate:sent:${id}`;
const closedKey = (id: string, what: 'ask' | 'results') => `rate:closed:${what}:${id}`;

/** The room's poll changed (or the room joined with one, or it closed: `null`). */
export function showRate(next: FilmRate | null, context: RateContext): void {
  ctx = context;
  if (!next) {
    poll = null;
    close();
    return;
  }
  closeOffer();
  if (poll?.id !== next.id) {
    step = 0;
    answer = {};
  }
  poll = next;
  if (next.results) {
    if (sessionLoad(closedKey(next.id, 'results')) === '1') return close();
    return render('results');
  }
  if (sessionLoad(sentKey(next.id)) === '1') {
    // Only an open window follows the count; a closed one stays closed until the results.
    if (view === 'wait' || (view === null && sessionLoad(closedKey(next.id, 'ask')) !== '1')) render('wait');
    return;
  }
  if (sessionLoad(closedKey(next.id, 'ask')) === '1') return;
  if (view !== 'ask') render('ask');
  else updateWait();
}

/** Test Lab `film.rate.state`. */
export function rateState(): { poll: string | null; view: string | null; step: Step | null; people: string[]; answered: number; waiting: number; results: RateResults | null } {
  return {
    poll: poll?.id ?? null,
    // QA6 (4): the people one can pick (one per person, also with two tabs open).
    people: poll?.people.map((p) => p.name) ?? [],
    view,
    step: view === 'ask' ? STEPS[step]! : null,
    answered: poll?.answered ?? 0,
    waiting: poll?.waiting ?? 0,
    results: poll?.results ?? null,
  };
}

function close(): void {
  backdrop?.remove();
  backdrop = null;
  view = null;
  document.removeEventListener('keydown', onKey, true);
}

function onKey(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !backdrop) return;
  event.stopPropagation();
  dismiss();
}

/** "Not now" / ✕ / Esc: closed for me (this tab) until the next stage. */
function dismiss(): void {
  if (poll) sessionSave(closedKey(poll.id, view === 'results' ? 'results' : 'ask'), '1');
  close();
}

function updateWait(): void {
  const line = backdrop?.querySelector('.fr-count');
  if (line && poll) line.textContent = tx('waiting', { done: poll.answered, all: Math.max(poll.waiting, poll.answered) });
}

function button(text: string, cls: string, onClick: () => void, extra: Record<string, string> = {}): HTMLButtonElement {
  const b = el('button', { type: 'button', class: cls, ...extra }, text);
  b.addEventListener('click', onClick);
  return b;
}

function render(next: 'ask' | 'wait' | 'results'): void {
  if (!poll || !ctx) return;
  const firstOpen = !backdrop;
  view = next;
  const card = el('div', { class: `fr-card card fr-${next}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': tx('title') });
  const x = button('✕', 'icon-btn fr-x', dismiss, { 'aria-label': tx('close'), title: tx('close') });
  const head = el('div', { class: 'fr-head' }, el('span', { class: 'fr-ticket', 'aria-hidden': 'true' }, '🎟️'), el('div', {}, el('b', {}, next === 'results' ? tx('results') : tx('title')), el('span', { class: 'fr-by' }, next === 'results' ? tx('resultsBy') : tx('startedBy', { name: poll.by }))), x);
  card.append(head);
  if (next === 'ask') card.append(...askBody());
  else if (next === 'wait') card.append(...waitBody());
  else card.append(...resultsBody(poll.results!));
  if (!backdrop) {
    backdrop = el('div', { class: 'dialog-backdrop fr-backdrop' });
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) dismiss();
    });
    document.addEventListener('keydown', onKey, true);
    document.body.append(backdrop);
  }
  backdrop.replaceChildren(card);
  const focus = card.querySelector<HTMLElement>('.fr-focus') ?? card.querySelector<HTMLElement>('.fr-body button:not(:disabled)');
  if (focus || firstOpen) (focus ?? x).focus({ preventScroll: true });
}

function askBody(): HTMLElement[] {
  const name: Step = STEPS[step]!;
  const body = el('div', { class: 'fr-body' });
  const dots = el('div', { class: 'fr-dots', 'aria-hidden': 'true' }, ...STEPS.map((_, i) => el('i', { class: i === step ? 'on' : i < step ? 'done' : '' })));
  const question = el('h3', { class: 'fr-q', id: 'fr-q' }, tx(name));
  const last = step === STEPS.length - 1;
  const go = (delta: number) => {
    if (delta > 0 && last) return submit();
    step = Math.max(0, Math.min(STEPS.length - 1, step + delta));
    render('ask');
  };
  const chosen = answer[name] !== undefined;
  const nextBtn = button(last ? tx('send') : tx('forward'), 'btn primary fr-next', () => go(1));
  nextBtn.disabled = name === 'stars' && !chosen;
  const nav = el(
    'div',
    { class: 'fr-nav' },
    step > 0 ? button(tx('back'), 'btn fr-back', () => go(-1)) : button(tx('later'), 'btn fr-later', dismiss),
    el('span', { class: 'fr-step' }, tx('step', { n: step + 1, all: STEPS.length })),
    name !== 'stars' && !chosen ? button(tx('skip'), 'btn fr-skip', () => go(1)) : nextBtn,
  );
  if (name === 'stars') body.append(stars(nextBtn), el('p', { class: 'fr-hint' }, tx('starsHint')));
  else if (name === 'most' || name === 'least' || name === 'next') body.append(choices(poll!.people.map((p) => [p.id, personText(p)] as const), name, () => go(1)));
  else if (name === 'again') body.append(choices(RATE_AGAIN.map((a) => [a, tx(a)] as const), name, () => go(1)));
  // FR2: the last question is typed; it waits for "Send ✓" (or Enter). An empty box is a skip.
  else {
    nav.replaceChild(nextBtn, nav.lastChild!);
    body.append(wordBox(() => go(1)));
  }
  return [dots, question, body, nav];
}

function personText(p: RatePerson): string {
  const me = p.id === ctx?.myId() ? ` ${tx('me')}` : '';
  return `${p.avatar ? `${avatarText(p.avatar)} ` : ''}${p.name}${me}`;
}

/** Five stars, each two half buttons (left = .5); the value shows beside them. */
function stars(nextBtn: HTMLButtonElement): HTMLElement {
  const value = el('span', { class: 'fr-value', 'aria-live': 'polite' }, answer.stars ? `${num(answer.stars)} / 5` : '– / 5');
  const row = el('div', { class: 'fr-stars', role: 'group', 'aria-labelledby': 'fr-q' });
  const paint = (v: number) => {
    row.querySelectorAll<HTMLElement>('.fr-star').forEach((s, i) => {
      s.style.setProperty('--fill', `${Math.max(0, Math.min(1, v - i)) * 100}%`);
    });
  };
  for (let i = 1; i <= 5; i++) {
    const star = el('span', { class: 'fr-star' });
    for (const v of [i - 0.5, i]) {
      const half = button('', `fr-half ${v % 1 ? 'fr-left' : 'fr-right'}`, () => {
        answer.stars = v;
        value.textContent = `${num(v)} / 5`;
        nextBtn.disabled = false;
        row.querySelectorAll('.fr-half').forEach((h) => h.setAttribute('aria-pressed', String(h === half)));
        paint(v);
        nextBtn.focus({ preventScroll: true });
      }, { 'aria-label': tx('starLabel', { n: num(v) }), title: tx('starLabel', { n: num(v) }), 'aria-pressed': String(answer.stars === v) });
      if (answer.stars === v) half.classList.add('fr-focus');
      half.addEventListener('pointerenter', () => paint(v));
      half.addEventListener('pointerleave', () => paint(answer.stars ?? 0));
      star.append(half);
    }
    row.append(star);
  }
  paint(answer.stars ?? 0);
  return el('div', { class: 'fr-star-row' }, row, value);
}

/** FR2: "Describe the film in one word": a short text box (the server cleans it again). */
function wordBox(send: () => void): HTMLElement {
  const input = el('input', { type: 'text', class: 'fr-word fr-focus', maxlength: String(RATE_WORD_MAX), placeholder: tx('wordHint'), 'aria-labelledby': 'fr-q', autocomplete: 'off', enterkeyhint: 'send' }) as HTMLInputElement;
  input.value = answer.word ?? '';
  input.addEventListener('input', () => {
    const word = cleanRateWord(input.value);
    if (word) answer.word = word;
    else delete answer.word;
  });
  input.addEventListener('keydown', (event) => {
    // Enter sends; the room's own keys (Space, arrows) never see what is typed here.
    event.stopPropagation();
    if (event.key !== 'Enter' || event.isComposing) return;
    // The next view focuses a button: without this the same Enter would press it.
    event.preventDefault();
    send();
  });
  return input;
}

function choices(items: readonly (readonly [string, string])[], name: 'most' | 'least' | 'next' | 'again', next: () => void): HTMLElement {
  const box = el('div', { class: `fr-choices fr-${name === 'next' ? 'nextpick' : name}`, role: 'group', 'aria-labelledby': 'fr-q' });
  for (const [id, text] of items) {
    const on = answer[name] === id;
    box.append(
      button(text, `fr-chip${on ? ' on fr-focus' : ''}`, () => {
        if (name === 'again') answer.again = id as RateAgain;
        else answer[name] = id;
        next();
      }, { 'aria-pressed': String(on) }),
    );
  }
  return box;
}

function submit(): void {
  if (!poll || !ctx || answer.stars === undefined) return;
  const out: { t: 'rate-answer'; id: string } & RateAnswer = { t: 'rate-answer', id: poll.id, stars: answer.stars };
  if (answer.most) out.most = answer.most;
  if (answer.least) out.least = answer.least;
  if (answer.next) out.next = answer.next;
  if (answer.again) out.again = answer.again;
  if (answer.word) out.word = answer.word;
  ctx.send(out);
  sessionSave(sentKey(poll.id), '1');
  poll = { ...poll, answered: poll.answered + 1 };
  render('wait');
}

function waitBody(): HTMLElement[] {
  const all = Math.max(poll!.waiting, poll!.answered);
  const body = el('div', { class: 'fr-body fr-waitbox' }, el('div', { class: 'fr-big', 'aria-hidden': 'true' }, '🍿'), el('p', { class: 'fr-count', role: 'status' }, tx('waiting', { done: poll!.answered, all })), el('p', { class: 'fr-hint' }, tx('waitingHint')));
  const nav = el('div', { class: 'fr-nav' }, button(tx('close'), 'btn', dismiss), ctx!.host() ? button(tx('showNow'), 'btn primary fr-focus', () => ctx?.showNow()) : '');
  return [body, nav];
}

/** Read-only stars for the average (fills by tenths). */
function starsShow(v: number): HTMLElement {
  return el('span', { class: 'fr-stars fr-show', 'aria-hidden': 'true' }, ...Array.from({ length: 5 }, (_, i) => {
    const s = el('span', { class: 'fr-star' });
    s.style.setProperty('--fill', `${Math.max(0, Math.min(1, v - i)) * 100}%`);
    return s;
  }));
}

/**
 * Card FR3 (owner's pick A, "verdict tiles", `docs/internal/design/fr3-rating-card.md`): the big score and stars, then
 * everyone as a row of seats (face, name, own ★), then two tiles "Liked it most / least" with the verdict (🎯 Spot on! /
 * 🙈 Nope! / 🤝 Split) over "Guess" and "Really", or one "🟰 Same score for everyone" tile; two small boxes (Watch it
 * again? · Picks the next film), the one-word cloud. Names never wrap (one line, "…", the full name in `title`); a tie
 * shows the first name and "+N". The histogram and FR2's score chips are gone (the seats say it better).
 */
function resultsBody(r: RateResults): HTMLElement[] {
  const body = el('div', { class: 'fr-body fr-res' });
  const scores = r.scores ?? [];
  if (!r.votes) body.append(el('p', { class: 'fr-hint' }, tx('noVotes')));
  else {
    const same = allSameScore(scores);
    // Results from before FR2 carry a record of fixed words instead of the typed ones: not shown.
    const words = Array.isArray(r.words) ? r.words : [];
    const againTotal = r.again.yes + r.again.maybe + r.again.no;
    const next = topOf(r.next ?? []);
    const facts = [
      againTotal ? fact('againShort', el('span', { class: 'fr-again' }, ...(['yes', 'maybe', 'no'] as const).map((k) => el('span', {}, `${AGAIN_EMOJI[k]} `, el('b', {}, String(r.again[k])))))) : null,
      next.length ? fact('picksNext', whoList(next)) : null,
    ].filter((n): n is HTMLElement => n !== null);
    body.append(
      el('div', { class: 'fr-hero' }, el('b', { class: 'fr-avg' }, num(r.stars, 1)), el('div', { class: 'fr-hero-side' }, starsShow(r.stars), el('span', { class: 'fr-by' }, r.votes === 1 ? tx('votes1') : tx('votesN', { n: r.votes })))),
      ...(scores.length ? [el('div', { class: `fr-seats n${Math.min(scores.length, 8)}${scores.length > 4 ? ' many' : ''}` }, ...scores.map((x) => el('div', { class: 'fr-seat' }, face(x, true), nameOf(x), el('b', { class: 'fr-seat-star' }, starsText(x.stars)))))] : []),
      same
        ? el('div', { class: 'fr-tiles one' }, el('div', { class: 'fr-tile v-same' }, verdictLine('same'), el('span', { class: 'fr-line' }, tx('sameHint'))))
        : tilesOf([tile('likedMost', r.most, actualPicks(r, 'most'), scores), tile('likedLeast', r.least, actualPicks(r, 'least'), scores)]),
      ...(facts.length ? [el('div', { class: `fr-facts${facts.length === 1 ? ' one' : ''}` }, ...facts)] : []),
      ...(words.length ? [el('div', { class: 'fr-fact wide' }, el('span', { class: 'fr-label' }, tx('inOneWord')), cloud(words))] : []),
    );
  }
  const nav = el(
    'div',
    { class: 'fr-nav fr-res-nav' },
    ctx!.host() ? button(tx('closeAll'), 'btn', () => ctx?.closeAll()) : button(tx('close'), 'btn', dismiss),
    ...(r.votes ? [el('span', { class: 'fr-why' }, tx('why'))] : []),
    button(tx('toChat'), 'btn primary fr-focus', () => {
      dismiss();
      ctx?.toChat();
    }),
  );
  return [body, nav];
}

const AGAIN_EMOJI = { yes: '👍', maybe: '🤔', no: '👎' } as const;
const VERDICT_EMOJI = { right: '🎯', wrong: '🙈', split: '🤝', same: '🟰' } as const;
type Verdict = keyof typeof VERDICT_EMOJI;
const starsText = (n: number) => `★${num(n, n % 1 ? 1 : 0)}`;
/** The picks with the most votes (a tie keeps them all). */
const topOf = <T extends { n: number }>(list: T[]): T[] => list.filter((p) => p.n === list[0]?.n);

/** A person's face: their avatar's emoji (🙂 without one). */
function face(p: { avatar?: string }, big = false): HTMLElement {
  return el('span', { class: `fr-face${big ? ' big' : ''}`, 'aria-hidden': 'true' }, p.avatar ? avatarText(p.avatar) : '🙂');
}
/** A name on one line, cut with "…"; the whole name in `title`. */
function nameOf(p: { name: string }): HTMLElement {
  return el('span', { class: 'fr-name', title: p.name }, p.name);
}
/** The first person (face + name, and `extra` after it) and "+N" for the others (their names in its `title`). */
function whoList(list: { name: string; avatar?: string }[], extra?: (p: { name: string; avatar?: string }) => string): HTMLElement {
  const first = list[0]!;
  const out = el('span', { class: 'fr-wholist' }, el('span', { class: 'fr-who' }, face(first), nameOf(first), ...(extra ? [el('span', { class: 'fr-dim' }, extra(first))] : [])));
  if (list.length > 1) out.append(el('span', { class: 'fr-more', title: list.slice(1).map((p) => p.name).join(', ') }, `+${list.length - 1}`));
  return out;
}
function verdictLine(v: Verdict): HTMLElement {
  return el('div', { class: `fr-verdict fr-${v === 'right' ? 'hit' : v === 'wrong' ? 'miss' : v}` }, el('span', { class: 'fr-vemoji', 'aria-hidden': 'true' }, VERDICT_EMOJI[v]), el('b', {}, tx(v)));
}

/** FR2 + FR3: the room's guess (most votes) against who really gave the highest / lowest score, as a coloured tile. */
function tile(label: 'likedMost' | 'likedLeast', guessed: RatePick[], real: RateScore[], scores: RateScore[]): HTMLElement | null {
  // QA4: a tie (1–1) is no single guess, so it is neither spot on nor wrong. No verdict (one score, or nobody guessed):
  // no tile (an empty framed box looked broken; first look).
  const v = guessVerdict(guessed, real, scores);
  if (!v) return null;
  const lines: HTMLElement[] = [];
  if (guessed.length) lines.push(el('span', { class: 'fr-line' }, el('span', { class: 'fr-k' }, tx('guess')), whoList(topOf(guessed))));
  if (real.length) lines.push(el('span', { class: 'fr-line fr-real' }, el('span', { class: 'fr-k' }, tx('really')), whoList(real, (p) => ` ${starsText((p as RateScore).stars)}`)));
  return el('div', { class: `fr-tile v-${v}` }, el('span', { class: 'fr-label' }, tx(label)), verdictLine(v), ...lines);
}

/** The verdict tiles that have something to say (none: nothing at all; one: it takes the whole width). */
function tilesOf(tiles: (HTMLElement | null)[]): HTMLElement | '' {
  const shown = tiles.filter((t): t is HTMLElement => t !== null);
  return shown.length ? el('div', { class: `fr-tiles${shown.length === 1 ? ' one' : ''}` }, ...shown) : '';
}

function fact(label: Key, value: HTMLElement): HTMLElement {
  return el('div', { class: 'fr-fact' }, el('span', { class: 'fr-label' }, tx(label)), value);
}

/** FR2: the typed words as a small cloud (more typed = bigger, "×N" small and gold). */
function cloud(words: { w: string; n: number }[]): HTMLElement {
  const peak = Math.max(...words.map((w) => w.n));
  return el('div', { class: 'fr-cloud' }, ...words.map((w) => {
    const tag = el('span', { class: 'fr-word-tag' }, w.w, ...(w.n > 1 ? [el('sup', {}, `×${w.n}`)] : []));
    tag.style.fontSize = `${14 + Math.round((w.n / peak) * 8)}px`;
    return tag;
  }));
}

/** FR2: a film is at least this long (40 min); shorter videos are clips, music or episodes. */
const FILM_MIN_S = 40 * 60;

/**
 * FR2 (room.ts calls it every 5 s and when the player ends, for the host with a video file, a film page or Vimeo):
 * offers the poll once per film (`rate:offer:<room>:<item>`) when the film reached its end (≤ 2 s left) or is paused
 * in the last 3 % (the credits); never while the film itself still plays.
 */
export function filmEnded(key: string, player: { getTime(): number; getDuration(): number }, paused: boolean, ended: boolean, offer: () => void): void {
  const duration = player.getDuration();
  if (!Number.isFinite(duration) || duration < FILM_MIN_S || sessionLoad(`rate:offer:${key}`) === '1') return;
  const at = player.getTime();
  if (!(ended || at >= duration - 2 || (paused && at >= duration * 0.97))) return;
  sessionSave(`rate:offer:${key}`, '1');
  offer();
}

// ---- FR2: the end-of-film offer (the host only; room.ts decides when a long film has ended) ----

let offerCard: HTMLElement | null = null;

/**
 * Shows "The film is over — rate it together?": a calm card, not a dialog, in the middle of the video's frame (the film
 * has ended there, so it covers no playing video, the chat or the phone's tabs); without a frame, at the bottom.
 */
export function offerRate(start: () => void): void {
  closeOffer();
  const no = button(tx('offerNo'), 'btn', closeOffer);
  const yes = button(tx('offerStart'), 'btn primary', () => {
    closeOffer();
    start();
  });
  offerCard = el('div', { class: 'fr-offer', role: 'status' }, el('span', { class: 'fr-ticket', 'aria-hidden': 'true' }, '🎟️'), el('p', {}, tx('offer')), el('div', { class: 'fr-offer-actions' }, no, yes));
  const frame = document.querySelector<HTMLElement>('.player-wrap');
  if (frame && frame.getBoundingClientRect().width > 0) {
    offerCard.classList.add('fr-in-frame');
    frame.append(offerCard);
  } else document.body.append(offerCard);
}

export function closeOffer(): void {
  offerCard?.remove();
  offerCard = null;
}

/** Test Lab `rate.offer.state`: is the offer on screen. */
const offerShown = (): boolean => !!offerCard?.isConnected;

/** room.ts's Test Lab commands: `film.rate` / `rate.filmEnded` (the host only), `rate.fill`, `film.rate.state`. */
export async function labRun(id: string, lab: { host: boolean; start: () => void; offer: () => void; button: boolean }, arg?: string): Promise<string> {
  if (id === 'film.rate.state') return JSON.stringify({ button: lab.button, offer: offerShown(), ...rateState() });
  if (id === 'rate.fill') return labFill();
  if (id === 'rate.tie') return labTie();
  if (id === 'rate.demo') return labDemo(arg?.trim() || '4');
  if (!lab.host) return 'not host';
  if (id === 'film.rate') {
    lab.start();
    // "asked" once the questions are here: on a slow connection they came after `rate.fill` and its Undo, so nothing
    // closed them and they lay over the room for every command after it (CI's lab sweep, 23 Dec 2026).
    for (let i = 0; i < 100 && !(poll && !poll.results && view); i++) await new Promise((done) => setTimeout(done, 100));
    return poll && !poll.results && view ? 'asked' : 'asked, but no questions came in 10 s';
  }
  lab.offer();
  return 'offered';
}

/**
 * Test Lab `rate.tie` (QA4): shows this tab a results card where the room's guesses tie 1–1 (Alex and Sam one vote
 * each, Sam really gave the highest score) and writes the verdict line it shows: "split", never "Spot on!".
 */
function labTie(): string {
  const a = { id: 'lab-alex', name: 'Alex' };
  const s = { id: 'lab-sam', name: 'Sam' };
  const results: RateResults = {
    votes: 2,
    stars: 4,
    hist: [0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
    most: [{ ...s, n: 1 }, { ...a, n: 1 }],
    least: [{ ...a, n: 1 }, { ...s, n: 1 }],
    again: { yes: 2, maybe: 0, no: 0 },
    words: [],
    scores: [{ ...s, stars: 5 }, { ...a, stars: 3 }],
  };
  showLab(results, [a, s]);
  return JSON.stringify({ verdicts: verdictsShown(), spotOn: document.querySelectorAll('.fr-hit').length });
}

/** A made-up results card in this tab (the room's real poll and window come back on Undo, `labUndoTie`). */
function showLab(results: RateResults, people: RatePerson[]): void {
  ctx ??= { myId: () => null, host: () => false, send: () => {}, showNow: () => {}, closeAll: () => {}, toChat: () => {} };
  if (!poll?.id.startsWith('lab-tie-')) tieSaved = { poll, view };
  poll = { id: `lab-tie-${Date.now()}`, by: 'Alex', at: Date.now(), people, answered: people.length, waiting: people.length, results };
  render('results');
}
const verdictsShown = () => [...document.querySelectorAll('.fr-verdict')].map((n) => [...n.classList].find((c) => c !== 'fr-verdict')!.replace('fr-', ''));

/**
 * Test Lab `rate.demo` (FR3): a made-up results card with 2, 4 or 8 people (8: long names, two rows of seats) or
 * "same" (everyone gave the same score), and what it shows: fits without scrolling, verdicts, names that wrap.
 */
function labDemo(kind: string): string {
  // Made-up results (no `tallyRate` here: it would move into the room page's shared chunk, the room's JS budget).
  const P = (id: string, name: string, avatar: string) => ({ id, name, avatar });
  const people = [P('a', 'Alex', 'wizard'), P('sw', 'Samantha Wellingtonshire', 'sorceress'), P('s', 'Sam', 'pirate'), P('j', 'Jordan', 'robot'), P('r', 'Riley', 'astronaut'), P('m', 'Morgan', 'chef'), P('c', 'Casey', 'detective'), P('t', 'Taylor-Montgomery Fairweather', 'fairy')];
  const n = kind === '2' || kind === 'same' ? 2 : kind === '8' ? 8 : 4;
  const stars = kind === 'same' ? [4, 4] : n === 2 ? [4.5, 3.5] : n === 4 ? [5, 4.5, 3, 2.5] : [5, 4.5, 3, 2.5, 4, 3.5, 5, 1.5];
  const who = people.slice(0, n);
  const V = (i: number, votes: number): RatePick => ({ ...people[i]!, n: votes });
  const scores = who.map((p, i) => ({ ...p, stars: stars[i]! })).sort((x, y) => y.stars - x.stars || x.name.localeCompare(y.name));
  const avg = Math.round((stars.reduce((a, b) => a + b, 0) / n) * 10) / 10;
  const results: RateResults = {
    votes: n,
    stars: avg,
    hist: [],
    most: n === 2 ? [V(0, 2)] : n === 4 ? [V(0, 2), V(2, 2)] : [V(2, 5), V(0, 3)],
    least: n === 2 ? [V(1, 1), V(0, 1)] : n === 4 ? [V(2, 3), V(3, 1)] : [V(3, 4), V(7, 4)],
    next: [V(1, n - 1), V(0, 1)],
    again: n === 2 ? { yes: 1, maybe: 1, no: 0 } : n === 4 ? { yes: 2, maybe: 1, no: 1 } : { yes: 4, maybe: 2, no: 2 },
    words: n === 8 ? [{ w: 'gripping', n: 3 }, { w: 'long', n: 2 }, { w: 'loud', n: 1 }, { w: 'moving', n: 1 }, { w: 'wow', n: 1 }] : [{ w: 'gripping', n: 2 }, { w: 'long', n: 1 }, { w: 'moving', n: 1 }].slice(0, n === 2 ? 2 : 3),
    scores,
  };
  showLab(results, who);
  const card = document.querySelector<HTMLElement>('.fr-card');
  const r = card?.getBoundingClientRect();
  const wraps = [...document.querySelectorAll<HTMLElement>('.fr-card .fr-name')].filter((x) => x.getClientRects().length > 1 || x.scrollHeight > x.clientHeight + 2).map((x) => x.textContent);
  return JSON.stringify({
    people: n,
    fits: !!card && !!r && r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1,
    scrolls: !!card && [card, ...card.querySelectorAll<HTMLElement>('.fr-body')].some((x) => x.scrollHeight > x.clientHeight + 2),
    verdicts: verdictsShown(),
    seats: document.querySelectorAll('.fr-seat').length,
    wraps,
    histogram: !!document.querySelector('.fr-chart, .fr-hist'),
  });
}

/** Undo of Test Lab `rate.tie`: closes the made-up results card (a real poll is left alone). */
let tieSaved: { poll: FilmRate | null; view: 'ask' | 'wait' | 'results' | null } | null = null;
export function labUndoTie(): void {
  if (!tieSaved || !poll?.id.startsWith('lab-tie-')) return;
  close();
  ({ poll } = tieSaved);
  if (tieSaved.view && poll) render(tieSaved.view);
  tieSaved = null;
}

/** Undo of `rate.fill`: closes the poll for everyone (host). Left open, its results would come up later, when the ones who never answered leave. */
export function labEndRate(): void {
  if (poll && !poll.results) ctx?.showNow();
  ctx?.closeAll();
}

/** Test Lab `rate.fill`: answers every question of the open poll (4 stars, the first person, "yes", "Lab") and sends. */
function labFill(): string {
  if (!poll || view !== 'ask') return 'no questions open';
  const first = poll.people[0]?.id;
  answer = { stars: 4, again: 'yes', word: 'Lab' };
  if (first) answer.most = answer.least = answer.next = first;
  submit();
  return 'sent';
}
