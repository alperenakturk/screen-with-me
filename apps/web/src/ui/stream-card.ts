// Card STREAM-CARD (owner's pick A, 6 Dec 2026; `docs/internal/design/stream-card.md`): the stream's own row under the
// voice buttons. Line one: LIVE · who · what · viewers; line two: Watch, or the stream's own volume + Stop watching (+ ⋯
// with the host's "Stop stream for everyone"), or for my own stream the quality and End stream. A phone gets one line.
// A lazy chunk (loaded with `live-engine.ts`): the room page has no room for it. `live.ts` owns the stream; this file
// draws the card and owns the stream's sound (`#live-video`'s volume and mute, remembered as `opt:liveVolume`).
import type { LiveKind } from '@swm/shared/protocol';
import type { LiveQuality } from '@swm/shared/live-p2p';
import { el } from '../dom.ts';
import { lang, t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { debugHooks } from '../debug-lab.ts';
import { isDeaf } from './deafen.ts';
import { icon } from './icons.ts';
import './stream-card.css';

const TEXT = {
  en: {
    live: 'LIVE',
    you: 'You',
    screen: 'Screen',
    camera: 'Camera',
    watching: '{n}/{max} watching',
    watch: 'Watch stream',
    unwatch: 'Stop watching',
    volume: 'Stream volume',
    mute: 'Mute stream',
    unmute: 'Unmute stream',
    noSound: 'This stream has no sound',
    deaf: "You've turned all sound off (🎧)",
    more: 'More',
    kill: 'Stop stream for everyone',
    end: 'End stream',
    endShort: 'End',
    showSelf: 'Show my stream',
    soundOn: 'sound on',
    soundOff: 'no sound',
    quality: 'Quality',
    smooth: 'Smooth',
    sharp: 'Sharp text',
    smoothLong: 'Smooth (games, motion)',
    sharpLong: 'Sharp text (slides, sites)',
    card: 'Stream',
    full: 'Full: {n}/{max} already watching',
  },
  tr: {
    live: 'CANLI',
    you: 'Sen',
    screen: 'Ekran',
    camera: 'Kamera',
    watching: '{n}/{max} izliyor',
    watch: 'Yayını izle',
    unwatch: 'İzlemeyi bırak',
    volume: 'Yayının sesi',
    mute: 'Yayının sesini kapat',
    unmute: 'Yayının sesini aç',
    noSound: 'Bu yayında ses yok',
    deaf: 'Tüm sesleri kapattın (🎧)',
    more: 'Daha fazla',
    kill: 'Yayını herkes için durdur',
    end: 'Yayını bitir',
    endShort: 'Bitir',
    showSelf: 'Yayınımı göster',
    soundOn: 'ses açık',
    soundOff: 'ses yok',
    quality: 'Kalite',
    smooth: 'Akıcı',
    sharp: 'Net yazı',
    smoothLong: 'Akıcı (oyun, hareket)',
    sharpLong: 'Net yazı (slayt, site)',
    card: 'Yayın',
    full: 'Dolu: {n}/{max} kişi izliyor',
  },
};
type Key = keyof typeof TEXT.en;
const tx = (key: Key, vars: Record<string, string | number> = {}): string =>
  TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

/** What `live.ts` knows about the stream right now. */
export interface CardState {
  /** Shown at all (the room allows streams and someone streams). */
  shown: boolean;
  name: string;
  kind: LiveKind;
  mine: boolean;
  watching: boolean;
  viewers: number;
  max: number;
  /** I am the host and someone else streams: "Stop stream for everyone" in ⋯. */
  canKill: boolean;
  selfHidden: boolean;
  quality: LiveQuality;
  /** The stream I watch (or send) carries sound; null = not known yet (not watching). */
  sound: boolean | null;
  /** The full sentence for the line's title ("Sam is sharing their screen"). */
  sentence: string;
  /** The viewers' limit explained (the count's title). */
  limitTitle: string;
}

export interface CardActions {
  watch(button: HTMLElement): void;
  stop(): void;
  kill(): void;
  showSelf(): void;
  quality(next: LiveQuality): void;
}

type Shape = [string, Record<string, string | number>];
const NS = 'http://www.w3.org/2000/svg';
/** Icons only this card uses (kept out of `icons.ts`, which is in the room's own download). */
const SHAPES: Record<'eye' | 'eye-off' | 'stop' | 'more', Shape[]> = {
  eye: [['path', { d: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z' }], ['circle', { cx: 12, cy: 12, r: 3 }]],
  'eye-off': [['path', { d: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z' }], ['line', { x1: 3, y1: 3, x2: 21, y2: 21 }]],
  stop: [['rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor' }]],
  more: [['circle', { cx: 5.5, cy: 12, r: 1.3, fill: 'currentColor' }], ['circle', { cx: 12, cy: 12, r: 1.3, fill: 'currentColor' }], ['circle', { cx: 18.5, cy: 12, r: 1.3, fill: 'currentColor' }]],
};
function draw(name: keyof typeof SHAPES): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: `ico ico-${name}`, 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) svg.setAttribute(k, v);
  for (const [tag, attrs] of SHAPES[name]) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
  }
  return svg;
}
/** An icon and a label that CSS may hide (the button keeps its name as `aria-label`). */
const setFace = (button: HTMLElement, svg: SVGSVGElement, label: string, text = label) => {
  button.replaceChildren(svg, el('span', { class: 'sc-label' }, text));
  button.setAttribute('aria-label', label);
  button.title = label;
};

/** The stream's own sound: a level 0–100 and a mute, remembered in this browser ("70" or "70m"). */
const KEY = 'opt:liveVolume';
function readSound(): { level: number; muted: boolean } {
  const raw = load(KEY) ?? '';
  const level = Number.parseInt(raw, 10);
  return { level: Number.isFinite(level) ? Math.min(100, Math.max(0, level)) : 100, muted: raw.endsWith('m') };
}

export function createStreamCard(anchor: Element, video: HTMLVideoElement, actions: CardActions) {
  let sound = readSound();
  let state: CardState | null = null;
  const storeSound = () => save(KEY, `${sound.level}${sound.muted ? 'm' : ''}`);

  const badge = el('span', { class: 'sc-live' }, el('i', { 'aria-hidden': 'true' }), '');
  const name = el('b', { class: 'sc-name' });
  const what = el('span', { class: 'sc-what' });
  const countNum = el('span', {});
  const countWord = el('span', { class: 'sc-count-word' });
  const count = el('span', { id: 'live-limit', class: 'sc-count' }, draw('eye'), countNum, countWord);
  const line = el('div', { id: 'live-status', class: 'sc-line' }, badge, name, what, count);

  const watch = el('button', { id: 'live-watch', type: 'button', class: 'btn sc-btn sc-watch' });
  const mute = el('button', { type: 'button', class: 'btn sc-btn sc-icon sc-mute' });
  const slider = el('input', { type: 'range', class: 'sc-slider', min: '0', max: '100', step: '5' });
  const soundBox = el('div', { class: 'sc-sound' }, mute, slider);
  const preview = el('button', { id: 'live-preview', type: 'button', class: 'btn sc-btn sc-preview' });
  const motion = el('option', { value: 'motion' });
  const text = el('option', { value: 'text' });
  const qualitySelect = el('select', { id: 'live-quality', class: 'sc-select' }, motion, text);
  const qualityRow = el('label', { id: 'live-quality-row', class: 'sc-quality' }, qualitySelect);
  const stop = el('button', { id: 'live-stop', type: 'button', class: 'btn sc-btn sc-end' });
  const kill = el('button', { id: 'live-kill', type: 'button', class: 'sc-menu-item', role: 'menuitem' });
  const menu = el('div', { class: 'sc-menu', role: 'menu', hidden: '' }, kill);
  const moreButton = el('button', { type: 'button', class: 'btn sc-btn sc-icon sc-more', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, draw('more'));
  const more = el('div', { class: 'sc-more-wrap' }, moreButton, menu);
  const controls = el('div', { class: 'sc-controls' }, watch, soundBox, preview, qualityRow, stop, more);
  const card = el('section', { id: 'stream-card', class: 'stream-card', hidden: '' }, line, controls);
  anchor.after(card);

  // The same mute on the stream itself (its window / frame bar), bound to the same state.
  const floatMute = el('button', { id: 'live-mute', type: 'button', class: 'icon-btn live-mute' });
  const bar = video.ownerDocument.querySelector('#live-window .live-bar');
  bar?.querySelector('#live-pop, #live-mode')?.before(floatMute);

  const setMenu = (open: boolean) => {
    menu.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
  };
  moreButton.addEventListener('click', () => setMenu(menu.hidden === true));
  document.addEventListener('pointerdown', (event) => {
    if (!menu.hidden && !more.contains(event.target as Node)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) setMenu(false);
  });
  kill.addEventListener('click', () => {
    setMenu(false);
    actions.kill();
  });
  watch.addEventListener('click', () => actions.watch(watch));
  stop.addEventListener('click', () => actions.stop());
  preview.addEventListener('click', () => actions.showSelf());
  qualitySelect.addEventListener('change', () => actions.quality(qualitySelect.value === 'text' ? 'text' : 'motion'));

  const toggleMute = () => {
    if (sound.muted || sound.level === 0) sound = { level: Math.max(sound.level, 10), muted: false };
    else sound = { ...sound, muted: true };
    storeSound();
    render();
  };
  mute.addEventListener('click', toggleMute);
  floatMute.addEventListener('click', toggleMute);
  slider.addEventListener('input', () => {
    sound = { level: Number(slider.value), muted: false };
    storeSound();
    render();
  });
  addEventListener('deafchange', () => render());

  /** Applies the sound to `#live-video`: my own preview is always silent, 🎧 silences everything. */
  function applySound(): void {
    const mine = !!state?.mine;
    video.volume = sound.level / 100;
    video.muted = mine || isDeaf() || sound.muted || sound.level === 0;
  }

  function render(next: CardState | null = state): void {
    state = next;
    applySound();
    const s = state;
    card.hidden = !s?.shown;
    if (!s?.shown) {
      // Nothing of a stream stays pressable: the rail's stream button (`voice.ts` pressLive) reads these.
      setMenu(false);
      for (const part of [floatMute, watch, stop, preview, qualityRow, more]) part.hidden = true;
      return;
    }
    badge.lastChild!.textContent = tx('live');
    name.textContent = s.mine ? tx('you') : s.name;
    const soundNote = s.mine && s.kind === 'screen' && s.sound !== null ? ` · ${tx(s.sound ? 'soundOn' : 'soundOff')}` : '';
    what.textContent = `${tx(s.kind === 'camera' ? 'camera' : 'screen')}${soundNote}`;
    line.title = s.sentence;
    countNum.textContent = `${s.viewers}/${s.max}`;
    countWord.textContent = ` ${tx('watching', { n: s.viewers, max: s.max }).replace(`${s.viewers}/${s.max} `, '')}`;
    count.title = `${tx('watching', { n: s.viewers, max: s.max })} · ${s.limitTitle}`;
    const full = s.viewers >= s.max;
    count.classList.toggle('full', full);
    count.classList.toggle('near', !full && s.max - s.viewers === 1);

    // Watch / Stop watching (one button, as the rail's stream button presses it).
    watch.hidden = s.mine;
    if (s.watching) setFace(watch, draw('eye-off'), tx('unwatch'));
    else setFace(watch, icon('play'), tx('watch'));
    watch.classList.toggle('primary', !s.watching);
    watch.classList.toggle('sc-wide', !s.watching);
    watch.classList.toggle('is-full', !s.watching && full);
    if (!s.watching && full) watch.title = tx('full', { n: s.viewers, max: s.max });

    // The stream's own sound: only while I watch someone else's stream.
    soundBox.hidden = s.mine || !s.watching;
    const noSound = s.sound === false;
    const deaf = isDeaf();
    const silent = noSound || deaf || sound.muted || sound.level === 0;
    const label = noSound ? tx('noSound') : deaf ? tx('deaf') : tx(silent ? 'unmute' : 'mute');
    for (const button of [mute, floatMute]) {
      button.replaceChildren(icon(silent ? 'volume-off' : 'volume'));
      button.disabled = noSound || deaf;
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(silent));
    }
    floatMute.hidden = s.mine || !s.watching;
    slider.value = String(silent ? 0 : sound.level);
    slider.disabled = noSound || deaf;
    slider.title = noSound ? tx('noSound') : deaf ? tx('deaf') : tx('volume');
    slider.setAttribute('aria-label', tx('volume'));
    soundBox.classList.toggle('off', noSound || deaf);

    // My own stream: the quality (a screen), show my preview again, End stream.
    preview.hidden = !s.mine || !s.selfHidden;
    setFace(preview, draw('eye'), tx('showSelf'));
    qualityRow.hidden = !(s.mine && s.kind === 'screen');
    qualityRow.title = tx('quality');
    qualitySelect.setAttribute('aria-label', tx('quality'));
    qualitySelect.value = s.quality;
    motion.textContent = tx('smooth');
    motion.title = tx('smoothLong');
    text.textContent = tx('sharp');
    text.title = tx('sharpLong');
    stop.hidden = !s.mine;
    setFace(stop, draw('stop'), tx('end'), tx('end'));
    stop.dataset.short = tx('endShort');

    more.hidden = !s.canKill || s.mine;
    if (more.hidden) setMenu(false);
    moreButton.title = tx('more');
    moreButton.setAttribute('aria-label', tx('more'));
    kill.hidden = !s.canKill || s.mine;
    kill.replaceChildren(draw('stop'), el('span', {}, tx('kill')));
    card.setAttribute('aria-label', tx('card'));
    card.classList.toggle('mine', s.mine);
    card.classList.toggle('watching', s.watching);
  }

  // 🐞 Test Lab `stream.card`: the card's state and layout; `volume:<0-100>`, `mute`, `menu` act like a press.
  debugHooks.register('stream-card', () => ({
    commands: [
      {
        id: 'stream.card',
        title: { en: 'Stream card: state and sound', tr: 'Yayın kartı: durum ve ses' },
        help: {
          en: 'Reads the card (idle / offered / watching / mine, full, sound, 🎧, volume, cut parts). Arg: volume:40, mute, menu or show:offered|watching|mine|full|nosound|host.',
          tr: 'Kartı okur (boşta / izlenebilir / izliyor / benim, dolu, ses, 🎧, ses düzeyi, kesilen parça). Ek: volume:40, mute, menu ya da show:offered|watching|mine|full|nosound|host.',
        },
        tab: 'video',
        run: (arg?: string) => {
          // `show:<offered|watching|mine|full|nosound|host>`: draws the card in that state with a made-up stream (for the
          // first-look shots and a hand check; the room's next real change draws it back).
          if (arg?.startsWith('show:')) {
            const kind = arg.slice(5);
            const mine = kind === 'mine';
            const watching = kind === 'watching' || kind === 'nosound';
            render({
              shown: true,
              name: 'Sam',
              kind: 'screen',
              mine,
              watching,
              viewers: kind === 'full' ? 4 : watching ? 2 : 1,
              max: 4,
              canKill: !mine,
              selfHidden: false,
              quality: 'motion',
              sound: kind === 'nosound' ? false : mine || watching ? true : null,
              sentence: 'Sam is sharing their screen',
              limitTitle: '',
            });
          } else if (arg === 'mute') mute.click();
          else if (arg === 'menu') moreButton.click();
          else if (arg?.startsWith('volume:')) {
            slider.value = arg.slice(7);
            slider.dispatchEvent(new Event('input'));
          }
          const s = state;
          const box = card.getBoundingClientRect();
          const parts = [...card.querySelectorAll<HTMLElement>('.sc-line > *, .sc-controls > *:not([hidden])')].filter((e) => e.offsetParent);
          const cut = parts.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > box.right + 1).map((e) => e.id || e.className);
          return JSON.stringify({
            shown: !card.hidden,
            state: !s?.shown ? 'idle' : s.mine ? 'mine' : s.watching ? 'watching' : 'offered',
            full: !!s && s.viewers >= s.max,
            sound: s?.sound ?? null,
            deaf: isDeaf(),
            volume: sound.level,
            muted: sound.muted,
            video: { volume: video.volume, muted: video.muted },
            muteDisabled: mute.disabled,
            kill: !kill.hidden,
            height: Math.round(box.height),
            cut,
          });
        },
      },
    ],
  }));

  return { render, watch, element: card };
}
