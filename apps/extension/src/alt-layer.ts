// Cards ALT1 + ALT2 (Alt 1 / Alt 2 builds only): our layer on the film page while the film plays in its own window /
// tab. The same look as the room's rail beside the video (`.fs-dock` in apps/web/src/room.css: a dark glass column
// on the right edge, 44 px buttons, the site's own line icons), trimmed to what the film's window needs:
//   ▶ / ❚❚ (the film's play state; pressing it plays / pauses the film, the room follows) · 🎯 Pick the video (today's
//   picker: "🎯 Sync this one" over every video) · voice (join, mic or hold-to-talk, deafen, leave) · 🏠 Show room
//   (brings the room's window / tab up, changes nothing) · ✕ Close film.
// No "Go to the film / Back to the room", no games, cameras, settings or queue. Voice is ONE connection, owned by the
// room tab: these buttons only send commands to it (through the background) and show its state.
// Inside a closed shadow root, so the film site's styles and scripts can't change it, and no state is written where
// the film site could read it; every text is set with textContent. Hidden while anything is in fullscreen (the film
// site's own fullscreen: nothing of ours over it, nothing broken when it ends). It fades while the film plays and
// the mouse rests, like the room's rail. Darker than the room's rail (0.9, not 0.66): a film site's page is often
// light, and white icons need the contrast there (first-look review).

import type { AltVoice, AltVoiceCommand } from '@swm/shared/shell';
import { icon, type IconName } from '../../web/src/ui/icons.ts';
import { t, type Key } from './i18n.ts';

export interface AltLayerActions {
  toggle: () => void;
  pick: (on: boolean) => void;
  voice: (cmd: AltVoiceCommand) => void;
  home: () => void;
  close: () => void;
}

const IDLE_MS = 2500;

let host: HTMLElement | null = null;
let els: {
  rail: HTMLElement;
  play: HTMLButtonElement;
  pick: HTMLButtonElement;
  voiceGroup: HTMLElement;
  join: HTMLButtonElement;
  mic: HTMLButtonElement;
  deaf: HTMLButtonElement;
  leave: HTMLButtonElement;
  note: HTMLElement;
  noteText: HTMLElement;
  cancel: HTMLButtonElement;
} | null = null;
let actions: AltLayerActions | null = null;
let paused = true;
let found = false;
let picking = false;
let voice: AltVoice = { available: false, active: false, mic: false, deaf: false, ptt: false, talking: false };
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let idle = false;
const cleanups: (() => void)[] = [];

const STYLE = `
  :host { all: initial; }
  .rail { position: fixed; right: 14px; top: 50%; transform: translateY(-50%); z-index: 2147483646; display: flex;
    flex-direction: column; gap: 10px; padding: 8px; color: #fff; background: rgb(12 14 22 / 0.9);
    -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); border: 1px solid rgb(255 255 255 / 0.12);
    border-radius: 18px; box-shadow: 0 10px 30px rgb(0 0 0 / 0.35); transition: opacity 0.3s;
    font: 14px/1.3 system-ui, -apple-system, 'Segoe UI', sans-serif; }
  .rail.idle:not(:hover, :focus-within) { opacity: 0; }
  .group { display: flex; flex-direction: column; gap: 4px; }
  .group[hidden], button[hidden], .note[hidden] { display: none; }
  .group + .group { padding-top: 10px; border-top: 1px solid rgb(255 255 255 / 0.14); }
  button { all: unset; box-sizing: border-box; display: grid; place-items: center; width: 44px; height: 44px;
    border-radius: 12px; color: #fff; cursor: pointer; font: 20px/1 system-ui, sans-serif; transition: background 0.15s; }
  button:hover:not(:disabled), button.on { background: rgb(255 255 255 / 0.16); }
  button.on { box-shadow: inset 0 0 0 1.5px #8b6cff; }
  button.off { background: #d93a3a; }
  button.talking { background: #1f9e6a; }
  button:disabled { opacity: 0.35; cursor: default; }
  button:focus-visible { outline: 2px solid #ffd166; outline-offset: 2px; }
  svg { width: 22px; height: 22px; }
  .note { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 2147483646; display: flex;
    align-items: center; gap: 10px; max-width: calc(100vw - 120px); padding: 8px 8px 8px 14px; border-radius: 14px;
    color: #fff; background: rgb(12 14 22 / 0.82); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    border: 1px solid rgb(255 255 255 / 0.12); box-shadow: 0 10px 30px rgb(0 0 0 / 0.35);
    font: 14px/1.3 system-ui, -apple-system, 'Segoe UI', sans-serif; }
  .note button { width: auto; height: auto; min-height: 32px; padding: 0 14px; border-radius: 999px; font: 600 14px/1 system-ui, sans-serif;
    background: #8b6cff; }
  .note button:hover { background: #9f86ff; }
`;

function button(key: string, label: Key, onClick: () => void, iconName?: IconName, text?: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.alt = key;
  if (iconName) b.append(icon(iconName));
  else b.textContent = text ?? '';
  setLabel(b, label);
  b.addEventListener('click', onClick);
  return b;
}

function setLabel(b: HTMLButtonElement, label: Key): void {
  b.title = t(label).replace(/^\S+\s/u, (m) => (/\p{L}/u.test(m) ? m : ''));
  b.setAttribute('aria-label', b.title);
}

function setIconOf(b: HTMLButtonElement, name: IconName): void {
  const old = b.querySelector('svg');
  if (old?.classList.contains(`ico-${name}`)) return;
  const next = icon(name);
  if (old) old.replaceWith(next);
  else b.prepend(next);
}

export function showAltLayer(room: string, act: AltLayerActions): void {
  removeAltLayer();
  actions = act;
  host = document.createElement('div');
  host.setAttribute('data-swm-alt-layer', '');
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = STYLE;
  const rail = document.createElement('div');
  rail.className = 'rail';
  rail.setAttribute('role', 'toolbar');
  rail.setAttribute('aria-label', room ? `Seatlit · ${room}` : 'Seatlit');
  rail.setAttribute('aria-orientation', 'vertical');

  const play = button('play', 'altPlay', () => actions?.toggle(), 'play');
  const pick = button('pick', 'altPick', () => actions?.pick(!picking), undefined, '🎯');
  const filmGroup = group(play, pick);

  const join = button('join', 'altJoinVoice', () => actions?.voice('join'), 'mic');
  const mic = button('mic', 'altMute', () => {
    if (!voice.ptt) actions?.voice('mic');
  }, 'mic');
  // Push-to-talk: held down to talk (like the room's own 🎙 with push-to-talk on).
  mic.addEventListener('pointerdown', (event) => {
    if (!voice.ptt) return;
    mic.setPointerCapture(event.pointerId);
    actions?.voice('talk-on');
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    mic.addEventListener(type, () => {
      if (voice.ptt && voice.talking) actions?.voice('talk-off');
    });
  }
  const deaf = button('deaf', 'altDeafen', () => actions?.voice('deaf'), 'headphones');
  const leave = button('leave', 'altLeaveVoice', () => actions?.voice('leave'), 'leave');
  const voiceGroup = group(join, mic, deaf, leave);

  const home = button('home', 'altShowRoom', () => actions?.home(), undefined, '🏠');
  const close = button('close', 'altCloseFilm', () => actions?.close(), undefined, '✕');
  rail.append(filmGroup, voiceGroup, group(home, close));

  const note = document.createElement('div');
  note.className = 'note';
  note.setAttribute('role', 'status');
  const noteText = document.createElement('span');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.dataset.alt = 'pick-cancel';
  cancel.textContent = t('altPickCancel');
  cancel.addEventListener('click', () => actions?.pick(false));
  note.append(noteText, cancel);

  root.append(style, rail, note);
  (document.body ?? document.documentElement).append(host);
  els = { rail, play, pick, voiceGroup, join, mic, deaf, leave, note, noteText, cancel };

  // Like the room's rail: shown on a mouse move, gone while the film plays and the mouse rests.
  const wake = () => {
    idle = false;
    if (idleTimer !== null) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      idle = true;
      render();
    }, IDLE_MS);
    render();
  };
  const onFullscreen = () => {
    if (host) host.style.display = document.fullscreenElement ? 'none' : '';
  };
  addEventListener('pointermove', wake, { capture: true, passive: true });
  addEventListener('keydown', wake, { capture: true, passive: true });
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener('webkitfullscreenchange', onFullscreen);
  cleanups.push(
    () => removeEventListener('pointermove', wake, { capture: true }),
    () => removeEventListener('keydown', wake, { capture: true }),
    () => document.removeEventListener('fullscreenchange', onFullscreen),
    () => document.removeEventListener('webkitfullscreenchange', onFullscreen),
  );
  onFullscreen();
  wake();
}

function group(...buttons: HTMLElement[]): HTMLElement {
  const g = document.createElement('div');
  g.className = 'group';
  g.append(...buttons);
  return g;
}

function render(): void {
  if (!els || !host) return;
  // The film site may rebuild its body (a single-page site): put us back.
  if (!host.isConnected) (document.body ?? document.documentElement).append(host);
  const { rail, play, pick, voiceGroup, join, mic, deaf, leave, note, noteText, cancel } = els;
  rail.classList.toggle('idle', idle && found && !paused && !picking);
  play.disabled = !found;
  setIconOf(play, paused ? 'play' : 'pause');
  setLabel(play, !found ? 'altSearching' : paused ? 'altPlay' : 'altPause');
  pick.classList.toggle('on', picking);
  pick.setAttribute('aria-pressed', String(picking));

  voiceGroup.hidden = !voice.available;
  join.hidden = voice.active;
  for (const b of [mic, deaf, leave]) b.hidden = !voice.active;
  const micOn = voice.ptt ? voice.talking : voice.mic;
  setIconOf(mic, micOn ? 'mic' : 'mic-off');
  setLabel(mic, voice.ptt ? 'altHoldToTalk' : voice.mic ? 'altMute' : 'altUnmute');
  mic.classList.toggle('off', !voice.ptt && !voice.mic);
  mic.classList.toggle('talking', voice.ptt && voice.talking);
  mic.setAttribute('aria-pressed', String(voice.ptt ? voice.talking : !voice.mic));
  setIconOf(deaf, voice.deaf ? 'headphones-off' : 'headphones');
  setLabel(deaf, voice.deaf ? 'altUndeafen' : 'altDeafen');
  deaf.classList.toggle('off', voice.deaf);
  deaf.setAttribute('aria-pressed', String(voice.deaf));

  // The top note: picking ("press Sync this one" + Cancel), else while no video is found yet.
  note.hidden = !picking && found;
  cancel.hidden = !picking;
  noteText.textContent = picking ? t('altPickHint') : t('altSearching');
}

export function setAltLayerStatus(isPaused: boolean): void {
  paused = isPaused;
  found = true;
  render();
}

export function setAltLayerVoice(next: AltVoice): void {
  voice = next;
  render();
}

export function setAltLayerPicking(on: boolean): void {
  picking = on;
  render();
}

export function removeAltLayer(): void {
  for (const off of cleanups.splice(0)) off();
  if (idleTimer !== null) clearTimeout(idleTimer);
  idleTimer = null;
  host?.remove();
  host = null;
  els = null;
  actions = null;
  found = false;
  picking = false;
  idle = false;
}
