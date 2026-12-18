// The in-room Quiz (on the game stage): question, four options (2×2) or a closest-guess number field (QZ5), timer bar,
// players and points; the reveal shows the right option and who picked what (small avatars), or the right number and
// everyone's guesses by place, then a podium. In the lobby the host picks the language and Classic (topic, length) or
// Tournament (QZ2: each player picks a round's topic in turn, once or twice round the table; QZ5: then a five-question
// closest-guess finale). Jokers (QZ2): 50:50, Double and Second chance, each once a game, never on a guess.

import './lobby.css';
import './quiz.css';
import { gameHint } from './hint.ts';
import { OPEN, openSocket, type SwmSocket } from '@swm/shared/socket';
import {
  QUIZ_SEEN_KEEP,
  encodeSeen,
  QUIZ_CATEGORIES,
  QUIZ_COUNTS,
  QUIZ_MAX_PLAYERS,
  QUIZ_PROTOCOL_VERSION,
  QUIZ_REVEAL_MS,
  QUIZ_FINALE_QUESTIONS,
  QUIZ_GUESS_POINTS,
  QUIZ_LAPS,
  QUIZ_WIN_BY,
  QUIZ_LEVELS,
  QUIZ_PICK_MS,
  QUIZ_ROUND_QUESTIONS,
  tournamentOrder,
  parseGuess,
  quizAnswerMs,
  type QuizJoker,
  type QuizPlayer,
  type QuizClientMessage,
  type QuizServerMessage,
  type QuizLevel,
  type QuizWinBy,
  type QuizTopic,
} from '@swm/shared/games/quiz';
import type { Avatar } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { t, translate } from '../i18n.ts';
import { clientId, load, save } from '../storage.ts';
import { avatarNode } from '../ui/avatar.ts';
import { playSound } from '../sound.ts';
import { setGameLive } from './live.ts';
import { LOCAL_ONLY, labServerHere } from './lab-server.ts';
import { debugHooks } from '../debug-lab.ts';
import { watchLink } from './link-watch.ts';
import { tableDrawn } from './answered.ts';
import { referee } from './referee.ts';
import { lang } from '../i18n.ts';
import quiz1Art from './art/tutorial/quiz-1-answer.svg?raw';
import quiz2Art from './art/tutorial/quiz-2-reveal.svg?raw';
import quiz3Art from './art/tutorial/quiz-3-podium.svg?raw';
import { tableHowTo } from './how-to-play.ts';
import { resultCard, resultStub, showPointsResult } from './result.ts';
import { capRows, langChoices, lobbyPlayers, podium, settingsPanel } from './ui.ts';
import { silence } from './silent.ts';
import { hasMouse } from '../device.ts';
import { GAME_CLOCK_EVERY, GAME_KEEPALIVE_MS, KEEPALIVE, KEEPALIVE_ACK, keepaliveTicks } from '@swm/shared/keepalive';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

type State = Extract<QuizServerMessage, { t: 'state' }>;
const LETTERS = ['A', 'B', 'C', 'D'];

/** Oyunu `app`'in içine kurar; dönen işlev bağlantıyı ve zamanlayıcıları kapatır. */
/** Questions this browser has seen (newest last), so the next games pick others (P9). */
const SEEN_KEY = 'quiz:seen';
function seenIds(): number[] {
  try {
    const list = JSON.parse(load(SEEN_KEY) || '[]') as unknown;
    return Array.isArray(list) ? list.filter((id): id is number => Number.isInteger(id) && id >= 0).slice(-QUIZ_SEEN_KEEP) : [];
  } catch {
    return [];
  }
}
function rememberSeen(id: number): void {
  const list = seenIds();
  if (list.includes(id)) return;
  save(SEEN_KEY, JSON.stringify([...list, id].slice(-QUIZ_SEEN_KEEP)));
}


/** GP2: this game's "How to play" texts (its own, like every game chunk's; the room page's i18n stays small). */
const TEXT = {
  en: {
    how1: 'Answer fast',
    how1Line: 'Pick one of four answers before the time runs out; the faster, the more points.',
    how2: 'See who was right',
    how2Line: 'Sure of your answer? Press ×2 before it shows: if you’re right, your points double. Then the right answer lights up, with everyone’s picks.',
    how3: 'Top the podium',
    how3Line: 'After ten questions, the most points win.',
    endWin: 'The sharpest mind in the room!',
    endLose: 'So close. One more round?',
    endLoseBig: 'Not your round this time. One more?',
    endDraw: "It's a tie! Play again to settle it.",
    endOver: 'What a quiz!',
    refAll: 'Everyone got it!',
    refStreak: '{n} in a row!',
    refTricky: 'A tricky one!',
    'mode.classic': 'Classic',
    'mode.tournament': 'Tournament',
    'laps': 'Picks each',
    'level': 'Level',
    'level.mix': '🎲 Mixed',
    'level.easy': '★ Easy',
    'level.medium': '★★ Medium',
    'level.hard': '★★★ Hard',
    'double': '×2 Double',
    'second': '↺ Second chance',
    'doubleTitle': 'Joker: press it after you answer, until the answer shows: right = double points, wrong = 0. Pressed before answering, it costs the first-answer bonus. Once a game.',
    'secondTitle': 'Joker: if your answer is wrong, try once more for half points (once per game)',
    'doubleName': 'Double',
    'secondName': 'Second chance',
    'jokersHead': 'Jokers · once a game each',
    'fiftyLine': 'Removes two wrong answers',
    'doubleLine': 'Right: double points. Wrong: 0',
    'doubleNow': 'Press now: double this answer',
    'secondLine': 'Wrong? One more try, half points',
    'jokerUsedShort': 'Used',
    'doubleBy': '×2 {name} plays Double',
    'secondBy': '↺ {name} takes a Second chance',
    'tryAgain': 'Not quite! One more try, for half points',
    'roundN': 'Round {round}/{rounds}',
    'pickYours': 'Your pick! Choose the next round’s topic',
    'pickWait': '{name} is choosing the topic…',
    'roundWon': '🏆 {names} won round {n}',
    'roundNone': 'Nobody scored in round {n}',
    'wins': '🏆 {n} round wins',
    'podium': '🏆{wins} · {points} pts',
    'rulesTourFinale': '{rounds} rounds of 3 questions; everyone picks a topic in turn. The best score wins a round. Then a 5-question finale: only the closest number guess scores (200; when guesses are equally close, the faster one gets more).',
    'rulesWinPoints': 'The most points win (a tie goes to round wins).',
    'rulesWinTrophies': 'The most round wins take it (a tie goes to points).',
    'winBy': 'Winner by',
    'winBy.points': '⭐ Points',
    'winBy.trophies': '🏆 Trophies',
    'podiumPoints': '{points} pts · 🏆{wins}',
    'guessTag': '🎯 Closest guess wins',
    'guessBad': 'Type a number, like 1889 or 3.5',
    'answerLabel': 'Right answer',
    'colGuess': 'Guess',
    'colOff': 'Off by',
    'colPoints': 'Points',
    'exact': 'Exact!',
    'guessWin': '🎯 Closest! +{points}',
    'guessTie': '🎯 Tied for closest · #{place} to answer · +{points}',
    'guessNone': 'Not the closest this time',
    'refExact': 'Spot on! Exactly right!',
    'finale': '🏁 Finale · {i}/{n}',
    'finaleTag': '🏁 Finale: only the closest scores, {points}',
  },
  tr: {
    how1: 'Hızlı cevapla',
    how1Line: 'Süre bitmeden dört cevaptan birini seç; ne kadar hızlıysan o kadar çok puan.',
    how2: 'Kim bildi, gör',
    how2Line: 'Cevabından emin misin? Doğru cevap görünmeden ×2’ye bas: doğruysa puanın iki katı. Sonra doğru cevap yanar, herkesin seçtiğiyle birlikte.',
    how3: 'Kürsüye çık',
    how3Line: 'On sorunun sonunda puanı en çok olan kazanır.',
    endWin: 'Odanın en keskin zekâsı!',
    endLose: 'Çok yaklaştın. Bir tur daha?',
    endLoseBig: 'Bu tur senin değildi. Bir tur daha?',
    endDraw: 'Berabere! Bir el daha oynayıp kazananı belirleyin.',
    endOver: 'Ne yarışmaydı!',
    refAll: 'Herkes bildi!',
    refStreak: 'Üst üste {n}!',
    refTricky: 'Zorlu bir soruydu!',
    'mode.classic': 'Klasik',
    'mode.tournament': 'Turnuva',
    'laps': 'Kişi başı seçim',
    'level': 'Seviye',
    'level.mix': '🎲 Karışık',
    'level.easy': '★ Kolay',
    'level.medium': '★★ Orta',
    'level.hard': '★★★ Zor',
    'double': '×2 Çift puan',
    'second': '↺ İkinci şans',
    'doubleTitle': 'Joker: cevapladıktan sonra, cevap görünene kadar bas: doğruysa iki kat puan, yanlışsa 0. Cevaplamadan basarsan ilk bilen bonusunu kaybedersin. Oyunda bir kez.',
    'secondTitle': 'Joker: cevabın yanlışsa bir kez daha dene, yarım puan (oyunda bir kez)',
    'doubleName': 'Çift puan',
    'secondName': 'İkinci şans',
    'jokersHead': 'Jokerler · oyunda birer kez',
    'fiftyLine': 'İki yanlış cevabı siler',
    'doubleLine': 'Doğruysa iki kat puan, yanlışsa 0',
    'doubleNow': 'Şimdi bas: bu cevap iki kat',
    'secondLine': 'Yanlışsa bir hak daha, yarım puan',
    'jokerUsedShort': 'Kullanıldı',
    'doubleBy': '×2 {name} Çift puan oynadı',
    'secondBy': '↺ {name} İkinci şans aldı',
    'tryAgain': 'Olmadı! Bir hakkın daha var, yarım puan',
    'roundN': 'Tur {round}/{rounds}',
    'pickYours': 'Sıra sende! Turun konusunu seç',
    'pickWait': '{name} konuyu seçiyor…',
    'roundWon': '🏆 {n}. turu {names} kazandı',
    'roundNone': '{n}. turda kimse puan alamadı',
    'wins': '🏆 {n} tur kazandı',
    'podium': '🏆{wins} · {points} puan',
    'rulesTourFinale': '3 soruluk {rounds} tur; herkes sırayla konu seçer. Turu en çok puanı alan kazanır. Sonra 5 soruluk final: yalnızca en yakın sayı tahmini 200 puan alır (eşit yakın tahminlerde hızlı olan daha çok alır).',
    'rulesWinPoints': 'En çok puanı olan kazanır (eşitlikte kazanılan tur sayısı).',
    'rulesWinTrophies': 'En çok tur kazanan kazanır (eşitlikte puan).',
    'winBy': 'Kazanma',
    'winBy.points': '⭐ Puan',
    'winBy.trophies': '🏆 Kupa',
    'podiumPoints': '{points} puan · 🏆{wins}',
    'guessTag': '🎯 En yakın tahmin kazanır',
    'guessBad': 'Bir sayı yaz, örneğin 1889 ya da 3,5',
    'answerLabel': 'Doğru cevap',
    'colGuess': 'Tahmin',
    'colOff': 'Fark',
    'colPoints': 'Puan',
    'exact': 'Tam!',
    'guessWin': '🎯 En yakın sen! +{points}',
    'guessTie': '🎯 En yakınlarla berabere · {place}. cevaplayan · +{points}',
    'guessNone': 'Bu sefer en yakın sen değilsin',
    'refExact': 'Tam isabet! Birebir doğru!',
    'finale': '🏁 Final · {i}/{n}',
    'finaleTag': '🏁 Final: yalnızca en yakın tahmin {points} puan alır',
  },
} as const;
const tx = (key: keyof (typeof TEXT)['en']): string => (lang() === 'tr' ? TEXT.tr : TEXT.en)[key];
/** QZ2: this chunk's own texts with {placeholders} (kept out of the room page's i18n). */
const tq = (key: keyof (typeof TEXT)['en'], vars: Record<string, string | number> = {}): string =>
  tx(key).replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));

export function mountQuiz(app: HTMLElement, gameId: string, name: string, avatar: Avatar): () => void {
  app.innerHTML = `
    <div class="xox-page draw-page quiz-page" data-fill>
      <div class="draw-main">
        <section class="card quiz-main">
          <div class="draw-top">
            <span id="quiz-n" class="muted small"></span>
            <span id="quiz-cat" class="quiz-cat"></span>
            <span class="quiz-top-right">
              <span id="quiz-jokers" class="quiz-jokers"></span>
              <span id="quiz-timer" class="draw-timer"></span>
            </span>
          </div>
          <div class="draw-bar" aria-hidden="true"><i id="quiz-time"></i></div>
          <div id="quiz-body" class="quiz-body" aria-live="polite"></div>
        </section>
        <aside class="card draw-side">
          <ul id="quiz-players" class="draw-players quiz-players"></ul>
          <section id="quiz-joker-panel" class="quiz-joker-panel"></section>
        </aside>
      </div>
      <div id="quiz-flash" hidden></div>
    </div>`;
  translate(app);
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => app.querySelector<T>(sel)!;

  let state: State | null = null;
  let me: string | null = null;
  let offset = 0;
  /** Bu soruda benim seçtiğim (sunucu açıklamaya kadar söylemez). */
  let myPick: { n: number; pick: number } | null = null;
  /** Options my 50:50 hid on question `n`. */
  let fifty: { n: number; hide: number[] } | null = null;
  /** Test Lab `quiz.plan` (QZ10): waiting for the server's plan lines. */
  let planWait: ((lines: string[]) => void) | null = null;
  /** QZ2 jokers: the question I played one on (one per question) and which; my Second chance's wrong first try. */
  let myJoker: { n: number; kind: QuizJoker } | null = null;
  let retry: { n: number; wrong?: number } | null = null;
  /** States seen between games (lobby / over): the lab's "jump to the result card" stops once its game is over, even
   * when a rematch started before its next step (it skipped the new game's first question: quiz-click, CI). */
  let endings = 0;
  /** The jokers in the top bar: always the same three small buttons in the same place (hidden off a question, the
   * space kept), an icon each with the full name for screen readers and as a tooltip. */
  const jokerRow = $('#quiz-jokers');
  const jokerPanel = $('#quiz-joker-panel');
  jokerPanel.append(el('h4', { class: 'qj-head' }, tx('jokersHead')));
  /** Test Lab `games.crowd` (GL3): a made-up crowd of 15 in the players' list, me 15th (until the table's next state). */
  let labCrowd: State['players'] | null = null;
  /** GL3: how many rows the players' list shows before "…" and my own row: a phone's tab has room for two rows of chips;
   * on a computer, as many as the side column holds above the jokers (at most 10: the owner's pick), at least 3. */
  const listMax = (): number => {
    if (app.closest('#game-stage.in-tab')) return 4;
    const side = app.querySelector<HTMLElement>('.draw-side');
    const list = app.querySelector<HTMLElement>('#quiz-players');
    const rowH = (list?.querySelector<HTMLElement>('li.draw-player')?.offsetHeight ?? 34) + 4;
    if (!side || !list || side.clientHeight === 0) return 6;
    const panel = jokerPanel.offsetHeight ? jokerPanel.offsetHeight + 16 : 0;
    // Room for the rows, the "…" and my own row (two more), and the list's padding.
    const rows = Math.floor((side.clientHeight - panel - 24) / rowH) - 2;
    return Math.max(3, Math.min(10, rows));
  };
  const JOKER_ICON: Record<QuizJoker, string> = { fifty: '½', double: '×2', second: '↺' };
  const jokerButtons = (['fifty', 'double', 'second'] as const).map((kind) => {
    const b = el('button', { type: 'button', class: `quiz-joker joker-${kind}` }) as HTMLButtonElement;
    b.addEventListener('click', () => {
      const s = state;
      if (!s || s.phase !== 'question' || b.disabled) return;
      myJoker = { n: s.n, kind };
      send({ t: 'joker', n: s.n, kind });
      render();
    });
    jokerRow.append(b);
    // GL3 (owner: "the jokers into the empty area at the bottom right, big, with a short explanation"): on a computer
    // the same joker is a big button in the side column under the players (quiz.css shows one of the two sets).
    const name = el('b', { class: 'qj-name' });
    const line = el('span', { class: 'qj-line' });
    const big = el('button', { type: 'button', class: `quiz-joker quiz-joker-big joker-${kind}` }, el('span', { class: 'qj-icon', 'aria-hidden': 'true' }, JOKER_ICON[kind]), el('span', { class: 'qj-text' }, name, line)) as HTMLButtonElement;
    big.addEventListener('click', () => b.click());
    jokerPanel.append(big);
    return { kind, b, big, name, line };
  });
  /** The previous state (sounds play on changes only: joining mid-game is quiet). */
  let lastKey = '';
  /** The question whose options already slid in (later renders of it don't replay that). */
  let shownN = 0;
  let lastTick = 0;
  const body = $('#quiz-body');
  /** The question on screen (QZ2: kept between states so a press always lands on the button it started on). */
  let view: { n: number; q: string; texts: string[]; list: HTMLElement; buttons: HTMLButtonElement[]; note: HTMLElement; fresh: boolean; guess?: Guess } | null = null;
  /** A closest-guess question's box (QZ5): the number field, its button, and the reveal's guesses by place. */
  interface Guess {
    input: HTMLInputElement;
    go: HTMLButtonElement;
    said: HTMLElement;
  }
  /** My guess for question `n` (shown back in the field until the reveal). */
  let myGuess: { n: number; num: number; text: string } | null = null;
  function answerGuess(n: number, text: string): void {
    if (!state || state.phase !== 'question' || state.n !== n || (myPick && myPick.n === n)) return;
    if (state.players.find((p) => p.id === me)?.answered) return;
    const num = parseGuess(text);
    if (num === null) {
      flash(tq('guessBad'));
      return;
    }
    myPick = { n, pick: -1 };
    myGuess = { n, num, text: text.trim() };
    send({ t: 'answer', n, num });
    playSound('locked');
    render();
  }
  function buildGuess(n: number, question: string): NonNullable<typeof view> {
    // A text field with the number keypad (not type="number": that one refuses "1.440" / "3,14" and spins on a wheel).
    const input = el('input', { type: 'text', inputmode: 'decimal', class: 'quiz-type-input', maxlength: '20', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'send', 'aria-label': t('quiz.typeLabel'), placeholder: t('quiz.typeHere') }) as HTMLInputElement;
    const go = el('button', { type: 'submit', class: 'btn primary quiz-type-go' }, t('quiz.typeSend')) as HTMLButtonElement;
    const form = el('form', { class: 'quiz-type' }, input, go);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      answerGuess(n, input.value);
    });
    const said = el('ul', { class: 'quiz-said' });
    const note = el('p', { class: 'quiz-note' });
    // The note sits right under the field, so "locked in" and the reveal's answer appear in the same place.
    // QZ6: only the closest guess scores (200; equally close ones by speed).
    body.replaceChildren(el('p', { class: 'quiz-round-result' }, state?.finale ? tq('finaleTag', { points: QUIZ_GUESS_POINTS[0] }) : tq('guessTag')), el('h3', { class: 'quiz-question' }, question), form, note, said);
    shownN = n;
    // A keyboard is there: the field is ready to type into (a phone's keyboard opens on a tap).
    if (hasMouse()) queueMicrotask(() => input.focus({ preventScroll: true }));
    return { n, q: question, texts: [], list: form, buttons: [], note, fresh: false, guess: { input, go, said } };
  }
  /** A number as the table's language writes it (1,889.5 / 1.889,5). */
  const showNum = (n: number): string => n.toLocaleString(lang() === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 2, useGrouping: Math.abs(n) >= 10_000 });
  /** My answer to option `i` of question `n`: once, on the first press (pointer, key or screen reader). */
  function answer(n: number, i: number): void {
    if (!state || state.phase !== 'question' || state.n !== n || (myPick && myPick.n === n)) return;
    if (fifty && fifty.n === n && fifty.hide.includes(i)) return;
    if (retry && retry.n === n && retry.wrong === i) return;
    if (state.players.find((p) => p.id === me)?.answered) return;
    myPick = { n, pick: i };
    send({ t: 'answer', n, pick: i });
    playSound('locked');
    render();
  }
  function buildQuestion(n: number, question: string, texts: string[]): NonNullable<typeof view> {
    const buttons = texts.map((text, i) => {
      const b = el(
        'button',
        { type: 'button', class: `quiz-option opt-${i}` },
        el('span', { class: 'quiz-letter', 'aria-hidden': 'true' }, LETTERS[i]!),
        el('span', { class: 'quiz-text' }, text),
        el('span', { class: 'quiz-pickers' }),
      );
      // The press counts at once (a touch or mouse press, not its release); keys and screen readers come as a click.
      b.addEventListener('pointerdown', (e) => {
        if (e.button === 0 && !b.disabled) answer(n, i);
      });
      b.addEventListener('click', () => answer(n, i));
      return b;
    });
    const list = el('div', { class: `quiz-options${texts.length === 2 ? ' two' : ''}` }, ...buttons);
    const note = el('p', { class: 'quiz-note' });
    body.replaceChildren(el('h3', { class: 'quiz-question' }, question), list, note);
    // The slide-in plays once, on the question's first render.
    const built = { n, q: question, texts: [...texts], list, buttons, note, fresh: shownN !== n };
    shownN = n;
    return built;
  }
  /** Who had used their joker at the last state (a new one is announced to everyone). */
  let jokers = new Set<string>();
  let primed = false;
  const hint = gameHint($('#quiz-flash'));
  const flash = (text: string) => hint.show(text, 2200);
  // GP3: the tables' result card at the end, with the podium inside.
  const result = resultCard(app.firstElementChild as HTMLElement, resultStub());
  const endLines = () => ({ win: tx('endWin'), lose: tx('endLose'), loseBig: tx('endLoseBig'), draw: tx('endDraw'), over: tx('endOver') });
  // GP4: Stub the referee says a kind word at a reveal (everyone right, my streak, a tricky one); never a mistake.
  // QZ8: in the card's top left, over "Question 3/10" (quiz.css): at the table's bottom right he covered a player's chip
  // on a phone and the result card's "Settings and scores"; the result card puts him away (`hide`).
  const ref = referee($('.quiz-main'));
  function refereeLine(s: State): void {
    // QZ5: a closest guess that hit the number exactly.
    if (s.guess) {
      if (s.value !== undefined && s.players.some((p) => p.guess === s.value)) ref.say(tx('refExact'), 'cheer');
      return;
    }
    const playing = s.players.filter((p) => p.online);
    const right = playing.filter((p) => p.pick === s.correct);
    const mine = s.players.find((p) => p.id === me);
    if (playing.length >= 2 && right.length === playing.length) ref.say(tx('refAll'), 'cheer');
    else if (mine && mine.pick === s.correct && mine.streak >= 3) ref.say(tx('refStreak').replace('{n}', String(mine.streak)), 'cheer');
    else if (playing.length >= 1 && right.length === 0) ref.say(tx('refTricky'), 'gasp');
  }

  /**
   * GL7 (local hand tests round 6, a phone: the profile menu opened from Me stayed over a question that started
   * meanwhile): a new question wins. The room's profile menu closes (its own button toggles it), unless I am typing in
   * it; dialogs that ask something stay (they close themselves).
   */
  function yieldToQuestion(): void {
    if (!app.getClientRects().length) return;
    const pop = document.querySelector<HTMLElement>('.profile-pop:not([hidden])');
    if (!pop || (pop.contains(document.activeElement) && document.activeElement?.matches('input, textarea'))) return;
    document.querySelector<HTMLButtonElement>('.profile-btn')?.click();
  }

  function sounds(s: State, mine: State['players'][number] | undefined): void {
    const key = `${s.phase}:${s.n}`;
    if (lastKey !== '' && key !== lastKey && s.phase === 'reveal') refereeLine(s);
    // QZ8 (first look): his reveal line never stays into the next question ("A tricky one!" with 15 s left).
    if (key !== lastKey && s.phase === 'question') ref.hide();
    if (lastKey !== '' && key !== lastKey && s.phase === 'question') yieldToQuestion();
    if (lastKey !== '' && key !== lastKey && mine) {
      if (s.phase === 'question') playSound('roundMine');
      else if (s.phase === 'reveal') playSound(mine.gained ? 'guessRight' : 'wrong');
      else if (s.phase === 'over') playSound('podium');
    }
    lastKey = key;
  }

  /** Tournament (QZ2): the round's picker chooses a topic (the others watch); the last round's winners above. */
  let pickView: { key: string; buttons: HTMLButtonElement[] } | null = null;
  function renderPick(s: State): void {
    const mine = s.picker === me;
    const picker = s.players.find((p) => p.id === s.picker);
    const offer = s.offer ?? [];
    const key = `${s.round}:${offer.join(',')}:${mine}`;
    const last = (s.round ?? 1) - 1;
    const names = (s.roundWin ?? []).map((id) => s.players.find((p) => p.id === id)?.name).filter(Boolean).join(', ');
    // Built once per round (a state while the picker presses must not swap the button under the press).
    if (!pickView || pickView.key !== key || !body.contains(pickView.buttons[0] ?? null)) {
      const buttons = offer.map((cat) => {
        const b = el('button', { type: 'button', class: 'quiz-option quiz-pick-cat' }, el('span', { class: 'quiz-text' }, t(`quiz.cat.${cat}`))) as HTMLButtonElement;
        const choose = () => {
          if (!b.disabled && state?.phase === 'pick' && state.picker === me) {
            send({ t: 'pick', cat });
            for (const x of buttons) x.disabled = true;
            b.classList.add('picked');
          }
        };
        b.addEventListener('pointerdown', (e) => e.button === 0 && choose());
        b.addEventListener('click', choose);
        b.disabled = !mine;
        return b;
      });
      body.replaceChildren(
        el('p', { class: 'quiz-round-result' }, last > 0 ? (names ? tq('roundWon', { names, n: last }) : tq('roundNone', { n: last })) : ''),
        el('h3', { class: 'quiz-question' }, mine ? tq('pickYours') : tq('pickWait', { name: picker?.name ?? '…' })),
        el('div', { class: 'quiz-options quiz-pick' }, ...buttons),
      );
      pickView = { key, buttons };
      if (mine) playSound('roundMine');
    }
  }

  function render(): void {
    if (state) setGameLive(state.phase !== 'lobby' && state.phase !== 'over' && state.players.some((p) => p.id === me));
    if (!state) return;
    const s = state;
    const mine = s.players.find((p) => p.id === me);
    sounds(s, mine);
    // Every new joker is announced to the table (not on the first state: joining mid-game announces nothing).
    const used = new Set(s.players.flatMap((p) => [...(p.jokers ?? (p.joker ? ['fifty'] : []))].map((k) => `${p.id}:${k}`)));
    if (primed && s.phase === 'question')
      for (const p of s.players)
        for (const kind of p.jokers ?? (p.joker ? ['fifty' as const] : []))
          // My own Double / Second chance shows on its pressed button; the others' are announced.
          if (!jokers.has(`${p.id}:${kind}`) && (kind === 'fifty' || p.id !== me)) flash((kind === 'fifty' ? t('quiz.jokerBy', { name: p.id === me ? t('games.you') : p.name }) : tq(kind === 'double' ? 'doubleBy' : 'secondBy', { name: p.id === me ? t('games.you') : p.name })));
    jokers = used;
    primed = true;
    if (s.phase === 'lobby' || s.phase === 'over' || s.phase === 'pick') retry = null;
    if (s.phase === 'lobby' || s.phase === 'over') ref.hide();
    // GL3: at most `listMax()` rows; below them "…" and my own row with my place.
    $('#quiz-players').replaceChildren(
      ...capRows(labCrowd ?? (s.rounds ? tournamentOrder(s.players, s.win) : [...s.players].sort((a, b) => b.score - a.score)), (p) => p.id === me, listMax(), (p, place, cut) =>
          el(
            'li',
            { class: `draw-player${p.online ? '' : ' away'}${s.phase === 'question' && p.answered ? ' guessed' : ''}${p.id === me ? ' me' : ''}` },
            cut ? el('b', { class: 'game-cap-place' }, `${place}.`) : null,
            avatarNode(p.avatar, 'draw-avatar'),
            // GL6 (owner's hand tests round 4: "Sam (you)" cut to "Sam (…" in the phone strip): "(you)" never shrinks,
            // only the name gets the "…".
            el('span', { class: 'draw-pname' }, p.name),
            p.id === me ? el('span', { class: 'quiz-you' }, `(${t('games.you')})`) : null,
            el('span', { class: 'draw-badge', 'aria-hidden': 'true' }, s.phase === 'question' && p.answered ? '✅' : s.phase === 'reveal' && p.gained ? `+${p.gained}` : ''),
            p.streak >= 2 && s.phase !== 'lobby' ? el('span', { class: 'quiz-streak', title: t('quiz.streak', { n: p.streak }) }, `🔥${p.streak}`) : null,
            s.phase !== 'lobby' && s.phase !== 'over' && (p.jokers?.length || p.joker)
              ? el('span', { class: 'quiz-joker-used', title: t('quiz.joker') }, (p.jokers ?? ['fifty']).map((k) => JOKER_ICON[k]).join(' '))
              : null,
            s.rounds ? el('span', { class: 'quiz-wins', title: tq('wins', { n: p.wins ?? 0 }) }, `🏆${p.wins ?? 0}`) : null,
            el('b', { class: 'draw-score' }, String(p.score)),
          ),
      ),
    );
    app.firstElementChild!.classList.toggle('draw-lobby', s.phase === 'lobby' || s.phase === 'over');
    // QZ7: the phase and the question's kind for the harnesses (games sweep `quizLong`).
    (app.firstElementChild as HTMLElement).dataset.phase = s.phase;
    (app.firstElementChild as HTMLElement).dataset.kind = s.guess ? 'guess' : `${s.options?.length ?? 0}`;
    // A tournament counts its questions per round ("Round 2/4 · Question 1/3").
    const inRound = s.rounds ? ((s.n - 1) % QUIZ_ROUND_QUESTIONS) + 1 : s.n;
    $('#quiz-n').textContent =
      s.phase === 'lobby'
        ? t('draw.players', { n: s.players.filter((p) => p.online).length, max: QUIZ_MAX_PLAYERS })
        : s.phase === 'over'
          ? ''
          : s.finale
            ? tq('finale', { i: s.n - (s.total - QUIZ_FINALE_QUESTIONS), n: QUIZ_FINALE_QUESTIONS })
            : s.rounds
            ? `${tq('roundN', { round: s.round ?? 1, rounds: s.rounds })}${s.phase === 'pick' ? '' : ` · ${inRound}/${QUIZ_ROUND_QUESTIONS}`}`
            : t('quiz.n', { n: s.n, total: s.total });
    // The topic (QZ6: no difficulty stars any more: every question is worth the same).
    $('#quiz-cat').textContent = s.cat && (s.phase === 'question' || s.phase === 'reveal') ? t(`quiz.cat.${s.cat}`) : '';
    // QZ2 jokers: while I can still answer; each kind once a game, one per question (the server checks too); ×2 also
    // after my answer, until the reveal (QZ3: "double points for this one"). The row
    // keeps its place off a question (hidden, not removed), so nothing below it moves.
    const answeredNow = (myPick && myPick.n === s.n) || !!mine?.answered || (retry?.n === s.n);
    // QZ5: no joker on a closest-guess question (the row stays, its buttons off).
    const asking = s.phase === 'question' && !!mine && !s.guess;
    jokerRow.classList.toggle('off', !asking);
    const usedKinds = new Set<QuizJoker>(mine?.jokers ?? (mine?.joker ? ['fifty'] : []));
    for (const { kind, b, big, name, line } of jokerButtons) {
      const label = kind === 'fifty' ? `½ ${t('quiz.joker')}` : tq(kind === 'double' ? 'double' : 'second');
      if (b.textContent !== JOKER_ICON[kind]) b.textContent = JOKER_ICON[kind];
      b.setAttribute('aria-label', label);
      const onThis = myJoker?.n === s.n;
      const twoOptions = (s.options?.length ?? 0) < 4;
      b.disabled = !asking || usedKinds.has(kind) || onThis || (!!answeredNow && (kind !== 'double' || retry?.n === s.n)) || (kind === 'fifty' && twoOptions);
      // QZ3: once I answered, ×2 is the one joker left to press; it says so.
      b.classList.toggle('ready', kind === 'double' && !b.disabled && !!answeredNow);
      b.setAttribute('aria-pressed', String(onThis && myJoker?.kind === kind));
      b.title = `${label}: ` + (usedKinds.has(kind) && !(onThis && myJoker?.kind === kind) ? t('quiz.jokerUsed') : (kind === 'fifty' ? t('quiz.jokerTitle') : tq(kind === 'double' ? 'doubleTitle' : 'secondTitle')));
      // The big twin (GL3): the same state, its name and a short line (or "Used" / "Now: double this answer").
      const used = usedKinds.has(kind) && !(onThis && myJoker?.kind === kind);
      big.disabled = b.disabled;
      big.classList.toggle('ready', b.classList.contains('ready'));
      big.classList.toggle('used', used);
      big.setAttribute('aria-pressed', b.getAttribute('aria-pressed')!);
      big.title = b.title;
      name.textContent = kind === 'fifty' ? t('quiz.joker') : tx(kind === 'double' ? 'doubleName' : 'secondName');
      line.textContent = used ? tx('jokerUsedShort') : b.classList.contains('ready') ? tx('doubleNow') : tx(kind === 'fifty' ? 'fiftyLine' : kind === 'double' ? 'doubleLine' : 'secondLine');
    }
    jokerPanel.classList.toggle('off', !asking);

    // QZ6: a tournament ranks by the host's rule (points, a tie to round wins; or trophies, a tie to points): the
    // podium shows both (the score only orders it).
    const byTrophies = s.win === 'trophies';
    const ranked = s.rounds
      ? tournamentOrder(s.players, s.win).map((p) => ({
          ...p,
          score: byTrophies ? (p.wins ?? 0) * 1_000_000 + p.score : p.score * 100 + (p.wins ?? 0),
          label: tq(byTrophies ? 'podium' : 'podiumPoints', { wins: p.wins ?? 0, points: p.score }),
        }))
      : s.players;
    if (s.phase === 'over') showPointsResult(result, `quiz:${gameId}`, ranked, s.host, me, endLines(), () => send({ t: 'start' }));
    else result.hide();
    const tour = s.mode === 'tournament';
    if (s.phase === 'lobby' || s.phase === 'over') {
      endings++;
      // A new game numbers its questions from 1 again: what I picked in the last one must not carry over.
      myPick = null;
      myGuess = null;
      fifty = null;
      myJoker = null;
      const online = s.players.filter((p) => p.online).length;
      const go = el('button', { type: 'button', class: 'btn primary' }, t(s.phase === 'over' ? 'quiz.again' : 'draw.start'));
      const lead = s.players.find((p) => p.id === s.host);
      // Only the host starts (the server checks too).
      go.disabled = online < 2 || (!!lead && s.host !== me);
      go.addEventListener('click', () => send({ t: 'start' }));
      // Two halves: what this is (title + rules / podium) and the setup (settings + start); side by side when the
      // box is wide and short.
      const intro =
        s.phase === 'over'
          ? el('div', { class: 'quiz-intro lobby-intro' }, el('h3', {}, t('games.over')), podium(ranked))
          : el('div', { class: 'quiz-intro lobby-intro' }, el('h3', {}, t('games.quiz.title')), el('p', { class: 'quiz-rules' }, tour ? `${tq('rulesTourFinale', { rounds: Math.max(2, online) * (s.laps ?? 1) })} ${tq(s.win === 'trophies' ? 'rulesWinTrophies' : 'rulesWinPoints')}` : t('quiz.rules', { count: s.count })));
      const parts: HTMLElement[] = [];
      const host = s.players.find((p) => p.id === s.host);
      const topics: QuizTopic[] = ['mix', ...QUIZ_CATEGORIES];
      parts.push(
        settingsPanel(
          [
            { label: t('games.lang'), value: s.lang, choices: langChoices, pick: (lang) => send({ t: 'settings', lang: lang as 'tr' | 'en' }) },
            // QZ2: the mode shares a row (the lobby keeps three rows, so it keeps its full size on a phone): Classic's
            // length row ends in "🏆 Tournament"; a tournament's picks row ends in "Classic".
            ...(tour
              ? [
                  { label: tq('laps'), value: s.laps ?? 1, choices: [...QUIZ_LAPS.map((n) => ({ value: n as string | number, label: String(n) })), { value: 'classic', label: tq('mode.classic') }], pick: (v: string | number) => send(v === 'classic' ? { t: 'settings', mode: 'classic' } : { t: 'settings', laps: v as 1 | 2 }) },
                  // QZ6: how the winner is decided (by points by default).
                  { label: tq('winBy'), value: s.win ?? 'points', choices: QUIZ_WIN_BY.map((w) => ({ value: w, label: tq(`winBy.${w}`) })), pick: (w: string | number) => send({ t: 'settings', win: w as QuizWinBy }) },
                ]
              : [
                  { label: t('quiz.topic'), value: s.topic, select: true, choices: topics.map((topic) => ({ value: topic, label: t(`quiz.cat.${topic}`) })), pick: (topic: string | number) => send({ t: 'settings', topic: topic as QuizTopic }) },
                  { label: t('quiz.count'), value: s.count, choices: [...QUIZ_COUNTS.map((n) => ({ value: n as string | number, label: String(n) })), { value: 'tournament', label: '🏆' }], pick: (v: string | number) => send(v === 'tournament' ? { t: 'settings', mode: 'tournament' } : { t: 'settings', count: v as 5 | 10 | 15 }) },
                ]),
            // QZ4: the questions' level (Mixed by default: every level, easier ones first).
            { label: tq('level'), value: s.level ?? 'mix', select: true, choices: QUIZ_LEVELS.map((level) => ({ value: level, label: tq(`level.${level}`) })), pick: (level: string | number) => send({ t: 'settings', level: level as QuizLevel }) },
          ],
          s.host === me || !host ? null : host.name,
        ),
      );
      if (s.phase === 'over') go.textContent = t('games.again');
      parts.push(go, el('p', { class: 'muted small' }, online < 2 ? t('draw.needTwo') : t('draw.ready', { n: online })));
      // CL2: the players are a row of faces in the card (no players column beside the lobby).
      if (s.phase === 'lobby') intro.append(lobbyPlayers(s.players, me, s.host));
      body.replaceChildren(el('div', { class: 'quiz-center lobby-card' }, intro, el('div', { class: 'quiz-setup lobby-setup' }, ...parts)));
      // The 🏆 chip (Tournament) is an icon to keep the row narrow on a phone: its name for screen readers and a tooltip.
      for (const chip of body.querySelectorAll<HTMLElement>('.game-chip, .game-setting-value'))
        if (chip.textContent === '🏆') {
          chip.setAttribute('aria-label', tq('mode.tournament'));
          chip.title = tq('mode.tournament');
        }
    } else if (s.phase === 'pick') {
      renderPick(s);
    } else {
      const reveal = s.phase === 'reveal';
      const picked = myPick && myPick.n === s.n ? myPick.pick : (mine?.pick ?? null);
      const hidden = fifty && fifty.n === s.n ? fifty.hide : [];
      // QZ2: the question's nodes are built once and then patched. Rebuilding them on every state (another player
      // answers, a joker) swapped the button under a press, so the click never came and a second one was needed.
      const texts = s.options ?? [];
      if (!view || view.n !== s.n || view.q !== (s.question ?? '') || !!view.guess !== !!s.guess || view.texts.join('\n') !== texts.join('\n') || !body.contains(view.list))
        view = s.guess ? buildGuess(s.n, s.question ?? '') : buildQuestion(s.n, s.question ?? '', texts);
      const v = view;
      if (v.guess) {
        // QZ5: the closest guess. Others' numbers are never sent before the reveal; then all show, closest first.
        const g = v.guess;
        const done = reveal || picked !== null;
        g.input.disabled = done;
        // GP1: in the reveal my guess is in the table: the field makes room for it.
        v.list.hidden = reveal;
        g.go.disabled = done;
        g.go.textContent = picked !== null ? t('quiz.typeSent') : t('quiz.typeSend');
        if (myGuess && myGuess.n === s.n && g.input.value !== myGuess.text) g.input.value = myGuess.text;
        // GP1 (owner, 22 Nov 2026): the reveal is a small table, one row per player: name, guess, how far off, points;
        // the right answer big above it.
        g.said.classList.toggle('quiz-gr', reveal);
        const guessed = reveal ? s.players.filter((p) => p.guess !== undefined).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)) : [];
        // One format for the whole table: thousands separators from 1000 up when any number in it reaches 10 000 (a
        // column of "1000" beside "12,345.5" read as two formats), none otherwise (years stay "1889").
        const offOf = (g: number) => (s.value === undefined ? null : Math.round(Math.abs(g - s.value) * 100) / 100);
        const grouped = [s.value ?? 0, ...guessed.flatMap((p) => [p.guess!, offOf(p.guess!) ?? 0])].some((x) => Math.abs(x) >= 10_000);
        // Five players or more: tighter rows (and a smaller question above them) so eight still fit without scrolling.
        g.said.classList.toggle('many', guessed.length > 4);
        const cellNum = (x: number) => x.toLocaleString(lang() === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 2, useGrouping: grouped && Math.abs(x) >= 1000 });
        g.said.replaceChildren(
          ...(reveal
            ? [
                el('li', { class: 'quiz-gr-answer' }, el('span', {}, tq('answerLabel')), el('b', {}, s.value === undefined ? '…' : cellNum(s.value))),
                ...(guessed.length
                  ? [
                      el('li', { class: 'quiz-gr-head', 'aria-hidden': 'true' }, el('span', {}), el('span', {}, tq('colGuess')), el('span', {}, tq('colOff')), el('span', {}, tq('colPoints'))),
                      ...guessed.map((p) => {
                        const off = offOf(p.guess!);
                        return el(
                          'li',
                          { class: `quiz-gr-row${p.gained ? ' right' : ''}${p.id === me ? ' me' : ''}` },
                          el('span', { class: 'quiz-gr-name' }, avatarNode(p.avatar, 'quiz-picker'), el('span', { class: 'quiz-gr-who' }, p.id === me ? `${p.name} (${t('games.you')})` : p.name)),
                          el('span', { class: 'quiz-gr-guess', 'aria-label': `${tq('colGuess')} ${cellNum(p.guess!)}` }, cellNum(p.guess!)),
                          el('span', { class: 'quiz-gr-off', 'aria-label': off === 0 ? tq('exact') : `${tq('colOff')} ${off === null ? '…' : cellNum(off)}` }, off === 0 ? tq('exact') : off === null ? '…' : cellNum(off)),
                          el('span', { class: 'quiz-gr-points', 'aria-label': `${tq('colPoints')} ${p.gained ?? 0}` }, p.gained ? `+${p.gained}` : '0'),
                        );
                      }),
                    ]
                  : []),
              ]
            : []),
        );
      }
      if (!reveal) v.list.classList.toggle('fresh', v.fresh);
      else v.list.classList.remove('fresh');
      v.buttons.forEach((b, i) => {
        b.classList.toggle('gone', hidden.includes(i));
        b.classList.toggle('picked', picked === i);
        b.classList.toggle('correct', reveal && i === s.correct);
        b.classList.toggle('wrong', reveal && picked === i && i !== s.correct);
        const tried = !reveal && retry?.n === s.n && retry.wrong === i;
        b.classList.toggle('tried', tried);
        b.disabled = reveal || picked !== null || hidden.includes(i) || tried;
        const pickers = reveal ? s.players.filter((p) => p.pick === i) : [];
        const box = b.querySelector('.quiz-pickers')!;
        if (box.childElementCount !== pickers.length || !reveal) box.replaceChildren(...pickers.map((p) => avatarNode(p.avatar, 'quiz-picker')));
      });
      const note = v.guess
        ? reveal
          ? `${mine?.gained ? (s.players.filter((p) => p.gained).length > 1 ? tq('guessTie', { place: mine.rank ?? 1, points: mine.gained }) : tq('guessWin', { points: mine.gained })) : picked === null && mine?.guess === undefined ? t('quiz.late') : tq('guessNone')}`
          : picked !== null
            ? t('quiz.waiting')
            : ''
        : reveal
        ? mine?.gained
          ? mine.rank
            ? t('quiz.rightRank', { rank: mine.rank, points: mine.gained })
            : t('quiz.right', { points: mine.gained })
          : picked === null
            ? t('quiz.late')
            : t('quiz.wrongAnswer')
        : picked !== null
          ? t('quiz.waiting')
          : '';
      v.note.textContent = note;
      v.note.classList.toggle('good', reveal && !!mine?.gained);
    }
    fitCard();
    tick();
  }

  /** QZ8: in the video's place (the stage's `fill`) the card's question and answers grow with the box; the longest
   * questions (151 characters in Turkish) or answers then ran past the card and the stage shrank the whole game (TR at
   * 1366 ≈ 10 px text, tablets ≈ 6 px). The card steps itself down instead (`qz-s1` … `qz-s3` in quiz.css: a smaller
   * question, lower answer buttons, never under 15 px text or 44 px buttons) until it fits. The trial classes are not
   * watched by the stage; the step it settles on is written to `data-squeeze` (watched), so the stage fits again. */
  const card = $('.quiz-main');
  const SQUEEZE = ['qz-s1', 'qz-s2', 'qz-s3'] as const;
  function fitCard(): void {
    const page = app.firstElementChild as HTMLElement;
    const on = !!app.closest('#game-stage.fill') && !page.classList.contains('draw-lobby');
    let level = 0;
    card.classList.remove(...SQUEEZE);
    if (on)
      while (level < SQUEEZE.length && card.scrollHeight > card.clientHeight + 1) {
        card.classList.remove(...SQUEEZE);
        card.classList.add(SQUEEZE[level]!);
        level++;
      }
    if (card.dataset.squeeze !== String(level)) card.dataset.squeeze = String(level);
  }
  const fitWatch = new ResizeObserver(() => fitCard());
  fitWatch.observe(body);

  function tick(): void {
    const s = state;
    const bar = $('#quiz-time');
    const timer = $('#quiz-timer');
    if (!s || s.endsAt === null) {
      bar.style.width = '0%';
      timer.textContent = '';
      return;
    }
    const left = Math.max(0, s.endsAt - (Date.now() + offset));
    const total = s.phase === 'question' ? quizAnswerMs(s.guess) : s.phase === 'pick' ? QUIZ_PICK_MS : QUIZ_REVEAL_MS;
    bar.style.width = `${Math.min(100, (left / total) * 100)}%`;
    bar.classList.toggle('low', s.phase === 'question' && left < 5000);
    timer.textContent = s.phase === 'question' || s.phase === 'pick' ? `${Math.ceil(left / 1000)}` : '';
    // The last 3 seconds tick, only while I still have to answer.
    const secs = Math.ceil(left / 1000);
    const waitingForMe = s.phase === 'question' && !(myPick && myPick.n === s.n) && s.players.some((p) => p.id === me && !p.answered);
    if (waitingForMe && secs >= 1 && secs <= 3 && secs !== lastTick) playSound('tick');
    lastTick = waitingForMe && secs <= 3 ? secs : 0;
    // Time is up but the phase hasn't moved: nudge the table with a real ping (any message makes it catch up). Since
    // QUOTA1a the page's keepalive no longer reaches the table, so this is the page's way to say "it's late".
    const now = Date.now();
    if (left === 0 && s.endsAt + 1500 < now + offset && now - nudgedAt > 3000) {
      nudgedAt = now;
      send({ t: 'ping' });
    }
  }
  let nudgedAt = 0;
  const ticker = window.setInterval(tick, 200);

  // ---- Bağlantı ----
  let ws: SwmSocket | null = null;
  let stopped = false;
  let pingAt = 0;
  // GHOST: the Test Lab's "go silent" keeps this page quiet, as a dead connection would be.
  const quiet = silence();
  function send(message: QuizClientMessage): void {
    if (quiet.on) return;
    if (ws?.readyState === OPEN) ws.send(JSON.stringify(message));
  }
  function sendKeepalive(): void {
    if (!quiet.on && ws?.readyState === OPEN) ws.send(KEEPALIVE);
  }
  function connect(): void {
    if (stopped) return;
    const socket = openSocket(`${location.origin.replace(/^http/, 'ws')}/api/quiz/${encodeURIComponent(gameId)}/ws`);
    ws = socket;
    link.attach(socket);
    const lang = document.documentElement.lang === 'en' ? 'en' : 'tr';
    socket.addEventListener('open', () =>
      socket.send(JSON.stringify({ t: 'hello', v: QUIZ_PROTOCOL_VERSION, name, avatar, cid: clientId(), lang, seen: encodeSeen(seenIds()) } satisfies QuizClientMessage)),
    );
    socket.addEventListener('message', (event) => {
      if (event.data === KEEPALIVE_ACK) return;
      let m: QuizServerMessage;
      try {
        m = JSON.parse(String(event.data)) as QuizServerMessage;
      } catch {
        return;
      }
      if (m.t === 'welcome') {
        me = m.you;
        offset = m.now - Date.now();
      } else if (m.t === 'pong') offset = m.now + (performance.now() - pingAt) / 2 - Date.now();
      else if (m.t === 'fifty') {
        fifty = { n: m.n, hide: m.hide };
        render();
      } else if (m.t === 'again') {
        // QZ2 Second chance: my first answer was wrong; the question opens again for me (that option stays out).
        retry = { n: m.n, ...(m.wrong !== undefined ? { wrong: m.wrong } : {}) };
        if (myPick?.n === m.n) myPick = null;
        flash(tq('tryAgain'));
        render();
      } else if (m.t === 'state') {
        state = m;
        if (typeof m.qid === 'number') rememberSeen(m.qid);
        render();
        tableDrawn(app);
      } else if (m.t === 'plan') {
        planWait?.(m.lines);
        planWait = null;
      } else if (m.t === 'error' && (m.code === 'version' || m.code === 'full')) {
        stopped = true;
        body.replaceChildren(el('p', { class: 'quiz-note' }, t(m.code === 'version' ? 'games.version' : 'games.full')));
      }
    });
    socket.addEventListener('close', () => {
      if (ws !== socket || stopped) return;
      setTimeout(connect, 1500);
    });
  }
  // GD1: a line that died without a close event is found and replaced (`link-watch.ts`); the seat follows the browser id.
  const link = watchLink('quiz', () => ws, quiet, () => {
    const old = ws;
    ws = null;
    old?.close();
    connect();
  });
  connect();
  // QUOTA1a: the free keepalive (answered without waking the table), a real ping once a minute (the clock offset).
  const ping = window.setInterval(
    keepaliveTicks(GAME_CLOCK_EVERY, sendKeepalive, () => {
      pingAt = performance.now();
      send({ t: 'ping' });
    }),
    GAME_KEEPALIVE_MS,
  );
  const close = () => {
    stopped = true;
    ws?.close();
  };
  const onLang = () => {
    translate(app);
    render();
  };
  addEventListener('pagehide', close);
  addEventListener('langchange', onLang);
  // Test Lab (DL3b): the current phase ends now (local lab server only).
  const offLab = debugHooks.register('table.quiz', () => ({
    commands: [
      quiet.command('quiz', { en: 'Quiz', tr: 'Bilgi yarışması' }),
      // QZ9: the end card with made-up scores: its line follows the margin ("So close" only when it was close), the
      // podium of two stands centred, and the lobby behind is dimmed and blurred.
      {
        id: 'quiz.result',
        title: { en: 'Quiz: show the end card with these scores', tr: 'Bilgi yarışması: bitiş kartını bu puanlarla göster' },
        help: { en: 'Shows the result card over this table with my score and Sam\u2019s ("0-189" when empty; "150-180" is a close loss, "189-189" a tie). Nothing is sent; the next state of the game puts it away.', tr: 'Bu masanın üstünde sonuç kartını benim ve Sam\u2019in puanıyla gösterir (boşsa "0-189"; "150-180" yakın bir yenilgi, "189-189" beraberlik). Hiçbir şey gönderilmez; oyunun sonraki durumu kartı kaldırır.' },
        tab: 'games',
        where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' },
        run: (arg?: string) => {
          const [mine, theirs] = (arg?.trim() || '0-189').split('-').map((n) => Math.max(0, Math.round(Number(n) || 0)));
          const self = me ?? 'me';
          showPointsResult(result, `quiz:lab:${Date.now()}`, [{ id: self, name, avatar, score: mine ?? 0 }, { id: 'lab-sam', name: 'Sam', score: theirs ?? 0 }], self, self, endLines(), () => result.hide());
          return document.querySelector('#game-stage .gr-line')?.textContent ?? '';
        },
      },
      // GL3 (card hooks): the capped players' list and the big jokers.
      {
        id: 'quiz.crowd',
        title: { en: 'Quiz: 15 players in the list, me 15th', tr: 'Bilgi yarışması: listede 15 oyuncu, ben 15.' },
        help: { en: 'Fills the players\u2019 list with 14 made-up players ahead of me (only on this screen; run again to put it away). The list shows its top rows (10 on a tall computer screen, 6 on a short one, 4 on a phone), then "…", then my own row with my place: "15.".', tr: 'Oyuncu listesini benden önde 14 uydurma oyuncuyla doldurur (sadece bu ekranda; geri almak için yeniden çalıştır). Liste en üst satırlarını (uzun bir bilgisayar ekranında 10, kısada 6, telefonda 4), sonra "…", sonra benim satırımı sıramla gösterir: "15.".' },
        tab: 'games',
        where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' },
        available: () => !!state || { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' },
        run: () => {
          if (labCrowd) labCrowd = null;
          else {
            const names = ['Alex', 'Sam', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Jamie', 'Avery', 'Quinn', 'Rowan', 'Skyler', 'Parker', 'Drew'];
            const mine = state!.players.find((p) => p.id === me);
            labCrowd = [
              ...names.map((n, i) => ({ id: `lab-${i}`, name: n, score: 1400 - i * 90, answered: i % 3 === 0, streak: 0, joker: false, online: true })),
              { id: me ?? 'me', name, avatar, score: Math.min(mine?.score ?? 0, 100), answered: false, streak: 0, joker: false, online: true },
            ];
          }
          render();
          const rows = [...app.querySelectorAll('#quiz-players > li')].map((li) => li.textContent?.trim() ?? '');
          return labCrowd ? `${rows.length} rows: ${rows.join(' | ')}` : 'crowd off';
        },
      },
      {
        id: 'quiz.jokers',
        title: { en: 'Quiz: what the joker panel shows', tr: 'Bilgi yarışması: joker paneli ne gösteriyor' },
        help: { en: 'The three jokers as this screen shows them: in the side column as big buttons with a line each (a computer), or as small buttons in the top bar (a phone); for each: on / off, used, and its line.', tr: 'Üç joker bu ekranda nasıl görünüyor: yan sütunda açıklamalı büyük düğmeler (bilgisayar) ya da üst çubukta küçük düğmeler (telefon); her biri için: açık / kapalı, kullanıldı mı ve satırı.' },
        tab: 'games',
        where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' },
        available: () => !!state || { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' },
        run: () => {
          const panel = jokerPanel.getBoundingClientRect();
          const where = panel.width > 0 && getComputedStyle(jokerPanel).display !== 'none' ? 'side column (big)' : 'top bar (small)';
          return `${where}: ` + jokerButtons.map(({ kind, big, line }) => `${kind} ${big.disabled ? 'off' : 'on'}${big.classList.contains('used') ? ' used' : ''} "${line.textContent}"`).join(' · ');
        },
      },
      // QZ10 (card hook): this game's questions so far (a tournament: every round's, the current one included), one
      // line each: level, style family, kind and topic. Check: no style twice in a row, no style more than twice in a
      // game of up to 20 (once in 5), about 20 % easy, 60 % medium, 20 % hard.
      { id: 'quiz.plan', title: { en: 'Quiz: show this game’s levels and styles', tr: 'Bilgi yarışması: bu oyunun seviyelerini ve soru türlerini göster' }, help: { en: 'Local lab server only: lists this game’s questions so far (in a tournament every round’s) with their level, style (population, capital, who made it …), kind and topic. No style should come twice in a row, none more than twice in a game of up to 20 questions, and Mixed is about 20 % easy, 60 % medium, 20 % hard.', tr: 'Sadece yerel test sunucusunda: bu oyunun şimdiye kadarki sorularını (turnuvada her turunkini) seviyesi, türü (nüfus, başkent, kim yaptı …), çeşidi ve konusuyla listeler. Hiçbir tür art arda iki kez gelmemeli, 20 soruya kadar bir oyunda ikiden fazla gelmemeli; Karışık seviye yaklaşık %20 kolay, %60 orta, %20 zor olmalı.' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : (!!state && state.phase !== 'lobby') || { en: 'only once a game has started', tr: 'sadece bir oyun başladıktan sonra' }, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: () =>
        new Promise<string>((done, fail) => {
          const timer = window.setTimeout(() => fail(new Error('No plan from the server')), 5000);
          planWait = (lines) => {
            window.clearTimeout(timer);
            done(lines.join('\n') || 'No questions yet');
          };
          send({ t: 'lab', op: 'plan' });
        }) },
      { id: 'quiz.referee', title: { en: 'Quiz: Stub reacts', tr: 'Bilgi yarışması: Stub tepki versin' }, help: { en: 'Stub says one of his reveal lines in the corner of the table.', tr: 'Stub masanın köşesinde cevap anındaki sözlerinden birini söyler.' }, tab: 'games', where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: () => ref.say(tx('refAll'), 'cheer') },
      // GL7: a question that starts closes the profile menu over it (a phone's Me: the menu stayed over the question).
      { id: 'quiz.yields', title: { en: 'Quiz: the next question closes the profile menu', tr: 'Bilgi yarışması: sonraki soru profil menüsünü kapatır' }, help: { en: 'Local lab server only: opens the profile menu over the running game, ends this phase until the next question starts, then writes whether the menu is closed (it must be).', tr: 'Sadece yerel test sunucusunda: süren oyunun üstünde profil menüsünü açar, sonraki soru başlayana kadar aşamayı bitirir, sonra menünün kapanıp kapanmadığını yazar (kapanmalı).' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : (!!state && state.phase !== 'lobby' && state.phase !== 'over') || { en: 'only while a game is going: start one first', tr: 'sadece oyun sürerken: önce bir oyun başlat' }, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: async () => {
        if (document.querySelector('.profile-pop')?.hasAttribute('hidden')) document.querySelector<HTMLButtonElement>('.profile-btn')?.click();
        const opened = !!document.querySelector('.profile-pop:not([hidden])');
        const from = state?.n ?? 0;
        for (let i = 0; i < 12 && state && !(state.phase === 'question' && state.n > from) && state.phase !== 'over'; i++) {
          if (state.phase !== 'question' || state.n === from) send({ t: 'lab', op: 'skip' });
          await new Promise((r) => setTimeout(r, 400));
        }
        const closed = !document.querySelector('.profile-pop:not([hidden])');
        return `${opened && closed ? 'ok' : 'FAIL'}: ${JSON.stringify({ opened, closed, phase: state?.phase, n: state?.n })}`;
      } },
      { id: 'quiz.skip', title: { en: 'Quiz: end this phase now', tr: 'Bilgi yarışması: bu aşamayı hemen bitir' }, help: { en: 'Local lab server only: the question / round / reveal ends at once.', tr: 'Sadece yerel test sunucusunda: soru / tur / cevap ekranı hemen biter.' }, tab: 'games', available: () => !labServerHere() ? LOCAL_ONLY : (!!state && state.phase !== 'lobby' && state.phase !== 'over') || { en: 'only while a game is going: start one first', tr: 'sadece oyun sürerken: önce bir oyun başlat' }, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: () => send({ t: 'lab', op: 'skip' }) },
      // QZ2 (card hook): a one-lap tournament starts now (the host, two or more at the table: a 🤖 friend will do).
      { id: 'quiz.tournament', title: { en: 'Quiz: start a tournament', tr: 'Bilgi yarışması: turnuva başlat' }, help: { en: 'Sets Tournament, one pick each, and starts: everyone picks a round’s topic in turn. Add a 🤖 friend first if you are alone.', tr: 'Turnuvayı seçer (kişi başı bir seçim) ve başlatır: herkes sırayla bir turun konusunu seçer. Yalnızsan önce bir 🤖 arkadaş ekle.' }, tab: 'games' as const, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, available: () => (!state ? { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' } : state.phase !== 'lobby' && state.phase !== 'over' ? { en: 'only between games', tr: 'sadece oyunlar arasında' } : state.host !== me ? { en: 'only the table’s host can start', tr: 'sadece masanın yöneticisi başlatabilir' } : state.players.filter((p) => p.online).length < 2 ? { en: 'needs two players: add a 🤖 friend', tr: 'iki oyuncu gerekir: bir 🤖 arkadaş ekle' } : true), run: () => { send({ t: 'settings', mode: 'tournament', laps: 1 }); send({ t: 'start' }); } },
      // QZ5 (card hook): the next classic game asks only closest-guess questions; the next tournament goes straight to
      // its five-question finale.
      { id: 'quiz.guess', title: { en: 'Quiz: next game only closest guesses', tr: 'Bilgi yarışması: sonraki oyun sadece en yakın tahmin' }, help: { en: 'Local lab server only: the next classic game this table starts asks only number questions where only the closest guess scores (equally close: 200 / 150 / 100 / 50 by speed).', tr: 'Sadece yerel test sunucusunda: bu masanın başlattığı sonraki klasik oyun yalnızca en yakın tahminin puan aldığı sayı soruları sorar (eşit yakınlarda hıza göre 200 / 150 / 100 / 50).' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : !!state || { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' }, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: () => send({ t: 'lab', op: 'guess' }) },
      { id: 'quiz.finale', title: { en: 'Quiz: next tournament only the finale', tr: 'Bilgi yarışması: sonraki turnuva sadece final' }, help: { en: 'Local lab server only: the next tournament this table starts skips the topic rounds and plays only its five closest-guess questions (no jokers).', tr: 'Sadece yerel test sunucusunda: bu masanın başlattığı sonraki turnuva konu turlarını atlar, yalnızca beş tahmin sorusunu oynar (jokersiz).' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : !!state || { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' }, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: () => send({ t: 'lab', op: 'finale' }) },
      // QZ7 (card hook): the next classic game asks the bank's longest questions of the table's language (the longest
      // question, the longest answers, the longest two-answer one, the longest number question); started at once when I
      // host a lobby with two or more online. A small phone must show each whole: 13 px text, 44 px buttons, no scroll.
      { id: 'quiz.long', title: { en: 'Quiz: play the longest questions', tr: 'Bilgi yarışması: en uzun soruları oyna' }, help: { en: 'Local lab server only: the next classic game asks the four longest questions of the table’s language (the longest question, the longest answers, the longest two-answer one and the longest number question) and starts if you can start it. On a small phone each must fit whole, with no scrolling; in the video’s place on a computer or tablet the card steps itself down and the game keeps its full size (13 px text or more).', tr: 'Sadece yerel test sunucusunda: bu masanın sonraki klasik oyunu masanın dilindeki en uzun dört soruyu sorar (en uzun soru, en uzun cevaplar, en uzun iki cevaplı soru, en uzun sayı sorusu) ve başlatabiliyorsan başlar. Küçük bir telefonda her biri kaydırmadan bütün sığmalı; bilgisayarda ya da tablette videonun yerinde kart kendini küçültür, oyun tam boyunda kalır (yazılar 13 px ya da büyük).' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : !state ? { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' } : state.phase !== 'lobby' && state.phase !== 'over' ? { en: 'only between games', tr: 'sadece oyunlar arasında' } : true, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, run: () => {
        send({ t: 'lab', op: 'long' });
        const s = state!;
        if (s.host === me && s.mode !== 'tournament' && s.players.filter((p) => p.online).length >= 2) {
          send({ t: 'start' });
          return 'The longest questions start now';
        }
        return 'The next classic game asks the longest questions';
      } },
      // QZ6 (card hook): in the reveal of a closest-guess question, check the points against the rule: only the
      // closest score, equally close ones 200 / 150 / 100 / 50 in their places (by speed), everyone else 0.
      { id: 'quiz.guessPoints', title: { en: 'Quiz: check the closest-guess points', tr: 'Bilgi yarışması: en yakın tahmin puanlarını denetle' }, help: { en: 'In the reveal of a number question: only the closest guess scores; equally close guesses get 200 / 150 / 100 / 50 by speed, the rest 0. 🤖 friends guess round numbers, so type the same number as one to see a tie.', tr: 'Bir sayı sorusunun cevap ekranında: yalnızca en yakın tahmin puan alır; eşit yakın tahminler hıza göre 200 / 150 / 100 / 50, diğerleri 0. 🤖 arkadaşlar yuvarlak sayılar tahmin eder; berabere görmek için biriyle aynı sayıyı yaz.' }, tab: 'games' as const, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, available: () => (!state || state.phase !== 'reveal' || !state.guess || state.value === undefined ? { en: 'only in the reveal of a number question', tr: 'sadece bir sayı sorusunun cevap ekranında' } : true), run: () => {
        const s = state!;
        const off = (p: QuizPlayer) => Math.round(Math.abs(p.guess! - s.value!) * 100) / 100;
        const guessed = s.players.filter((p) => p.guess !== undefined);
        const best = Math.min(...guessed.map(off));
        const closest = guessed.filter((p) => off(p) === best).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
        const line = guessed.map((p) => `${p.name} ${showNum(p.guess!)} → +${p.gained ?? 0}`).join(' · ');
        const right = closest.every((p, i) => p.rank === i + 1 && p.gained === QUIZ_GUESS_POINTS[Math.min(i, QUIZ_GUESS_POINTS.length - 1)]) && guessed.every((p) => closest.includes(p) || !p.gained);
        if (!right) throw new Error(`Closest-guess points break the rule (answer ${showNum(s.value!)}): ${line}`);
        return `Closest-guess points follow the rule (answer ${showNum(s.value!)}, ${closest.length} closest): ${line}`;
      } },
      // QZ6 (card hook): the tournament's winner rule switches (points ↔ trophies); the lobby and the podium follow it.
      { id: 'quiz.winBy', title: { en: 'Quiz: switch the tournament winner rule', tr: 'Bilgi yarışması: turnuva kazanma kuralını değiştir' }, help: { en: 'Switches between By points (default; a tie goes to round wins) and By trophies (most rounds won; a tie goes to points). The lobby row, the rules line and the final podium follow.', tr: 'Puana göre (varsayılan; eşitlikte tur sayısı) ile Kupaya göre (en çok tur kazanan; eşitlikte puan) arasında geçiş yapar. Lobideki satır, kural yazısı ve son kürsü buna uyar.' }, tab: 'games' as const, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, available: () => (!state ? { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' } : state.phase !== 'lobby' && state.phase !== 'over' ? { en: 'only between games', tr: 'sadece oyunlar arasında' } : state.host !== me ? { en: 'only the table’s host sets it', tr: 'bunu sadece masanın yöneticisi seçer' } : true), run: () => { const win = state?.win === 'trophies' ? 'points' : 'trophies'; send({ t: 'settings', mode: 'tournament', win }); return `Tournament winner: ${win}`; } },
      // QZ4 (card hook): the host's level moves on (Mixed → Easy → Medium → Hard → Mixed); the next game asks only it.
      { id: 'quiz.level', title: { en: 'Quiz: next level', tr: 'Bilgi yarışması: sonraki seviye' }, help: { en: 'Sets the table’s level to the next one (Mixed, Easy, Medium, Hard); the next game asks only that level (questions do not show it, and all are worth the same).', tr: 'Masanın seviyesini bir sonrakine geçirir (Karışık, Kolay, Orta, Zor); sonraki oyun yalnızca o seviyeden sorar (sorular seviyesini göstermez, hepsi aynı puandır).' }, tab: 'games' as const, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, available: () => (!state ? { en: 'open a Quiz table first', tr: 'önce bir Bilgi yarışması masası aç' } : state.phase !== 'lobby' && state.phase !== 'over' ? { en: 'only between games', tr: 'sadece oyunlar arasında' } : state.host !== me ? { en: 'only the table’s host sets the level', tr: 'seviyeyi sadece masanın yöneticisi seçer' } : true), run: () => { const now = QUIZ_LEVELS.indexOf(state?.level ?? 'mix'); send({ t: 'settings', level: QUIZ_LEVELS[(now + 1) % QUIZ_LEVELS.length]! }); } },
      // QZ3 (card hook): ×2 on this question now (after my answer it doubles that answer's points if it is right).
      { id: 'quiz.joker.double', title: { en: 'Quiz: press ×2 now', tr: 'Bilgi yarışması: şimdi ×2’ye bas' }, help: { en: 'Plays the ×2 Double joker on the current question, as the button does. Answer first: a right answer then scores double (the scoreboard shows it at the reveal), a wrong one 0.', tr: '×2 Çift puan jokerini şu anki soruda oynar, düğme gibi. Önce cevapla: doğruysa puan iki katına çıkar (cevap görününce tabloda), yanlışsa 0.' }, tab: 'games' as const, where: { en: 'at a Quiz table', tr: 'Bilgi yarışması masasında' }, available: () => { const b = jokerButtons.find((j) => j.kind === 'double')!.b; return !state || state.phase !== 'question' ? { en: 'only while a question is open', tr: 'sadece bir soru açıkken' } : b.disabled ? { en: '×2 is used up or not allowed on this question', tr: '×2 kullanıldı ya da bu soruda olmaz' } : true; }, run: () => jokerButtons.find((j) => j.kind === 'double')!.b.click() },
      // QZ5b (card hook): does the table fill the video's place? The card and the side column against the box (a band
      // above or below the card is the bug QZ5b fixed); a thrown error is a red line in the lab's log.
      { id: 'quiz.fill', title: { en: 'Quiz: check it fills the video’s place', tr: 'Bilgi yarışması: videonun yerini dolduruyor mu' }, help: { en: 'During a question: the question card and the players column must take the whole height of the video’s place, the column at the shared narrow width.', tr: 'Soru sırasında: soru kartı ve oyuncular sütunu videonun yerinin bütün yüksekliğini almalı, sütun ortak dar genişlikte.' }, tab: 'games' as const, where: { en: 'at a Quiz table in the video’s place', tr: 'videonun yerindeki Bilgi yarışması masasında' }, available: () => (!state || state.phase === 'lobby' || state.phase === 'over' ? { en: 'only while a game is going: start one first', tr: 'sadece oyun sürerken: önce bir oyun başlat' } : !app.closest('#game-stage.fill') ? { en: 'only in the video’s place on a computer or tablet', tr: 'sadece bilgisayar ya da tablette videonun yerinde' } : true), run: () => {
        const box = app.closest<HTMLElement>('.game-fit')!.getBoundingClientRect();
        const card = $('.quiz-main').getBoundingClientRect();
        const side = $('.draw-side').getBoundingClientRect();
        const fit = Number(app.closest<HTMLElement>('#game-stage')!.style.getPropertyValue('--fit')) || 1;
        const band = Math.round((box.height - card.height) / fit);
        const line = `card ${Math.round(card.width / fit)} × ${Math.round(card.height / fit)} · column ${Math.round(side.width / fit)} · box ${Math.round(box.width / fit)} × ${Math.round(box.height / fit)} · spare height ${band}px`;
        if (band > 40 || Math.abs(card.height - side.height) > 2) throw new Error(`Quiz does not fill the video’s place: ${line}`);
        return `Quiz fills the video’s place: ${line}`;
      } },
      // LAB2: straight to the result card (the same skip as above, once a phase, until the game is over).
      { id: 'quiz.toEnd', title: { en: 'Quiz: jump to the result card', tr: 'Bilgi yarışması: sonuç kartına atla' }, help: { en: 'Local lab server only: every phase is skipped until the game is over and the result card shows (a few seconds).', tr: 'Sadece yerel test sunucusunda: oyun bitene kadar her aşama atlanır ve sonuç kartı görünür (birkaç saniye).' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : (!!state && state.phase !== 'lobby' && state.phase !== 'over') || { en: 'only while a game is going: start one first', tr: 'sadece oyun sürerken: önce bir oyun başlat' }, run: () => { let n = 0; const game = endings; const step = () => { if (!state || state.phase === 'over' || state.phase === 'lobby' || endings !== game || ++n > 80) return; send({ t: 'lab', op: 'skip' }); setTimeout(step, 350); }; step(); } },
    ],
  }));
  // GP2: the same "How to play" cards as every game (first time, and the "?" in the head).
  const how = tableHowTo(app, 'quiz:howSeen', () => [
    { art: quiz1Art, title: tx('how1'), line: tx('how1Line') },
    { art: quiz2Art, title: tx('how2'), line: tx('how2Line') },
    { art: quiz3Art, title: tx('how3'), line: tx('how3Line') },
    // GL7: never over a running round (a category being picked, a question, its reveal).
  ], () => !!state && state.phase !== 'lobby' && state.phase !== 'over');
  return () => {
    fitWatch.disconnect();
    offLab();
    ref.destroy();
    how.destroy();
    setGameLive(false);
    close();
    clearInterval(ticker);
    clearInterval(ping);
    link.stop();
    hint.hide();
    removeEventListener('pagehide', close);
    removeEventListener('langchange', onLang);
  };
}
