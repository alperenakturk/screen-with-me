// Odanın içindeki Çiz-Bil (oyun sahnesinde): tuval, kalem araçları (sadece çizende), tahmin kutusu ve akış,
// oyuncular ve puanlar. Sunucu (Draw nesnesi) turları yürütür; burası gelen durumu çizer, çizeni dinler.
// Çizim 1000×750'lik ızgarada tam sayı noktalar olarak, 50 ms'de bir parça parça gider.

import './lobby.css';
import './draw.css';
import { OPEN, openSocket, type SwmSocket } from '@swm/shared/socket';
import {
  DRAW_CHOOSE_MS,
  DRAW_COLORS,
  DRAW_COLOR_ORDER,
  DRAW_FILL_TOLERANCE,
  DRAW_H,
  DRAW_MAX_PLAYERS,
  DRAW_PROTOCOL_VERSION,
  DRAW_REVEAL_MS,
  DRAW_ROUNDS,
  DRAW_ROUND_MS,
  DRAW_SIZES,
  DRAW_SIZE_ORDER,
  DRAW_TARGETS,
  DRAW_TARGET_MAX_TURNS,
  DRAW_W,
  STROKE_MAX_POINTS,
  type DrawClientMessage,
  type DrawServerMessage,
  type DrawTarget,
  type Stroke,
} from '@swm/shared/games/draw';
import type { Avatar } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { t, translate } from '../i18n.ts';
import { clientId, load, save } from '../storage.ts';
import { avatarNode } from '../ui/avatar.ts';
import { playSound } from '../sound.ts';
import { setGameLive } from './live.ts';
import { LOCAL_ONLY, labServerHere } from './lab-server.ts';
import { debugHooks } from '../debug-lab.ts';
import { isTextBox } from '../ui/keys.ts';
import { referee } from './referee.ts';
import { lang } from '../i18n.ts';
import draw1Art from './art/tutorial/draw-1-pick.svg?raw';
import draw2Art from './art/tutorial/draw-2-draw.svg?raw';
import draw3Art from './art/tutorial/draw-3-guess.svg?raw';
import { tableHowTo } from './how-to-play.ts';
import { resultCard, resultStub, showPointsResult } from './result.ts';
import { capRows, langChoices, lobbyPlayers, lobbySplit, podium, settingsPanel } from './ui.ts';
import { DRAW_CATEGORIES } from '@swm/shared/games/draw-themes';
import { drawGuessPoints, drawerCredit, drawerPoints } from '@swm/shared/games/scoring';
import type { DrawTopic } from '@swm/shared/games/draw';
import { silence } from './silent.ts';
import { watchLink } from './link-watch.ts';
import { tableDrawn } from './answered.ts';
import { GAME_CLOCK_EVERY, GAME_KEEPALIVE_MS, KEEPALIVE, KEEPALIVE_ACK, keepaliveTicks } from '@swm/shared/keepalive';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

type State = Extract<DrawServerMessage, { t: 'state' }>;

/** Oyunu `app`'in içine kurar; dönen işlev bağlantıyı ve zamanlayıcıları kapatır. */

/** GP2: this game's "How to play" texts (its own, like every game chunk's; the room page's i18n stays small). */
const TEXT = {
  en: {
    how1: 'Pick a word',
    how1Line: 'On your turn, choose one of three words; only you see it.',
    how2: 'Draw it',
    how2Line: 'You have 80 seconds. Draw with the pen and colors: no letters, no numbers! Letters of the word appear as hints as time runs down.',
    how3: 'Guess in the chat',
    how3Line: 'The others type their guesses in the chat: the sooner, the more they score. You score for every player who gets it (more for fast guesses) plus a bonus when everyone does, so draw well! Everyone draws in turn.',
    endWin: 'The best artist in the room!',
    endLose: 'Lovely drawings. One more round?',
    endDraw: 'A tie! Play again to settle it.',
    endOver: 'What a gallery!',
    refAll: 'Everyone got it!',
    refTough: 'A tough word!',
  },
  tr: {
    how1: 'Bir kelime seç',
    how1Line: 'Sıra sende olunca üç kelimeden birini seç; onu bir tek sen görürsün.',
    how2: 'Çiz',
    how2Line: '80 saniyen var. Kalem ve renklerle çiz: harf yok, rakam yok! Süre aktıkça kelimenin harfleri ipucu olarak görünür.',
    how3: 'Sohbette tahmin et',
    how3Line: 'Diğerleri tahminlerini sohbete yazar: ne kadar erken bilirlerse o kadar çok puan alırlar. Sen bilen her oyuncu için puan alırsın (hızlı bilinirse daha çok), herkes bilirse bir de ödül: iyi çiz! Herkes sırayla çizer.',
    endWin: 'Odanın en iyi ressamı!',
    endLose: 'Çizimler harikaydı. Bir tur daha?',
    endDraw: 'Berabere! Bir tur daha oynayıp kazananı belirleyin.',
    endOver: 'Ne sergiydi!',
    refAll: 'Herkes bildi!',
    refTough: 'Zor bir kelimeydi!',
  },
} as const;
const tx = (key: keyof (typeof TEXT)['en']): string => (lang() === 'tr' ? TEXT.tr : TEXT.en)[key];

/** DG4: the opener's last lobby picks (theme, rounds, how the game ends), remembered in this browser and sent again
 * when this browser opens (hosts) the next table. */
const PICKS_KEY = 'draw:picks';
interface DrawPicks {
  rounds?: (typeof DRAW_ROUNDS)[number];
  topic?: DrawTopic;
  target?: DrawTarget;
}
const THEMES = ['mix', ...DRAW_CATEGORIES] as const;
function loadPicks(): DrawPicks {
  try {
    const raw = JSON.parse(load(PICKS_KEY) ?? '{}') as Record<string, unknown>;
    const out: DrawPicks = {};
    if ((DRAW_ROUNDS as readonly unknown[]).includes(raw.rounds)) out.rounds = raw.rounds as DrawPicks['rounds'];
    if ((THEMES as readonly unknown[]).includes(raw.topic)) out.topic = raw.topic as DrawTopic;
    if ((DRAW_TARGETS as readonly unknown[]).includes(raw.target)) out.target = raw.target as DrawTarget;
    return out;
  } catch {
    return {};
  }
}
function savePicks(change: DrawPicks): void {
  save(PICKS_KEY, JSON.stringify({ ...loadPicks(), ...change }));
}

/** `silent`: the name of somebody I blocked; their guesses are left out. */
export function mountDraw(app: HTMLElement, gameId: string, name: string, avatar: Avatar, silent: (name: string) => boolean = () => false): () => void {
  app.innerHTML = `
    <div class="xox-page draw-page dg-page">
      <div class="draw-main">
        <div class="draw-left">
          <div class="draw-top">
            <span id="draw-round" class="muted small"></span>
            <b id="draw-hint" class="draw-hint" aria-live="polite"></b>
            <span id="draw-timer" class="draw-timer"></span>
          </div>
          <div class="draw-bar" aria-hidden="true"><i id="draw-time"></i></div>
          <div class="draw-canvas-cell">
            <div class="draw-canvas-wrap">
              <canvas id="draw-canvas" width="${DRAW_W}" height="${DRAW_H}"></canvas>
              <div id="draw-overlay" class="draw-overlay" hidden></div>
            </div>
          </div>
          <div id="draw-tools" class="draw-tools" hidden></div>
        </div>
        <aside class="card draw-side">
          <ul id="draw-players" class="draw-players"></ul>
          <div id="draw-feed" class="draw-feed" aria-live="polite"></div>
          <form id="draw-form" class="row draw-form">
            <input id="draw-input" maxlength="40" autocomplete="off" />
            <button class="btn primary draw-send" data-i18n-title="draw.send">➤</button>
          </form>
        </aside>
      </div>
    </div>`;
  translate(app);
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => app.querySelector<T>(sel)!;

  // GC2e (draw-layout on CI): a long hint ("_ _ _ _ _ _ _ _   _ _ _ _ _ _ _ _ _ _ _") wrapped to two lines, which made
  // the canvas row shorter, so the 4 : 3 canvas changed size between drawing and the reveal. The hint keeps one line:
  // its font shrinks until it fits (down to HINT_MIN px); only a hint that still doesn't fit may wrap.
  const hint = $('#draw-hint');
  // GL5: never under 13 px (the owner's smallest readable text; a 1000 px window showed "dragon nest" at 11 px).
  const HINT_MIN = 13;
  function fitHint(): void {
    hint.style.removeProperty('font-size');
    hint.classList.remove('wraps');
    if (!hint.textContent || hint.clientWidth === 0) return;
    let size = parseFloat(getComputedStyle(hint).fontSize);
    while (hint.scrollWidth > hint.clientWidth + 1 && size > HINT_MIN) {
      size -= 1;
      hint.style.fontSize = `${size}px`;
    }
    hint.classList.toggle('wraps', hint.scrollWidth > hint.clientWidth + 1);
  }
  // Refit when the row's width changes (not on the hint's own box: its new font would call the observer again).
  let hintRowWidth = 0;
  const hintWatch = new ResizeObserver(([entry]) => {
    const w = Math.round(entry?.contentRect.width ?? 0);
    if (w === hintRowWidth) return;
    hintRowWidth = w;
    requestAnimationFrame(fitHint);
  });
  hintWatch.observe(hint.parentElement ?? hint);

  // ---- Tuval ----
  const canvas = $<HTMLCanvasElement>('#draw-canvas');
  // Fills read the pixels back: keep the canvas on the CPU.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const clearCanvas = () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, DRAW_W, DRAW_H);
  };
  clearCanvas();
  /** Flood fill from (x, y): every connected pixel close to the clicked one's color takes the new color. Everyone
   *  replays the same strokes in the same order on the same 1000×750 canvas, so everyone gets the same picture. */
  function fillAt(x: number, y: number, hex: string): void {
    const W = DRAW_W;
    const H = DRAW_H;
    const sx = Math.min(W - 1, x);
    const sy = Math.min(H - 1, y);
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    const at = (sy * W + sx) * 4;
    const r0 = d[at]!;
    const g0 = d[at + 1]!;
    const b0 = d[at + 2]!;
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    if (Math.max(Math.abs(r - r0), Math.abs(g - g0), Math.abs(b - b0)) < 6) return;
    const seen = new Uint8Array(W * H);
    const like = (p: number) => !seen[p] && Math.max(Math.abs(d[p * 4]! - r0), Math.abs(d[p * 4 + 1]! - g0), Math.abs(d[p * 4 + 2]! - b0)) <= DRAW_FILL_TOLERANCE;
    const stack = [sx, sy];
    while (stack.length) {
      const py = stack.pop()!;
      let px = stack.pop()!;
      let p = py * W + px;
      while (px > 0 && like(p - 1)) {
        px--;
        p--;
      }
      let up = false;
      let down = false;
      while (px < W && like(p)) {
        seen[p] = 1;
        d[p * 4] = r;
        d[p * 4 + 1] = g;
        d[p * 4 + 2] = b;
        d[p * 4 + 3] = 255;
        if (py > 0) {
          if (like(p - W)) {
            if (!up) stack.push(px, py - 1);
            up = true;
          } else up = false;
        }
        if (py < H - 1) {
          if (like(p + W)) {
            if (!down) stack.push(px, py + 1);
            down = true;
          } else down = false;
        }
        px++;
        p++;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function paint(s: Stroke): void {
    if (s.f) return fillAt(s.p[0]!, s.p[1]!, DRAW_COLORS[s.c] ?? '#000');
    ctx.strokeStyle = ctx.fillStyle = DRAW_COLORS[s.c] ?? '#000';
    const width = DRAW_SIZES[s.w] ?? 4;
    if (s.p.length === 2) {
      ctx.beginPath();
      ctx.arc(s.p[0]!, s.p[1]!, width / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s.p[0]!, s.p[1]!);
    for (let i = 2; i < s.p.length; i += 2) ctx.lineTo(s.p[i]!, s.p[i + 1]!);
    ctx.stroke();
  }

  // ---- Tools (for the drawer): pen / fill, colors, sizes, undo, clear ----
  let color = 0;
  let size = 1;
  let tool: 'pen' | 'fill' = 'pen';
  /** The drawing action pieces belong to (one press = one group, so "undo" takes back a whole line). */
  let group = Math.floor(Math.random() * 1000) * 1000;
  const tools = $('#draw-tools');
  const toolButton = (name: 'pen' | 'fill', glyph: string) => {
    const b = el('button', { type: 'button', class: 'draw-tool', title: t(`draw.${name}`), 'aria-label': t(`draw.${name}`) }, glyph);
    b.addEventListener('click', () => {
      tool = name;
      // The pen after the eraser draws in black again.
      if (name === 'pen' && color === 1) color = 0;
      renderTools();
    });
    return b;
  };
  const penButton = toolButton('pen', '✏️');
  const fillButton = toolButton('fill', '🪣');
  const colorButtons = DRAW_COLOR_ORDER.map((i) => {
    const c = DRAW_COLORS[i];
    const b = el('button', { type: 'button', class: 'draw-color', 'aria-label': t(i === 1 ? 'draw.eraser' : 'draw.color', { n: i + 1 }) });
    b.style.setProperty('--c', c);
    b.dataset.i = String(i);
    if (i === 1) b.textContent = '⌫';
    b.addEventListener('click', () => {
      color = i;
      renderTools();
    });
    return b;
  });
  const sizeButtons = DRAW_SIZE_ORDER.map((i) => {
    const w = DRAW_SIZES[i];
    const b = el('button', { type: 'button', class: 'draw-size', 'aria-label': t('draw.size', { n: i + 1 }) }, el('i'));
    b.style.setProperty('--w', `${Math.max(3, Math.min(22, w * 0.55))}px`);
    b.dataset.i = String(i);
    b.addEventListener('click', () => {
      size = i;
      tool = 'pen';
      renderTools();
    });
    return b;
  });
  // P10: a real eraser (the white pen, one press) and redo beside undo.
  const eraserButton = el('button', { type: 'button', class: 'draw-tool', title: t('draw.eraserTool'), 'aria-label': t('draw.eraserTool') }, '🧽');
  eraserButton.addEventListener('click', () => {
    tool = 'pen';
    color = 1;
    renderTools();
  });
  // PH2: the words sit in their own span (a phone's Games tab shows the glyphs only; the name stays for screen readers).
  const undoButton = el('button', { type: 'button', class: 'btn small-btn', title: `${t('draw.undo')} · Ctrl+Z`, 'aria-label': t('draw.undo') }, '↶', el('span', { class: 'draw-tool-word' }, ` ${t('draw.undo')}`));
  undoButton.addEventListener('click', () => send({ t: 'undo' }));
  const redoButton = el('button', { type: 'button', class: 'btn small-btn', title: `${t('draw.redo')} · Ctrl+Y`, 'aria-label': t('draw.redo') }, '↷');
  redoButton.addEventListener('click', () => send({ t: 'redo' }));
  const clearLabel = t('draw.clear').replace(/^🗑\s*/u, '');
  const clearButton = el('button', { type: 'button', class: 'btn small-btn', 'aria-label': clearLabel }, '🗑', el('span', { class: 'draw-tool-word' }, ` ${clearLabel}`));
  clearButton.addEventListener('click', () => {
    clearCanvas();
    send({ t: 'clear' });
  });
  // PH2: on a phone's Games tab the 20 colours open from one 🎨 button (styles in lobby.css; hidden elsewhere), so the
  // tools are two rows of 44 px buttons and the canvas keeps its room.
  const colorOpen = el('button', { type: 'button', class: 'draw-tool draw-color-open', 'aria-label': t('draw.colors'), 'aria-expanded': 'false' }, el('i'));
  colorOpen.addEventListener('click', () => {
    const open = !tools.classList.contains('colors-open');
    tools.classList.toggle('colors-open', open);
    colorOpen.setAttribute('aria-expanded', String(open));
  });
  for (const b of colorButtons)
    b.addEventListener('click', () => {
      tools.classList.remove('colors-open');
      colorOpen.setAttribute('aria-expanded', 'false');
    });
  tools.append(
    el('div', { class: 'draw-tool-pick' }, penButton, eraserButton, fillButton, colorOpen),
    el('div', { class: 'draw-colors' }, ...colorButtons),
    el('div', { class: 'draw-sizes' }, ...sizeButtons),
    el('div', { class: 'draw-tool-pick' }, undoButton, redoButton, clearButton),
  );
  function renderTools(): void {
    penButton.classList.toggle('on', tool === 'pen' && color !== 1);
    eraserButton.classList.toggle('on', tool === 'pen' && color === 1);
    fillButton.classList.toggle('on', tool === 'fill');
    colorButtons.forEach((b) => b.classList.toggle('on', Number(b.dataset.i) === color));
    colorOpen.style.setProperty('--c', DRAW_COLORS[color] ?? '#000');
    sizeButtons.forEach((b) => b.classList.toggle('on', tool === 'pen' && Number(b.dataset.i) === size));
    canvas.classList.toggle('filling', tool === 'fill');
  }
  renderTools();
  const onKey = (event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || !iDraw()) return;
    // Security review 5 (R5-6): in the chat box (or any text box) Ctrl+Z / Y is the box's own undo, not the drawing's.
    if (isTextBox(event.target)) return;
    const key = event.key.toLowerCase();
    // KEYREP: one undo / redo per press; a held key's repeats are swallowed, never sent.
    if (key === 'y' || (key === 'z' && event.shiftKey)) {
      event.preventDefault();
      if (!event.repeat) send({ t: 'redo' });
    } else if (key === 'z') {
      event.preventDefault();
      if (!event.repeat) send({ t: 'undo' });
    }
  };
  addEventListener('keydown', onKey);

  // Çizen fareyle/parmakla çizer: noktalar biriktirilir, 50 ms'de bir parça olarak gider (bir önceki parçanın son
  // noktasıyla başlar: çizgi kopmaz).
  let drawing = false;
  let pending: number[] = [];
  let lastPoint: [number, number] | null = null;
  const point = (event: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [
      Math.max(0, Math.min(DRAW_W, Math.round(((event.clientX - r.left) / r.width) * DRAW_W))),
      Math.max(0, Math.min(DRAW_H, Math.round(((event.clientY - r.top) / r.height) * DRAW_H))),
    ];
  };
  function flush(): void {
    if (pending.length < 2) return;
    const s: Stroke = { c: color, w: size, p: pending, g: group };
    send({ t: 'stroke', s });
    pending = lastPoint && drawing ? [...lastPoint] : [];
  }
  const flusher = window.setInterval(() => {
    if (pending.length >= 4 || (!drawing && pending.length >= 2)) flush();
  }, 50);
  const iDraw = () => !!state && state.phase === 'draw' && state.drawer === me;
  canvas.addEventListener('pointerdown', (event) => {
    if (!iDraw()) return;
    group++;
    if (tool === 'fill') {
      const [x, y] = point(event);
      const s: Stroke = { c: color, w: 0, p: [x, y], f: 1, g: group };
      paint(s);
      send({ t: 'stroke', s });
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    drawing = true;
    const p = point(event);
    lastPoint = p;
    pending = [...p];
    paint({ c: color, w: size, p: [...p] });
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drawing || !lastPoint) return;
    const p = point(event);
    if (Math.abs(p[0] - lastPoint[0]) + Math.abs(p[1] - lastPoint[1]) < 3) return;
    paint({ c: color, w: size, p: [...lastPoint, ...p] });
    lastPoint = p;
    pending.push(...p);
    if (pending.length >= STROKE_MAX_POINTS * 2) flush();
  });
  const stop = () => {
    if (!drawing) return;
    drawing = false;
    flush();
    pending = [];
    lastPoint = null;
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  // ---- Akış (tahminler, bilenler) ----
  const feed = $('#draw-feed');
  function say(node: HTMLElement): void {
    feed.append(node);
    while (feed.children.length > 80) feed.firstElementChild?.remove();
    feed.scrollTop = feed.scrollHeight;
  }
  const line = (cls: string, ...children: (string | Node)[]) => say(el('div', { class: `draw-line ${cls}` }, ...children));

  // ---- Durum ----
  let state: State | null = null;
  let me: string | null = null;
  let offset = 0;
  let choices: string[] = [];
  let lastPhase = '';
  let lastHint = '';
  let lastTick = 0;
  /** My guess was "close": its echo in the guess list plays no second sound. */
  let closeAt = 0;
  const players = $('#draw-players');
  const overlay = $('#draw-overlay');
  const input = $<HTMLInputElement>('#draw-input');
  const nameOf = (id: string | null) => state?.players.find((p) => p.id === id)?.name ?? '';

  // GP3: the tables' result card at the end, with the podium inside.
  const result = resultCard(app.firstElementChild as HTMLElement, resultStub());
  // GP4: Stub the referee at a reveal: everyone guessed it, or nobody did (a tough word, never the drawing's fault).
  // In the drawing's corner (BH13-G): at the reveal the drawing is done, and the page's corner is the chat's Send button.
  const ref = referee(app.querySelector<HTMLElement>('.draw-canvas-wrap')!);
  function refereeLine(s: State): void {
    const guessers = s.players.filter((p) => p.online && p.id !== s.drawer);
    if (!guessers.length) return;
    const got = guessers.filter((p) => p.guessed).length;
    if (got === guessers.length && guessers.length >= 2) ref.say(tx('refAll'), 'cheer');
    else if (got === 0) ref.say(tx('refTough'), 'gasp');
  }
  const themeName = (s: State): string => t(`draw.cat.${s.topic ?? 'mix'}`);
  /** A lobby pick: sent to the server and remembered for this browser's next table (DG4). */
  function pickSetting(change: DrawPicks): void {
    savePicks(change);
    send({ t: 'settings', ...change });
  }
  /** DG4: the first time this page is the host in a lobby, it sends its remembered picks (once per table). */
  let picksSent = false;
  function restorePicks(s: State): void {
    if (picksSent || !me || s.host !== me || s.phase !== 'lobby') return;
    picksSent = true;
    const saved = loadPicks();
    const change: DrawPicks = {};
    if (saved.topic && saved.topic !== (s.topic ?? 'mix')) change.topic = saved.topic;
    if (saved.rounds && saved.rounds !== s.rounds) change.rounds = saved.rounds;
    if (saved.target !== undefined && saved.target !== (s.target ?? 0)) change.target = saved.target;
    if (Object.keys(change).length) send({ t: 'settings', ...change });
  }
  function render(): void {
    if (state) setGameLive(state.phase !== 'lobby' && state.phase !== 'over' && state.players.some((p) => p.id === me));
    if (!state) return;
    const s = state;
    const drawerName = nameOf(s.drawer);
    // The players by score. GL3: at most a few rows (the side column also holds the guesses and the box), then "…" and
    // my own row with my place (ui.ts `capRows`): 4 in a phone's tab, 6 in a short box, 8 (a full table) otherwise.
    const inTab = !!app.closest('#game-stage.in-tab');
    const listMax = inTab ? 4 : app.clientHeight < 600 ? 6 : 8;
    players.replaceChildren(
      ...capRows([...s.players].sort((a, b) => b.score - a.score), (p) => p.id === me, listMax, (p, place, cut) =>
          el(
            'li',
            { class: `draw-player${p.online ? '' : ' away'}${p.id === s.drawer ? ' drawer' : ''}${p.guessed ? ' guessed' : ''}${p.id === me ? ' me' : ''}` },
            cut ? el('b', { class: 'game-cap-place' }, `${place}.`) : null,
            avatarNode(p.avatar, 'draw-avatar'),
            el('span', { class: 'draw-pname' }, p.id === me ? `${p.name} (${t('games.you')})` : p.name),
            el('span', { class: 'draw-badge', 'aria-hidden': 'true' }, p.id === s.drawer && s.phase !== 'lobby' ? '✏️' : p.guessed ? '✅' : ''),
            el('b', { class: 'draw-score' }, String(p.score)),
          ),
      ),
    );
    // DG4: in a game, the turn and under it the theme (and the target score, when the game ends at one).
    const head = $('#draw-round');
    if (s.phase === 'lobby' || s.phase === 'over') head.textContent = t('draw.players', { n: s.players.filter((p) => p.online).length, max: DRAW_MAX_PLAYERS });
    else {
      // "Mixed" tells nobody anything during a turn: only a picked theme (and a target) show.
      const theme = [...(s.topic && s.topic !== 'mix' ? [themeName(s)] : []), ...(s.target ? [t('draw.headTarget', { n: s.target })] : [])].join(' · ');
      head.replaceChildren(t('draw.turn', { n: s.round, rounds: s.rounds }), ...(theme ? [el('span', { class: 'draw-theme', title: theme }, theme)] : []));
    }
    // İpucu: çizene kelimenin kendisi, diğerlerine "_ _ a _".
    hint.textContent = s.phase === 'draw' ? (s.word ?? s.hint) : s.phase === 'reveal' ? (s.word ?? '') : '';
    hint.classList.toggle('mine', s.phase === 'draw' && !!s.word);
    hint.classList.toggle('revealed', s.phase === 'reveal');
    fitHint();
    // Araçlar ve tuvalin imleci sadece çizende.
    const drawingNow = s.phase === 'draw' && s.drawer === me;
    tools.hidden = !drawingNow;
    canvas.classList.toggle('can-draw', drawingNow);
    // Üstteki pencere (lobi, kelime seçimi, tur sonu).
    overlay.replaceChildren();
    overlay.hidden = s.phase === 'draw';
    overlay.classList.toggle('lobby-card', s.phase === 'lobby' || s.phase === 'over');
    // Lobby and podium need no canvas: the card takes the canvas's place at its own height (BHG: it was shrunk to fit).
    app.firstElementChild!.classList.toggle('draw-lobby', s.phase === 'lobby' || s.phase === 'over');
    // GFIT1 / DG2: a running game fills the video's place (the canvas takes what the narrow side column leaves); the lobby
    // and podium card keep the design shape's scale (filled, the card stood small in a big box).
    app.firstElementChild!.toggleAttribute('data-fill', s.phase !== 'lobby' && s.phase !== 'over');
    if (s.phase === 'over') {
      // DG4: a game to a target score says how it ended above the usual line.
      const why = s.end === 'target' && s.target ? `${t('draw.endedTarget', { n: s.target })} ` : s.end === 'turns' && s.target ? `${t('draw.endedTurns', { n: s.target, turns: DRAW_TARGET_MAX_TURNS })} ` : '';
      showPointsResult(result, `draw:${gameId}`, s.players, s.host, me, { win: why + tx('endWin'), lose: why + tx('endLose'), draw: why + tx('endDraw'), over: why + tx('endOver') }, () => send({ t: 'start' }));
    }
    else result.hide();
    if (s.phase === 'lobby' || s.phase === 'over') {
      const online = s.players.filter((p) => p.online).length;
      const go = el('button', { type: 'button', class: 'btn primary' }, t(s.phase === 'over' ? 'games.again' : 'draw.start'));
      const host = s.players.find((p) => p.id === s.host);
      // Only the host starts (the server checks too).
      go.disabled = online < 2 || (!!host && s.host !== me);
      go.addEventListener('click', () => send({ t: 'start' }));
      const settings = settingsPanel(
        [
          { label: t('games.lang'), value: s.lang, choices: langChoices, pick: (lang) => send({ t: 'settings', lang: lang as 'tr' | 'en' }) },
          {
            label: t('draw.topic'),
            value: s.topic ?? 'mix',
            select: true,
            choices: THEMES.map((topic) => ({ value: topic, label: t(`draw.cat.${topic}`) })),
            pick: (topic) => pickSetting({ topic: topic as DrawTopic }),
          },
          // DG4: one row for how the game ends: after 1–3 rounds, or first to a score (a fourth row made the phone's
          // lobby too tall: the games sweep then scaled it under 13 px text / 44 px targets).
          {
            label: t('draw.ends'),
            value: s.target ? `t${s.target}` : `r${s.rounds}`,
            select: true,
            choices: [
              ...DRAW_ROUNDS.map((n) => ({ value: `r${n}`, label: t(n === 1 ? 'draw.endRounds1' : 'draw.endRounds', { n }) })),
              ...DRAW_TARGETS.filter((n) => n).map((n) => ({ value: `t${n}`, label: t('draw.endTarget', { n }) })),
            ],
            pick: (v) => {
              const n = Number(String(v).slice(1)) as never;
              pickSetting(String(v)[0] === 'r' ? { target: 0, rounds: n } : { target: n });
            },
          },
        ],
        s.host === me || !host ? null : host.name,
      );
      // QA3 (one lobby family): what the game is on one side, the setup (settings, Start, the hint under it) on the other.
      const intro = s.phase === 'over' ? [el('h3', {}, t('games.over')), podium(s.players)] : [el('h3', {}, t('games.draw.title')), el('p', { class: 'draw-rules' }, t('draw.rules')), lobbyPlayers(s.players, me, s.host)];
      overlay.append(...lobbySplit(intro, [settings, go, el('p', { class: 'muted small' }, online < 2 ? t('draw.needTwo') : t('draw.ready', { n: online }))]));
    } else if (s.phase === 'choose') {
      if (s.drawer === me && choices.length) {
        overlay.append(
          el('h3', {}, t('draw.pick')),
          // DG4: the theme the three words come from.
          el('p', { class: 'muted small draw-pick-theme' }, `${t('draw.topic')}: ${themeName(s)}`),
          el(
            'div',
            { class: 'draw-choices' },
            ...choices.map((w, i) => {
              const b = el('button', { type: 'button', class: 'btn primary' }, w);
              b.addEventListener('click', () => send({ t: 'choose', index: i }));
              return b;
            }),
          ),
        );
      } else overlay.append(el('h3', {}, t('draw.choosing', { name: drawerName })));
    } else if (s.phase === 'reveal') {
      // DG3: the drawer's points on a line of their own above the guessers' chips, so a good drawing's reward shows.
      const drawerP = s.players.find((p) => p.id === s.drawer && p.gained);
      const gained = s.players.filter((p) => p.gained && p.id !== s.drawer).sort((a, b) => (b.gained ?? 0) - (a.gained ?? 0));
      overlay.append(
        el('p', { class: 'muted' }, t('draw.wordWas')),
        el('h3', { class: 'draw-reveal' }, s.word ?? ''),
        ...(drawerP ? [el('p', { class: 'draw-drawer-gain', 'aria-label': t('draw.drawerGot', { name: drawerP.name, points: drawerP.gained! }) }, avatarNode(drawerP.avatar, 'draw-avatar'), el('span', {}, `✏️ ${drawerP.name}`), el('b', {}, `+${drawerP.gained}`))] : []),
        gained.length
          ? el(
              'ul',
              { class: 'draw-gains', 'aria-label': t('draw.roundPoints') },
              ...gained.map((p) => el('li', {}, avatarNode(p.avatar, 'draw-avatar'), el('span', {}, p.name), el('b', {}, `+${p.gained}`))),
            )
          : el('p', {}, t('draw.nobody')),
      );
    }
    input.placeholder = s.phase !== 'draw' ? t('draw.chat') : s.drawer === me || s.players.find((p) => p.id === me)?.guessed ? t('draw.secretChat') : t('draw.guessHere');
    // Sounds: my turn to draw, and a new hint letter (not for the drawer, who sees the word).
    if (lastPhase !== '' && s.phase !== lastPhase && s.phase === 'choose' && s.drawer === me) playSound('roundMine');
    if (s.phase === 'draw' && lastPhase === 'draw' && !s.word && s.hint !== lastHint) playSound('hint');
    lastHint = s.hint;
    if (s.phase !== lastPhase) {
      if (s.phase === 'reveal' && lastPhase !== '') refereeLine(s);
      if (s.phase === 'draw') line('system', t('draw.isDrawing', { name: drawerName }));
      if (s.phase === 'reveal' && s.word) line('system', `${t('draw.wordWas')} ${s.word}`);
      const drawer = s.players.find((p) => p.id === s.drawer);
      if (s.phase === 'reveal' && drawer?.gained) line('system', t('draw.drawerGot', { name: drawer.name, points: drawer.gained }));
      lastPhase = s.phase;
    }
    tick();
  }

  // Süre çubuğu: sunucu saatine göre.
  function tick(): void {
    const s = state;
    const bar = $('#draw-time');
    const timer = $('#draw-timer');
    if (!s || s.endsAt === null || s.phase === 'lobby') {
      bar.style.width = '0%';
      timer.textContent = '';
      return;
    }
    const left = Math.max(0, s.endsAt - (Date.now() + offset));
    const total = s.phase === 'draw' ? DRAW_ROUND_MS : s.phase === 'choose' ? DRAW_CHOOSE_MS : DRAW_REVEAL_MS;
    bar.style.width = `${Math.min(100, (left / total) * 100)}%`;
    bar.classList.toggle('low', s.phase === 'draw' && left < 15_000);
    timer.textContent = `${Math.ceil(left / 1000)}`;
    // The last 5 seconds of a drawing round tick once a second.
    const secs = Math.ceil(left / 1000);
    if (s.phase === 'draw' && secs >= 1 && secs <= 5 && secs !== lastTick) playSound('tick');
    lastTick = s.phase === 'draw' && secs <= 5 ? secs : 0;
    // Time is up but the phase hasn't moved: nudge the server (any message makes it catch up, 0.9.93.2).
    const now = Date.now();
    if (left === 0 && s.endsAt + 1500 < now + offset && now - nudgedAt > 3000) {
      nudgedAt = now;
      send({ t: 'ping' });
    }
  }
  let nudgedAt = 0;
  const ticker = window.setInterval(tick, 250);

  $('#draw-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    send({ t: 'guess', text });
    input.value = '';
  });

  // ---- Bağlantı (koparsa yeniden bağlanır) ----
  let ws: SwmSocket | null = null;
  let stopped = false;
  let pingAt = 0;
  // GHOST: the Test Lab's "go silent" keeps this page quiet, as a dead connection would be.
  const quiet = silence();
  function send(message: DrawClientMessage): void {
    if (quiet.on) return;
    if (ws?.readyState === OPEN) ws.send(JSON.stringify(message));
  }
  function sendKeepalive(): void {
    if (!quiet.on && ws?.readyState === OPEN) ws.send(KEEPALIVE);
  }
  function connect(): void {
    if (stopped) return;
    const url = `${location.origin.replace(/^http/, 'ws')}/api/draw/${encodeURIComponent(gameId)}/ws`;
    const socket = openSocket(url);
    ws = socket;
    link.attach(socket);
    const lang = document.documentElement.lang === 'en' ? 'en' : 'tr';
    socket.addEventListener('open', () =>
      socket.send(JSON.stringify({ t: 'hello', v: DRAW_PROTOCOL_VERSION, name, avatar, cid: clientId(), lang } satisfies DrawClientMessage)),
    );
    socket.addEventListener('message', (event) => {
      if (event.data === KEEPALIVE_ACK) return;
      let m: DrawServerMessage;
      try {
        m = JSON.parse(String(event.data)) as DrawServerMessage;
      } catch {
        return;
      }
      switch (m.t) {
        case 'welcome':
          me = m.you;
          offset = m.now - Date.now();
          break;
        case 'pong':
          // Gidiş-dönüşün yarısı kadar geç gelir.
          offset = m.now + (performance.now() - pingAt) / 2 - Date.now();
          break;
        case 'state':
          if (m.phase !== 'choose') choices = [];
          state = m;
          restorePicks(m);
          render();
          tableDrawn(app);
          break;
        case 'choices':
          choices = m.words;
          render();
          break;
        case 'stroke':
          paint(m.s);
          break;
        case 'strokes':
          clearCanvas();
          m.list.forEach(paint);
          break;
        case 'clear':
          clearCanvas();
          break;
        case 'guess':
          if (m.from !== me && silent(m.name)) break;
          line(m.secret ? 'secret' : '', el('b', {}, `${m.name}: `), m.text);
          // Wrong guesses while drawing: mine quietly, others' very quietly (at most one every 2 s).
          if (!m.secret && state?.phase === 'draw' && state.drawer !== m.from) {
            if (m.from !== me) playSound('guessOther');
            else if (Date.now() - closeAt > 1000) playSound('guessWrong');
          }
          break;
        case 'correct':
          line('correct', t('draw.correctRank', { name: m.name, rank: m.rank, points: m.points }));
          playSound(m.from === me ? 'guessRight' : 'otherRight');
          break;
        case 'close':
          line('close', t('draw.close', { text: m.text }));
          closeAt = Date.now();
          playSound('close');
          break;
        case 'error':
          if (m.code === 'version' || m.code === 'full') {
            stopped = true;
            line('system', t(m.code === 'version' ? 'games.version' : 'games.full'));
          } else if (m.code === 'too_few') line('system', t('draw.needTwo'));
          break;
      }
    });
    socket.addEventListener('close', () => {
      if (ws !== socket || stopped) return;
      line('system', t('games.reconnecting'));
      setTimeout(connect, 1500);
    });
  }
  // GD1: a line that died without a close event is found and replaced (`link-watch.ts`).
  const link = watchLink('draw', () => ws, quiet, () => {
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
  // DG2: the end-of-drawing results with eight made-up players, on this screen only, for one reveal's time (the real
  // state comes back after it, or with the server's next message): do they fit the canvas without shrinking the game?
  function previewReveal(): void {
    const real = state;
    if (!real) return;
    const realPhase = lastPhase;
    const names = ['Alex', 'Sam', 'Max', 'Kim', 'Lee', 'Jo', 'Pat', 'Robin'];
    const fake: State = {
      ...real,
      phase: 'reveal',
      word: 'parking lot',
      round: real.round || 1,
      drawer: 'lab-7',
      endsAt: Date.now() + offset + DRAW_REVEAL_MS,
      players: names.map((n, i) => ({ ...real.players[0]!, id: `lab-${i}`, name: n, online: true, guessed: i < 7, score: i === 7 ? 780 : 400 - i * 40, gained: i === 7 ? 7 * 100 + 80 : 200 - i * 20 })),
    };
    state = fake;
    lastPhase = 'reveal';
    render();
    setTimeout(() => {
      if (state !== fake) return;
      state = real;
      lastPhase = realPhase;
      render();
    }, DRAW_REVEAL_MS);
  }
  // DG3: the scoring's numbers in the table's chat (this screen only): 2, 4 and 8 players, everyone guessing at the
  // same moment, at once / half time / the last second. The drawer's points must be the round's biggest.
  function scoreExamples(): void {
    const T = DRAW_ROUND_MS;
    for (const players of [2, 4, 8]) {
      for (const left of [T, T / 2, 0]) {
        const guesses = Array.from({ length: players - 1 }, (_, i) => drawGuessPoints(left, T, i + 1, 0));
        const drawer = drawerPoints(guesses.map(() => drawerCredit(left, T)), guesses.length);
        line('system', `🧮 ${players} · ${Math.round((100 * left) / T)}% · ${guesses.join(' / ')} → ✏️ ${drawer}`);
      }
    }
  }
  // Test Lab (DL3b): the current phase ends now (local lab server only).
  const lobbyHost = (): true | { en: string; tr: string } => (!!state && state.host === me && (state.phase === 'lobby' || state.phase === 'over')) || { en: 'only the host, in the lobby', tr: 'sadece yönetici, lobide' };
  const offLab = debugHooks.register('table.draw', () => ({
    commands: [
      quiet.command('draw', { en: 'Draw & Guess', tr: 'Çiz-Bil' }),
      { id: 'draw.reveal8', title: { en: 'Draw & Guess: preview the results with 8 players', tr: 'Çiz-Bil: 8 oyunculu sonuç ekranını önizle' }, help: { en: 'Shows the end-of-drawing results with eight made-up players for a few seconds, on this screen only, to check they fit the canvas and the game keeps its size.', tr: 'Çizim sonundaki sonuçları sekiz uydurma oyuncuyla birkaç saniye gösterir, sadece bu ekranda; tuvale sığıyor mu, oyun boyunu koruyor mu diye bakmak için.' }, tab: 'games', where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, available: () => (!!state && state.players.length > 0) || { en: 'once the table has loaded', tr: 'masa yüklenince' }, run: previewReveal },
      { id: 'draw.scoring', title: { en: 'Draw & Guess: show the scoring numbers', tr: 'Çiz-Bil: puan örneklerini göster' }, help: { en: 'Writes example rounds into this table’s chat (this screen only): players, time left, each guesser’s points → the drawer’s points. The drawer’s number should be the biggest.', tr: 'Bu masanın sohbetine örnek turlar yazar (sadece bu ekranda): oyuncu sayısı, kalan süre, tahmin edenlerin puanları → çizenin puanı. Çizenin puanı en büyük olmalı.' }, tab: 'games', where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, run: scoreExamples },
      { id: 'draw.referee', title: { en: 'Draw & Guess: Stub reacts', tr: 'Çiz-Bil: Stub tepki versin' }, help: { en: 'Stub says one of his reveal lines in the corner of the table.', tr: 'Stub masanın köşesinde kelime açılınca söylediklerinden birini söyler.' }, tab: 'games', where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, run: () => ref.say(tx('refAll'), 'cheer') },
      // DG4: the host's lobby picks from the command box ("draw.theme animals", "draw.target 500"); the real path (`pickSetting`).
      { id: 'draw.theme', title: { en: 'Draw & Guess: pick the word theme', tr: 'Çiz-Bil: kelime temasını seç' }, help: { en: `Type the theme after the command: ${THEMES.join(', ')}. The lobby's Theme changes for everyone; the next words come from it.`, tr: `Komuttan sonra temayı yaz: ${THEMES.join(', ')}. Lobideki Tema herkes için değişir; sonraki kelimeler ondan gelir.` }, tab: 'games', where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, available: lobbyHost, run: (arg?: string) => { const id = (arg ?? '').trim().toLowerCase(); if (!(THEMES as readonly string[]).includes(id)) throw new Error(`theme: ${THEMES.join(' | ')}`); pickSetting({ topic: id as DrawTopic }); return id; } },
      { id: 'draw.target', title: { en: 'Draw & Guess: set the target score', tr: 'Çiz-Bil: hedef puanı ayarla' }, help: { en: `Type the points after the command: ${DRAW_TARGETS.join(', ')} (0 = end after the rounds). The game then ends when someone reaches them at the end of a turn.`, tr: `Komuttan sonra puanı yaz: ${DRAW_TARGETS.join(', ')} (0 = turlar bitince). Oyun, biri bir çizimin sonunda bu puana ulaşınca biter.` }, tab: 'games', where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, available: lobbyHost, run: (arg?: string) => { const n = Number((arg ?? '').trim()); if (!(DRAW_TARGETS as readonly number[]).includes(n)) throw new Error(`target: ${DRAW_TARGETS.join(' | ')}`); pickSetting({ target: n as DrawTarget }); return n ? `first to ${n}` : 'by rounds'; } },
      // GC2e: a right guess in the other language counts ("kedi" for "cat").
      { id: 'draw.guessOther', title: { en: 'Draw & Guess: guess in the other language', tr: 'Çiz-Bil: öteki dilde tahmin et' }, help: { en: 'Local lab server only: I guess the current word in the other language (Turkish for an English game and back). As a guesser it must count as right.', tr: 'Sadece yerel test sunucusunda: şu anki kelimeyi öteki dilde tahmin ederim (İngilizce oyunda Türkçesi, Türkçede İngilizcesi). Tahmin eden olarak doğru sayılmalı.' }, tab: 'games', available: () => !labServerHere() ? LOCAL_ONLY : state?.phase === 'draw' || { en: 'only while someone draws', tr: 'sadece biri çizerken' }, where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, run: () => send({ t: 'lab', op: 'guessOther' }) },
      { id: 'draw.skip', title: { en: 'Draw & Guess: end this phase now', tr: 'Çiz-Bil: bu aşamayı hemen bitir' }, help: { en: 'Local lab server only: the question / round / reveal ends at once.', tr: 'Sadece yerel test sunucusunda: soru / tur / cevap ekranı hemen biter.' }, tab: 'games', available: () => !labServerHere() ? LOCAL_ONLY : (!!state && state.phase !== 'lobby' && state.phase !== 'over') || { en: 'only while a game is going: start one first', tr: 'sadece oyun sürerken: önce bir oyun başlat' }, where: { en: 'at a Draw & Guess table', tr: 'Çiz-Bil masasında' }, run: () => send({ t: 'lab', op: 'skip' }) },
      // LAB2: straight to the result card (the same skip as above, once a phase, until the game is over).
      { id: 'draw.toEnd', title: { en: 'Draw & Guess: jump to the result card', tr: 'Çiz-Bil: sonuç kartına atla' }, help: { en: 'Local lab server only: every phase is skipped until the game is over and the result card shows (a few seconds).', tr: 'Sadece yerel test sunucusunda: oyun bitene kadar her aşama atlanır ve sonuç kartı görünür (birkaç saniye).' }, tab: 'games' as const, available: () => !labServerHere() ? LOCAL_ONLY : (!!state && state.phase !== 'lobby' && state.phase !== 'over') || { en: 'only while a game is going: start one first', tr: 'sadece oyun sürerken: önce bir oyun başlat' }, run: () => { let n = 0; const step = () => { if (!state || state.phase === 'over' || ++n > 80) return; send({ t: 'lab', op: 'skip' }); setTimeout(step, 350); }; step(); } },
    ],
  }));
  // GP2: the same "How to play" cards as every game (first time, and the "?" in the head).
  const how = tableHowTo(app, 'draw:howSeen', () => [
    { art: draw1Art, title: tx('how1'), line: tx('how1Line') },
    { art: draw2Art, title: tx('how2'), line: tx('how2Line') },
    { art: draw3Art, title: tx('how3'), line: tx('how3Line') },
  ]);
  return () => {
    hintWatch.disconnect();
    offLab();
    ref.destroy();
    how.destroy();
    setGameLive(false);
    close();
    for (const timer of [flusher, ticker, ping]) clearInterval(timer);
    link.stop();
    removeEventListener('pagehide', close);
    removeEventListener('langchange', onLang);
    removeEventListener('keydown', onKey);
  };
}
