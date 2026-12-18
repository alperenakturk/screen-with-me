// 🎟️ Five Frames (TR "Beş Kare"), the daily word game played on the side (docs/internal/archive/cards-done.md "Daily word game"; look: the
// owner's board A "ticket row", `docs/internal/design/side-games/README.md`; research `research/word-game.md`). The
// rules are `@swm/shared/games/five-frames`; the word lists are their own chunks per language (`@swm/shared/games/words/en`,
// `…/tr`, credits in /third-party-notices.txt). One guess = one ticket: a numbered stub, a tear line, five
// cells (IP audit, owner's "make it ours": a solid gold frame ✓ = right place, a dashed one • = in the word, a faded × = not in it, with a legend
// until the first guess; a scored row turns over cell by cell). The letter tray is alphabetical, never
// a keyboard strip under the board. The room's keys stay the room's: the physical keyboard types here only while the
// board itself has the focus (click it), and its buttons never take the focus.

import './five-frames.css';
import {
  ALPHABET, CATEGORY_IDS, DEFAULT_LEVEL, FRAMES_KEY, LEVELS, MAX_TRIES, WORD_LENGTH, categoryAnswer, levelAnswer, levelWords, playableWords, dayNumber, decodeCategories, decodeWords, finished,
  isCategory, liveStreak, guess, letters, loadFrames, normalize, record, saveFrames, score, shareLine, solved, today, todayIn, trayMarks, upper,
  type Category, type FramesSave, type Lang, type Level, type Mark,
} from '@swm/shared/games/five-frames';
import { el } from '../dom.ts';
import { lang as pageLang } from '../i18n.ts';
import { hasMouse, isPhoneLayout, isTouch } from '../device.ts';
import { grabKeys, keepKeys, routeKeys } from './word-keys.ts';
import { playSound } from '../sound.ts';
import { load, save } from '../storage.ts';
import { RESTORE_EVENT, registerSideLab } from './lab-tools.ts';
import how1 from './art/tutorial/word-1-guess.svg?raw';
import how2 from './art/tutorial/word-2-colours.svg?raw';
import how3 from './art/tutorial/word-3-daily.svg?raw';
import { howToPlay } from './how-to-play.ts';

const TEXT = {
  en: {
    how1Title: 'Guess the five-letter word',
    how1: 'Type a word and press Enter.',
    how2Title: 'Ticket marks help',
    how2: 'A solid frame ✓ means the right place, a dashed frame • means in the word, a faded × means not in it.',
    how3Title: 'Seven tries, one word a day',
    how3: 'Everyone gets the same word; a new one every day.',
    how4Title: 'Which words count',
    how4: 'Real, everyday words only: no names of people or places (like Paris), abbreviations, slang or rude words. An answer is a base form, never a plural or another ending. Easy, Medium or Hard sets how rare the words get.',
    title: 'Five Frames',
    day: '#{n}',
    streak: '🔥 {n}',
    streakTitle: 'Days in a row',
    board: 'Your guesses. Click here to type with your keyboard.',
    enter: 'Enter',
    back: '⌫',
    backTitle: 'Delete a letter',
    sysKeys: 'Type with your keyboard',
    short: 'Five letters, please',
    letters: 'Only letters of this alphabet',
    unknown: 'Not in the word list',
    repeat: 'You tried that one already',
    won: 'Solved in {n}/7! 🎉',
    lost: 'The word was {word}',
    next: 'A new word in {time}',
    share: '📋 Copy',
    shareTitle: 'Copy the result (the day and the tries, no letters)',
    copied: 'Copied ✓',
    langTitle: 'Word language',
    loading: 'Loading the words…',
    legendHit: 'Right place',
    legendNear: 'In the word',
    legendMiss: 'Not in the word',
    played: '{won}/{played} won · best streak {best}',
    catTitle: 'Which word: the daily word, or a word from a category (the category is your hint)',
    catDaily: '🎟️ Daily word',
    levelTitle: 'How hard the words are. Easy: everyday words. Medium: everyday and known words, no odd ones. Hard: known and rare words. Mixed: all of them. Each level has its own word of the day.',
    level_easy: 'Easy',
    level_medium: 'Medium',
    level_hard: 'Hard',
    level_mixed: 'Mixed',
    countries: '🌍 Countries',
    cities: '🏙️ Cities',
    animals: '🐾 Animals',
    food: '🍲 Food & drink',
    jobs: '🧰 Jobs',
    nature: '🌿 Nature',
    home: '🏠 At home',
    body: '🫀 Body',
    clothes: '👕 Clothes',
    plants: '🌱 Plants',
    hint: 'Hint: {cat}',
  },
  tr: {
    how1Title: 'Beş harfli kelimeyi bul',
    how1: "Bir kelime yaz ve Tamam'a bas.",
    how2Title: 'Bilet işaretleri yol gösterir',
    how2: 'Düz çerçeve ✓ doğru yerde, kesik çerçeve • kelimede var, soluk × kelimede yok.',
    how3Title: 'Yedi hak, günde bir kelime',
    how3: 'Herkese aynı kelime; her gün yenisi.',
    how4Title: 'Hangi kelimeler geçerli',
    how4: 'Sadece gerçek, günlük kelimeler: kişi ya da yer adları (Fırat gibi), kısaltmalar, argo ve kaba sözler yok. Cevap her zaman kelimenin yalın hâlidir, çoğul ya da ekli hâli değil. Kolay, Orta ya da Zor, kelimelerin ne kadar nadir olacağını seçer.',
    title: 'Beş Kare',
    day: '#{n}',
    streak: '🔥 {n}',
    streakTitle: 'Art arda gün',
    board: 'Tahminlerin. Klavyeyle yazmak için buraya tıkla.',
    enter: 'Tamam',
    back: '⌫',
    backTitle: 'Bir harf sil',
    sysKeys: 'Klavyenle yaz',
    short: 'Beş harf olmalı',
    letters: 'Sadece bu alfabenin harfleri',
    unknown: 'Kelime listesinde yok',
    repeat: 'Bunu zaten denedin',
    won: '{n}/7 denemede buldun! 🎉',
    lost: 'Kelime {word} idi',
    next: 'Yeni kelime: {time}\u00a0sonra',
    share: '📋 Kopyala',
    shareTitle: 'Sonucu kopyala (gün ve deneme sayısı, harfler yok)',
    copied: 'Kopyalandı ✓',
    langTitle: 'Kelime dili',
    loading: 'Kelimeler yükleniyor…',
    legendHit: 'Doğru yerde',
    legendNear: 'Kelimede var',
    legendMiss: 'Kelimede yok',
    played: '{won}/{played} kazandın · en uzun seri {best}',
    catTitle: 'Hangi kelime: günün kelimesi ya da bir kategoriden kelime (kategori senin ipucun)',
    catDaily: '🎟️ Günün kelimesi',
    levelTitle: 'Kelimeler ne kadar zor. Kolay: günlük kelimeler. Orta: günlük ve bilinen kelimeler, tuhafları yok. Zor: bilinen ve nadir kelimeler. Karışık: hepsi. Her seviyenin kendi günlük kelimesi var.',
    level_easy: 'Kolay',
    level_medium: 'Orta',
    level_hard: 'Zor',
    level_mixed: 'Karışık',
    countries: '🌍 Ülkeler',
    cities: '🏙️ Şehirler',
    animals: '🐾 Hayvanlar',
    food: '🍲 Yiyecek ve içecek',
    jobs: '🧰 Meslekler',
    nature: '🌿 Doğa',
    home: '🏠 Evde',
    body: '🫀 Vücut',
    clothes: '👕 Giysiler',
    plants: '🌱 Bitkiler',
    hint: 'İpucu: {cat}',
  },
} as const;
type TextKey = keyof (typeof TEXT)['en'];
function t(key: TextKey, values: Record<string, string | number> = {}): string {
  const table: Record<string, string> = pageLang() === 'tr' ? TEXT.tr : TEXT.en;
  return (table[key] ?? TEXT.en[key]).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
}

/** The word language: the page's, until I pick the other one here (`fiveFrames:lang`). */
const LANG_KEY = 'fiveFrames:lang';
/** FW1: the daily word or a category (`fiveFrames:cat`). */
const CAT_KEY = 'fiveFrames:cat';
type Mode = 'daily' | Category;

interface List {
  allowed: Set<string>;
  answers: string[];
  cats: Record<Category, string[]>;
  /** FW2: the level band of each answer and each category word. */
  bands: string;
  catBands: Record<string, string>;
}
const lists = new Map<Lang, Promise<List>>();
function wordList(lang: Lang): Promise<List> {
  let list = lists.get(lang);
  if (!list) {
    list = (lang === 'tr' ? import('@swm/shared/games/words/tr') : import('@swm/shared/games/words/en')).then(({ WORDS, ANSWERS, CATEGORIES, BANDS, CATEGORY_BANDS }) => ({ ...decodeWords(WORDS, ANSWERS), cats: decodeCategories(CATEGORIES), bands: BANDS, catBands: CATEGORY_BANDS }));
    lists.set(lang, list);
  }
  return list;
}

/** "3 h 12 min" (Turkish "3 sa 12 dk") until the player's next midnight, joined by no-break spaces so it never wraps. */
function untilMidnight(now = new Date(), lang: Lang = pageLang() === 'tr' ? 'tr' : 'en'): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const min = Math.max(1, Math.ceil((next.getTime() - now.getTime()) / 60_000));
  const h = Math.floor(min / 60);
  const [hours, mins] = lang === 'tr' ? ['sa', 'dk'] : ['h', 'min'];
  return (h > 0 ? `${h} ${hours} ${min % 60} ${mins}` : `${min} ${mins}`).replace(/ /g, '\u00a0');
}

export function mountFiveFrames(root: HTMLElement): () => void {
  let stopped = false;
  let state: FramesSave = loadFrames(load(FRAMES_KEY));
  let wordLang: Lang = load(LANG_KEY) === 'tr' ? 'tr' : load(LANG_KEY) === 'en' ? 'en' : pageLang() === 'tr' ? 'tr' : 'en';
  let list: List | null = null;
  const savedCat = load(CAT_KEY);
  let mode: Mode = isCategory(savedCat) ? savedCat : 'daily';
  let answer = '';
  let typed = '';
  /** The Test Lab can play another day's word (days from today). */
  let dayShift = 0;
  const nowDay = () => dayNumber() + dayShift;
  let day = nowDay();

  const title = el('b', { class: 'ff-title' });
  const dayLabel = el('span', { class: 'ff-day' });
  const streak = el('span', { class: 'ff-streak' });
  const langButtons = (['en', 'tr'] as const).map((l) => {
    const b = el('button', { type: 'button', class: 'ff-lang', 'data-lang': l }, l.toUpperCase());
    b.addEventListener('click', () => {
      if (wordLang === l) return;
      wordLang = l;
      save(LANG_KEY, l);
      typed = '';
      void start();
    });
    return b;
  });
  // FW1: the daily word or a category; the picked category stays in view as the hint.
  const catPick = el('select', { class: 'ff-cat', 'data-cat': '' }) as HTMLSelectElement;
  const catOptions = (['daily', ...CATEGORY_IDS] as Mode[]).map((m) => {
    const o = el('option', { value: m }) as HTMLOptionElement;
    catPick.append(o);
    return o;
  });
  catPick.addEventListener('change', () => setMode(isCategory(catPick.value) ? catPick.value : 'daily'));
  // FW2: the words' level (Medium by default), kept in the save; each level has its own word of the day.
  let level: Level = state.level ?? DEFAULT_LEVEL;
  const levelPick = el('select', { class: 'ff-cat ff-level', 'data-level': '' }) as HTMLSelectElement;
  const levelOptions = LEVELS.map((l) => {
    const o = el('option', { value: l }) as HTMLOptionElement;
    levelPick.append(o);
    return o;
  });
  levelPick.addEventListener('change', () => setLevel(LEVELS.find((l) => l === levelPick.value) ?? DEFAULT_LEVEL));
  function setLevel(next: Level): void {
    if (next === level) return;
    level = next;
    state.level = level;
    save(FRAMES_KEY, saveFrames(state));
    typed = '';
    clearFlip();
    pickAnswer();
    draw();
  }
  function setMode(next: Mode): void {
    if (next === mode) return;
    mode = next;
    save(CAT_KEY, mode);
    typed = '';
    clearFlip();
    pickAnswer();
    draw();
  }
  const head = el('div', { class: 'ff-head' }, title, dayLabel, streak, el('span', { class: 'ff-gap' }), el('span', { class: 'ff-langs', role: 'group' }, ...langButtons));
  const catRow = el('div', { class: 'ff-cat-row' }, catPick, levelPick);

  const board = el('div', { class: 'ff-board', tabindex: '0', role: 'group', 'data-takes-keys': '' });
  const rows = Array.from({ length: MAX_TRIES }, (_, i) => {
    const cells = Array.from({ length: WORD_LENGTH }, () => el('span', { class: 'ff-cell' }));
    const row = el('div', { class: 'ff-row' }, el('span', { class: 'ff-stub' }, String(i + 1)), el('span', { class: 'ff-cells' }, ...cells));
    board.append(row);
    return { row, cells };
  });

  const message = el('p', { class: 'ff-message', role: 'status' });
  // FF2: both labels sit in one grid cell, so "Copy result" and "Copied ✓" give the button the same width.
  const shareLabel = el('span', { class: 'ff-share-label' });
  const copiedLabel = el('span', { class: 'ff-share-done' });
  const share = el('button', { type: 'button', class: 'ff-share' }, shareLabel, copiedLabel);
  function setShare(copied: boolean): void {
    shareLabel.textContent = t('share');
    copiedLabel.textContent = t('copied');
    share.title = t('shareTitle');
    share.setAttribute('aria-label', copied ? t('copied') : t('shareTitle'));
    share.classList.toggle('copied', copied);
  }
  // The three colours with their marks, until the first guess is scored (then the game's "?" explains them).
  const swatch = (mark: Mark, letter: string) => el('span', { class: `ff-cell ff-swatch ${mark}`, 'aria-hidden': 'true' }, letter);
  const legendLabels = [el('span'), el('span'), el('span')];
  const legend = el(
    'div',
    { class: 'ff-legend' },
    el('span', { class: 'ff-legend-item' }, swatch('hit', 'A'), legendLabels[0]!),
    el('span', { class: 'ff-legend-item' }, swatch('near', 'L'), legendLabels[1]!),
    el('span', { class: 'ff-legend-item' }, swatch('miss', 'P'), legendLabels[2]!),
  );
  // The legend and the result line share one slot: the legend before the first guess, the result after.
  const result = el('div', { class: 'ff-result' }, legend, message, share);
  const tray = el('div', { class: 'ff-tray' });
  const box = el('div', { class: 'ff' }, head, catRow, board, result, tray);
  root.replaceChildren(box);
  const how = howToPlay(box, 'fiveFrames:howSeen', () => [
    { art: how1, title: t('how1Title'), line: t('how1') },
    { art: how2, title: t('how2Title'), line: t('how2') },
    { art: how3, title: t('how3Title'), line: t('how3') },
    // FW2: what kinds of words are not used (a name such as Fırat is refused).
    { art: how1, title: t('how4Title'), line: t('how4') },
  ]);
  head.append(how.button);
  box.addEventListener('mousedown', (event) => {
    if ((event.target as Element).closest('button')) event.preventDefault();
  });

  let messageTimer: ReturnType<typeof setTimeout> | undefined;
  function say(text: string, ms = 2200): void {
    message.textContent = text;
    message.classList.add('flash');
    // GL4 (owner's hand test, 30 Nov: the keys jumped ≈ 37 px when "Five letters, please" came and went, and taps hit
    // the wrong key): a flash is laid over the result row (five-frames.css `.flashing`), which keeps its height.
    result.classList.add('flashing');
    clearTimeout(messageTimer);
    if (ms) messageTimer = setTimeout(() => draw(), ms);
  }

  const game = () => (mode === 'daily' ? today(state, wordLang, day, level) : todayIn(state, wordLang, mode, day, level));
  /** Today's answer for the language and mode (a category with no words falls back to the daily word). */
  function pickAnswer(): void {
    if (!list) return;
    const words = mode === 'daily' ? [] : list.cats[mode];
    answer = mode !== 'daily' && words.length ? categoryAnswer(day, words, wordLang, mode, level, list.catBands[mode]) : levelAnswer(day, list.answers, list.bands, wordLang, level);
  }
  const catLabel = (): string => (mode === 'daily' ? '' : t(mode));
  /** FW2: the share line names the level (and the category) unless it is Medium's daily word. */
  const shareLabel2 = (): string => [catLabel(), level === DEFAULT_LEVEL ? '' : t(`level_${level}`)].filter(Boolean).join(' · ');

  // ---- The turn of a scored row (Design's `side-games-polish.md` §4) ----
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  /** Each cell turns 110 ms + 110 ms, starting 80 ms after the one before; the tray changes after the last. */
  const TURN_HALF = 110;
  const TURN_STEP = 80;
  let revealing: number | null = null;
  let turned = 0;
  let marked = 0;
  let hopRow: number | null = null;
  let flipTimers: ReturnType<typeof setTimeout>[] = [];
  let popAt = -1;
  function clearFlip(): void {
    for (const id of flipTimers) clearTimeout(id);
    flipTimers = [];
    revealing = null;
    hopRow = null;
  }
  /** Turns row `index` over cell by cell, then runs `after` (the result's sound) and a hop when it was the answer. */
  function reveal(index: number, after: () => void): void {
    clearFlip();
    if (reduced.matches) {
      // Colours cross-fade (CSS), nothing moves.
      after();
      return draw();
    }
    revealing = index;
    turned = 0;
    marked = 0;
    const at = (ms: number, fn: () => void) => flipTimers.push(setTimeout(fn, ms));
    for (let j = 0; j < WORD_LENGTH; j++) {
      at(j * TURN_STEP, () => ((turned = j + 1), draw()));
      at(j * TURN_STEP + TURN_HALF, () => ((marked = j + 1), draw()));
    }
    at((WORD_LENGTH - 1) * TURN_STEP + 2 * TURN_HALF, () => {
      revealing = null;
      const word = game().guesses[index];
      if (word && word === answer) {
        hopRow = index;
        at(4 * 60 + 240, () => ((hopRow = null), draw()));
      }
      after();
      draw();
    });
  }

  function press(key: string): void {
    if (!list || stopped) return;
    // Typing waits while a row turns over.
    if (revealing !== null) return;
    if (finished(game(), answer)) return;
    if (key === 'Enter') return submit();
    if (key === 'Backspace') {
      typed = letters(typed).slice(0, -1).join('');
      return draw();
    }
    const letter = normalize(key, wordLang);
    if (letters(letter).length !== 1 || !ALPHABET[wordLang].includes(letter)) return;
    if (letters(typed).length >= WORD_LENGTH) return;
    typed += letter;
    playSound('place');
    popAt = letters(typed).length - 1;
    draw();
    popAt = -1;
  }

  function submit(): void {
    if (!list) return;
    const g = game();
    const extra = mode === 'daily' ? [] : list.cats[mode];
    const error = guess(g, typed, answer, wordLang, { allowed: (w) => list!.allowed.has(w) || extra.includes(w) });
    if (error) {
      if (error !== 'done') {
        playSound('guessWrong');
        const row = rows[g.guesses.length]?.row;
        const cls = reduced.matches ? 'bad' : 'shake';
        row?.classList.remove(cls);
        void row?.offsetWidth;
        row?.classList.add(cls);
        setTimeout(() => row?.classList.remove(cls), 600);
        say(t(error === 'short' ? 'short' : error === 'letters' ? 'letters' : error === 'repeat' ? 'repeat' : 'unknown'));
      }
      return;
    }
    typed = '';
    const done = finished(g, answer);
    // The stats and the streak count the daily word only; a category game just ends.
    const recorded = done && (mode === 'daily' ? record(state, wordLang, g, answer) : true);
    save(FRAMES_KEY, saveFrames(state));
    // The sound comes with the last cell's colour.
    reveal(g.guesses.length - 1, () => {
      if (recorded) playSound(solved(g, answer) ? 'guessRight' : 'lose');
      else if (!done) playSound('locked');
    });
  }

  // Card PH5d (owner, 24 Nov 2026): on a touch screen the phone's own keyboard types too. A see-through text box lies
  // over the board: a tap on the board focuses it and the system keyboard opens (the letter tray stays). Its keys reach
  // the board's keydown below (iOS sends real keys); keyboards that send only text (Android: "Unidentified" keys) are
  // read from the box, which always holds two marks: shorter = Backspace, anything new = letters (ç ğ ı i ö ş ü too,
  // `normalize` handles İ / I). 16 px text: no page zoom on focus. Computers (a mouse) never get it.
  const SYS_MARK = '··';
  const sysInput = isTouch() && !hasMouse()
    ? (el('input', { type: 'text', class: 'ff-sys-input', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': t('sysKeys') }) as HTMLInputElement)
    : null;
  function readSys(): void {
    if (!sysInput) return;
    const value = sysInput.value;
    if (value.length < SYS_MARK.length) press('Backspace');
    else for (const ch of letters(value.split(SYS_MARK).join(''))) if (ch.trim()) press(ch);
    sysInput.value = SYS_MARK;
    sysInput.setSelectionRange(SYS_MARK.length, SYS_MARK.length);
  }
  if (sysInput) {
    sysInput.value = SYS_MARK;
    sysInput.addEventListener('input', (event) => {
      // A keyboard still composing a word (Android) is read when it ends.
      if (!(event as InputEvent).isComposing) readSys();
    });
    sysInput.addEventListener('compositionend', () => readSys());
    sysInput.addEventListener('focus', () => sysInput.setSelectionRange(SYS_MARK.length, SYS_MARK.length));
    board.append(sysInput);
  }

  board.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    // Only while the board has the focus: these keys are the game's, the room never sees them.
    if (key === 'Enter' || key === 'Backspace' || letters(key).length === 1) {
      event.preventDefault();
      event.stopPropagation();
      if (key === ' ') return;
      press(key);
    } else if (key === 'Escape') {
      board.blur();
    }
  });

  function drawTray(): void {
    // A row still turning over doesn't tell the tray anything yet.
    const seen = revealing === null ? game().guesses : game().guesses.slice(0, revealing);
    const marks = list ? trayMarks(seen, answer) : new Map<string, Mark>();
    // Turkish has 29 letters: eleven a row keeps the tray at three rows.
    tray.style.setProperty('--ff-cols', wordLang === 'tr' ? '11' : '10');
    const keys = [...ALPHABET[wordLang].map((c) => ({ key: c, label: upper(c, wordLang) })), { key: 'Backspace', label: t('back') }, { key: 'Enter', label: t('enter') }];
    tray.replaceChildren(
      ...keys.map(({ key, label }) => {
        const b = el('button', { type: 'button', class: `ff-key${key === 'Enter' ? ' enter' : key === 'Backspace' ? ' back' : ''}`, 'data-key': key }, label);
        const mark = marks.get(key);
        if (mark) b.classList.add(mark);
        if (key === 'Backspace') b.title = t('backTitle');
        b.addEventListener('click', () => press(key));
        return b;
      }),
    );
  }

  /**
   * FF5 (QA4 sweep; GL5: one Turkish name, "Günün kelimesi", never "Günlük" beside it): the daily word's name in full,
   * except on a small phone (a game box ≤ 480 px tall, five-frames.css puts the picker in the head's row with ≈ 90 px):
   * there "🎟️ #30", the ticket and its day, the same in both languages (the open list and the label say the full name).
   */
  function dailyLabel(): void {
    const fit = box.closest<HTMLElement>('.game-fit');
    const cramped = isPhoneLayout() && !!fit && fit.clientHeight > 0 && fit.clientHeight <= 480;
    const text = cramped ? `🎟️ #${day}` : t('catDaily');
    const option = catOptions[0]!;
    if (option.textContent !== text) option.textContent = text;
  }
  const dailyWatch = new ResizeObserver(() => dailyLabel());
  dailyWatch.observe(box);

  function draw(): void {
    title.textContent = t('title');
    dayLabel.textContent = t('day', { n: day });
    const stats = state.stats[wordLang];
    streak.hidden = mode !== 'daily';
    const run = liveStreak(stats, day);
    streak.textContent = t('streak', { n: run });
    streak.dataset.n = String(run);
    catPick.title = t('catTitle');
    catPick.setAttribute('aria-label', mode === 'daily' ? t('catTitle') : t('hint', { cat: catLabel() }));
    dailyLabel();
    catOptions.forEach((o) => o.value !== 'daily' && (o.textContent = t(o.value as Category)));
    catPick.value = mode;
    levelPick.title = t('levelTitle');
    levelPick.setAttribute('aria-label', t('levelTitle'));
    levelOptions.forEach((o) => (o.textContent = t(`level_${o.value as Level}`)));
    levelPick.value = level;
    catPick.classList.toggle('hinted', mode !== 'daily');
    streak.title = `${t('streakTitle')} · ${t('played', { won: stats.won, played: stats.played, best: stats.best })}`;
    langButtons.forEach((b) => {
      b.classList.toggle('on', b.dataset.lang === wordLang);
      b.setAttribute('aria-pressed', String(b.dataset.lang === wordLang));
      b.title = t('langTitle');
    });
    board.setAttribute('aria-label', mode === 'daily' ? t('board') : `${t('hint', { cat: catLabel() })}. ${t('board')}`);
    legendLabels[0]!.textContent = t('legendHit');
    legendLabels[1]!.textContent = t('legendNear');
    legendLabels[2]!.textContent = t('legendMiss');
    if (!list) {
      // GL2 (owner, 28 Nov 2026: the game "shrinks, jumps around, then returns to normal once I start typing"): while
      // the word list loads, the layout is already the final one (the tickets, the legend, the keys); only the letters
      // wait. A "Loading the words…" line and no keys made everything move a moment later. Screen readers still hear it.
      const tries = game().guesses.length;
      rows.forEach(({ row, cells }, i) => {
        row.className = `ff-row${i < tries ? ' done' : i === tries ? ' current' : ' future'}`;
        cells.forEach((cell) => {
          cell.className = 'ff-cell';
          cell.textContent = '';
        });
      });
      board.setAttribute('aria-busy', 'true');
      board.setAttribute('aria-label', `${t('loading')} ${board.getAttribute('aria-label') ?? ''}`);
      message.textContent = '';
      share.hidden = true;
      legend.hidden = tries > 0;
      drawTray();
      return;
    }
    board.removeAttribute('aria-busy');
    const g = game();
    const done = finished(g, answer);
    rows.forEach(({ row, cells }, i) => {
      const word = g.guesses[i];
      const current = !done && i === g.guesses.length;
      const turning = i === revealing;
      row.className = `ff-row${word ? ' done' : current ? ' current' : ' future'}${turning ? ' turning' : ''}${i === hopRow ? ' hop' : ''}`;
      const chars = word ? letters(word) : current ? letters(typed) : [];
      const marks = word ? score(word, answer) : [];
      cells.forEach((cell, j) => {
        const mark = turning && j >= marked ? '' : marks[j] ?? '';
        const typedCell = chars[j] && !mark;
        cell.className = `ff-cell${mark ? ` ${mark}` : typedCell ? ' typed' : ''}${turning && j < turned ? ' turn' : ''}${current && j === popAt ? ' pop' : ''}`;
        cell.style.setProperty('--i', String(j));
        cell.textContent = chars[j] ? upper(chars[j]!, wordLang) : '';
      });
    });
    // The legend shows until the first guess has its colours.
    const scored = g.guesses.length - (revealing === null ? 0 : 1);
    legend.hidden = scored > 0;
    if (done) {
      const n = g.guesses.indexOf(answer);
      // FF2: two lines, the result and when the next word comes.
      message.replaceChildren(
        el('span', { class: 'ff-msg-line' }, n >= 0 ? t('won', { n: n + 1 }) : t('lost', { word: upper(answer, wordLang) })),
        el('span', { class: 'ff-msg-line ff-msg-next' }, t('next', { time: untilMidnight() })),
      );
      message.classList.remove('flash');
      share.hidden = false;
      setShare(false);
    } else {
      message.textContent = '';
      message.classList.remove('flash');
      share.hidden = true;
    }
    if (revealing !== null && done) {
      // The result waits for the last cell.
      message.textContent = '';
      share.hidden = true;
    }
    result.classList.toggle('flashing', message.classList.contains('flash') && !!message.textContent);
    legend.hidden = legend.hidden || (!!message.textContent && !result.classList.contains('flashing'));
    drawTray();
  }

  share.addEventListener('click', () => {
    const text = shareLine(t('title'), game(), answer, shareLabel2() || undefined);
    void navigator.clipboard?.writeText(text).then(
      () => setShare(true),
      // No clipboard: show the line itself, to copy by hand.
      () => say(text, 8000),
    );
  });

  async function start(): Promise<void> {
    list = null;
    draw();
    // GL2 (QA1 first look): the board takes the keys (and shows its gold focus frame) at once, not when the word list
    // has come; letters typed before it are dropped (`press` waits for the list).
    grabKeys(board);
    const want = wordLang;
    const loaded = await wordList(want);
    if (stopped || want !== wordLang) return;
    list = loaded;
    day = nowDay();
    pickAnswer();
    draw();
    // BUG6: the keyboard goes straight to the word.
    grabKeys(board);
  }

  // A new day while the game is open (midnight), and a save from another tab.
  const timer = setInterval(() => {
    if (nowDay() !== day && list) {
      day = nowDay();
      pickAnswer();
      typed = '';
      draw();
    } else if (finished(game(), answer) && !message.classList.contains('flash')) draw();
  }, 30_000);
  const onStorage = (event: StorageEvent) => {
    if (event.key === FRAMES_KEY) {
      state = loadFrames(load(FRAMES_KEY));
      draw();
    }
  };
  addEventListener('storage', onStorage);
  const onLang = () => draw();
  addEventListener('langchange', onLang);
  void start();

  // ---- 🐞 Test Lab (card DL3): today's answer, another day; a played day lands in the sandbox copy ----
  const offLab = registerSideLab(
    'fiveFrames',
    'fiveFrames',
    () => [
      {
        id: 'fiveFrames.answer',
        title: { en: "Five Frames: show today's answer", tr: 'Beş Kare: bugünün cevabını göster' },
        help: { en: "Writes the answer of the shown day and language in the lab's log (nothing in the game changes).", tr: 'Görünen günün ve dilin cevabını Test Panosu kaydına yazar (oyunda hiçbir şey değişmez).' },
        tab: 'games',
        where: { en: 'Five Frames open', tr: 'Beş Kare açıkken' },
        available: () => !!answer || { en: 'the word list is still loading', tr: 'kelime listesi hâlâ yükleniyor' },
        run: () => `${wordLang}${mode === 'daily' ? '' : ` ${mode}`}: ${answer}`,
      },
      {
        // FW1: play a category (its word list, the category shown as the hint) or go back to the daily word.
        id: 'fiveFrames.category',
        title: { en: 'Five Frames: play a category', tr: 'Beş Kare: bir kategori oyna' },
        help: {
          en: `Switches to a category (arg: ${CATEGORY_IDS.join(', ')} or daily; empty = the next one) and writes how many words it has and today's answer.`,
          tr: `Bir kategoriye geçer (${CATEGORY_IDS.join(', ')} ya da daily yaz; boş = sıradaki) ve kaç kelimesi olduğunu ve bugünün cevabını yazar.`,
        },
        tab: 'games',
        where: { en: 'Five Frames open', tr: 'Beş Kare açıkken' },
        available: () => !!list || { en: 'the word list is still loading', tr: 'kelime listesi hâlâ yükleniyor' },
        run: (arg) => {
          const all = ['daily', ...CATEGORY_IDS] as Mode[];
          const asked = String(arg ?? '').trim();
          setMode(asked === 'daily' || isCategory(asked) ? (asked as Mode) : all[(all.indexOf(mode) + 1) % all.length]!);
          const words = mode === 'daily' ? list!.answers : list!.cats[mode];
          return `${wordLang} ${mode}: ${words.length} words, hint "${catLabel() || '-'}", today ${answer}`;
        },
        undo: () => setMode('daily'),
      },
      {
        // FW2: the words' level; reports how many words the level plays in the shown mode and today's answer.
        id: 'fiveFrames.level',
        title: { en: 'Five Frames: change the level', tr: 'Beş Kare: seviyeyi değiştir' },
        help: {
          en: `Switches the level (arg: ${LEVELS.join(', ')}; empty = the next one) and writes how many words it plays and today's answer.`,
          tr: `Seviyeyi değiştirir (${LEVELS.join(', ')} yaz; boş = sıradaki) ve kaç kelimeyle oynandığını ve bugünün cevabını yazar.`,
        },
        tab: 'games',
        where: { en: 'Five Frames open', tr: 'Beş Kare açıkken' },
        available: () => !!list || { en: 'the word list is still loading', tr: 'kelime listesi hâlâ yükleniyor' },
        run: (arg) => {
          const asked = String(arg ?? '').trim();
          setLevel(LEVELS.find((l) => l === asked) ?? LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]!);
          const words = mode === 'daily' ? playableWords(list!.answers, list!.bands, wordLang, level) : levelWords(list!.cats[mode], list!.catBands[mode], level);
          return `${wordLang} ${mode} ${level}: ${words.length} words, today ${answer}`;
        },
        undo: () => setLevel(DEFAULT_LEVEL),
      },
      {
        // Owner bug (0.9.97.126): T on the board switched on cinema mode. The board is `[data-takes-keys]`, so the room's
        // shortcuts treat it as typing; this presses T, M, F and Space on it and reports what the room did.
        id: 'fiveFrames.keys',
        title: { en: 'Five Frames: room shortcuts stay quiet on the board', tr: 'Beş Kare: tahtada oda kısayolları çalışmasın' },
        help: { en: 'Presses T, M and F on the word board: no cinema mode, no fullscreen, and T M F land in the word (then they are cleared). Space is the room\'s play / pause (card KB1).', tr: 'Kelime tahtasında T, M ve F tuşlarına basar: sinema modu ya da tam ekran açılmaz, T M F kelimeye yazılır (sonra silinir). Boşluk odanın oynat / durdur tuşudur (KB1).' },
        tab: 'games',
        where: { en: 'Five Frames open', tr: 'Beş Kare açıkken' },
        available: () => (!!list && !finished(game(), answer)) || { en: 'needs an unfinished word', tr: 'bitmemiş bir kelime gerekir' },
        run: () => {
          const before = typed;
          const room = () => [document.documentElement.classList.contains('cinema-on'), !!document.fullscreenElement || !!document.querySelector('.fake-fs')];
          const [cinema0, full0] = room();
          board.focus({ preventScroll: true });
          for (const key of ['t', 'm', 'f']) board.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
          const [cinema, full] = room();
          const landed = typed.slice(before.length).toUpperCase();
          typed = before;
          draw();
          const leak = cinema !== cinema0 || full !== full0;
          return `${leak ? 'LEAK' : 'ok'}: cinema ${cinema ? 'on' : 'off'}, fullscreen ${full ? 'on' : 'off'}${leak ? ' (changed)' : ''}, letters "${landed}"`;
        },
      },
      {
        // PH5d: the phone's own keyboard (the see-through box over the board) as a keyboard that sends only text would.
        id: 'ff.keyboard',
        title: { en: 'Five Frames: the phone\'s own keyboard', tr: 'Beş Kare: telefonun kendi klavyesi' },
        help: { en: 'Writes whether the board has the see-through text box for the phone\'s keyboard (touch screens only) and its text size (16 px or more: no zoom). With letters (e.g. "çay"), types them through the box the way an Android keyboard does, then a Backspace, and writes what reached the word (then clears it).', tr: 'Tahtada telefon klavyesi için görünmez metin kutusu olup olmadığını (yalnızca dokunmatik ekranlarda) ve yazı boyunu (16 px ya da üstü: yakınlaştırma yok) yazar. Harflerle (ör. "çay") onları bir Android klavyesi gibi kutudan yazar, sonra bir silme basar ve kelimeye ne ulaştığını yazar (sonra temizler).' },
        tab: 'games',
        where: { en: 'Five Frames open', tr: 'Beş Kare açıkken' },
        available: () => (!!list && !finished(game(), answer)) || { en: 'needs an unfinished word', tr: 'bitmemiş bir kelime gerekir' },
        run: (arg) => {
          if (!sysInput) return JSON.stringify({ input: false });
          const size = parseFloat(getComputedStyle(sysInput).fontSize);
          const text = String(arg ?? '').trim();
          if (!text) return JSON.stringify({ input: true, fontSize: size, focused: document.activeElement === sysInput });
          const before = typed;
          sysInput.focus({ preventScroll: true });
          for (const ch of letters(text)) {
            sysInput.value += ch;
            sysInput.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: ch, bubbles: true }));
          }
          const afterType = typed.slice(before.length);
          sysInput.value = SYS_MARK.slice(1);
          sysInput.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward', bubbles: true }));
          const afterBack = typed.slice(before.length);
          typed = before;
          draw();
          return JSON.stringify({ input: true, fontSize: size, focused: document.activeElement === sysInput, typed: afterType, afterBackspace: afterBack, zoom: visualViewport ? visualViewport.scale : 1 });
        },
      },
      {
        id: 'fiveFrames.day',
        title: { en: 'Five Frames: another day', tr: 'Beş Kare: başka bir gün' },
        help: { en: 'Moves to another day (arg: days from today, e.g. 1 or -3; empty = the next day). Its game is saved in the sandbox.', tr: 'Başka bir güne geçer (bugünden gün sayısı yaz, ör. 1 ya da -3; boş = ertesi gün). O günün oyunu deneme kaydına yazılır.' },
        tab: 'games',
        where: { en: 'Five Frames open', tr: 'Beş Kare açıkken' },
        available: () => !!list || { en: 'the word list is still loading', tr: 'kelime listesi hâlâ yükleniyor' },
        run: (arg) => {
          const asked = Number(arg);
          dayShift = arg !== undefined && arg !== '' && Number.isInteger(asked) ? Math.max(-365, Math.min(365, asked)) : dayShift + 1;
          day = nowDay();
          pickAnswer();
          typed = '';
          draw();
          return `day ${day}`;
        },
        undo: () => {
          dayShift = 0;
          day = nowDay();
          pickAnswer();
          typed = '';
          draw();
        },
      },
    ],
    () => [
      ['Five Frames', `day ${day}${dayShift ? ` (today ${dayShift > 0 ? '+' : ''}${dayShift})` : ''} · ${wordLang} · ${mode}`],
      // BUG6: where the letters go now (the word, or a text box such as the chat).
      [{ en: 'Keyboard goes to', tr: 'Klavye nereye gidiyor' }, document.activeElement === board ? { en: 'the word', tr: 'kelimeye' } : { en: 'somewhere else (click the game)', tr: 'başka yere (oyuna tıkla)' }],
    ],
  );
  const onRestore = () => {
    state = loadFrames(load(FRAMES_KEY));
    draw();
  };
  addEventListener(RESTORE_EVENT, onRestore);

  const offKeys = keepKeys(box, board);
  // Card KB1: the word's keys come through the key router too, so no click on the game is needed.
  const offRoute = routeKeys(
    'fiveFrames',
    box,
    board,
    (key) => !!list && !stopped && !finished(game(), answer) && (key === 'Enter' || key === 'Backspace' || ALPHABET[wordLang].includes(normalize(key, wordLang))),
    (event) => press(event.key),
  );
  return () => {
    offKeys();
    offRoute();
    how.destroy();
    stopped = true;
    offLab();
    removeEventListener(RESTORE_EVENT, onRestore);
    clearInterval(timer);
    clearTimeout(messageTimer);
    clearFlip();
    removeEventListener('storage', onStorage);
    removeEventListener('langchange', onLang);
    dailyWatch.disconnect();
    root.replaceChildren();
  };
}
