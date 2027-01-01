// Card APP31: a held hand on the site (the phone app has it since APP20). In a room of exactly two, a finger or the mouse
// that rests on the other one's face holds their hand: they see a ring of light on my face and are told once; when both
// hold, both rings beat on the room's clock (`shared/hand.ts`, the app's own rules; the server passes it on and keeps
// nothing). A short press opens the face's menu as before. A lazy chunk. Test Lab: `hand.*`.
import './hand.css';
import { AGAIN_MS, BEAT_MS, GONE_MS, handOf, heldOf, untilBeat } from '@swm/shared/hand';
import { personOf, type Member, type ServerMessage } from '@swm/shared/protocol';
import type { LabHooks } from '../debug-lab.ts';
import { isPhone } from '../device.ts';
import { lang } from '../i18n.ts';
import type { BothRoom } from './both.ts';
import { flashHint } from './hint.ts';

const TEXT = {
  en: { felt: '{name} is holding your hand. Press and hold their picture too.' },
  tr: { felt: '{name} elini tutuyor. Sen de onun resmine basılı tut.' },
};

type HandRoom = Pick<BothRoom, 'send' | 'me' | 'members' | 'now' | 'blocked'>;

/** A press this long is a hold; a shorter one is a press on the face. */
const HOLD_MS = 350;
/** Told again only after so long without a hand. */
const QUIET_MS = 60_000;

let room: HandRoom;
/** Whose face I hold. */
let mine: string | null = null;
/** Who holds my hand, and until when that is true without another word. */
let theirs: string | null = null;
let gone = 0;
let told = -Infinity;
let watch: MutationObserver | null = null;

const people = (): Member[] => {
  const seen = new Set<string>();
  const me = room.members().find((m) => m.id === room.me());
  return [...(me ? [me] : []), ...room.members()].filter((m) => !m.tv && !seen.has(personOf(m)) && !!seen.add(personOf(m)));
};
const other = () => handOf(people(), room.me(), room.blocked);
const faceOf = (id: string) => document.querySelector<HTMLElement>(`#voice-people .voice-face[data-voice-id="${CSS.escape(id)}"]`);

/** The faces are drawn anew at every change in the room: the ring goes on again. */
function paint(): void {
  for (const face of document.querySelectorAll<HTMLElement>('#voice-people [data-hand]')) delete face.dataset.hand;
  const held = heldOf(mine !== null, theirs !== null);
  const id = theirs ?? mine;
  const box = document.getElementById('voice-people');
  if (held === 'none' || !id || !box) {
    watch?.disconnect();
    watch = null;
    return;
  }
  for (const face of held === 'both' ? [faceOf(id), faceOf(room.me() ?? '')] : [faceOf(id)]) {
    if (!face) continue;
    face.dataset.hand = held;
    face.style.setProperty('--beat-at', String(untilBeat(room.now()) - BEAT_MS) + 'ms');
  }
  if (!watch) (watch = new MutationObserver(paint)).observe(box, { childList: true });
}

/** Said once, under their face; beside the two faces where there is room for it, so it hides no name and no button. */
function tell(face: HTMLElement, name: string): void {
  flashHint(face, TEXT[lang() === 'tr' ? 'tr' : 'en'].felt.replace('{name}', () => name), 5000, true);
  const bubble = document.querySelector<HTMLElement>('.hint-bubble');
  const card = face.closest('.together-card')?.getBoundingClientRect();
  const last = [...document.querySelectorAll('#voice-people .together-person')].at(-1)?.getBoundingClientRect();
  if (!bubble || !card || !last || card.right - last.right < 150 || isPhone()) return;
  bubble.style.maxWidth = `${card.right - last.right - 16}px`;
  bubble.style.left = `${last.right + 8}px`;
  bubble.style.top = `${Math.max(card.top + 5, face.getBoundingClientRect().top - 6)}px`;
}

/** Their word came: they hold my hand, or let go. */
export function handCame(message: Extract<ServerMessage, { t: 'touch' }>, ctx: HandRoom): void {
  room = ctx;
  clearTimeout(gone);
  const who = room.members().find((m) => m.id === message.by);
  if (!message.on || !who) {
    theirs = null;
    return paint();
  }
  gone = window.setTimeout(() => {
    theirs = null;
    paint();
  }, GONE_MS);
  const first = theirs === null;
  theirs = message.by;
  paint();
  const face = faceOf(message.by);
  if (first && mine === null && performance.now() - told > QUIET_MS && face?.getClientRects().length) tell(face, who.name);
  told = performance.now();
}

/** Listens to the faces above the chat: the pointer, or Space / Enter on one. */
export function startHands(ctx: HandRoom): void {
  room = ctx;
  const faces = document.getElementById('voice-people');
  faces?.addEventListener('pointerdown', (event) => event.button === 0 && press(event));
  faces?.addEventListener('keydown', (event) => !event.repeat && (event.key === ' ' || event.key === 'Enter') && press(event));
}

/** A press on a face: held long enough it is a hand. */
function press(event: Event): void {
  const id = (event.target as Element).closest<HTMLElement>('.together-person')?.querySelector<HTMLElement>('[data-voice-id]')?.dataset.voiceId;
  if (!id || mine !== null || id !== other()) return;
  let again = 0;
  const start = window.setTimeout(() => {
    mine = id;
    room.send({ t: 'touch', on: true });
    // Somebody else came in, or they went away: there is nobody to hold any more.
    again = window.setInterval(() => (other() === id ? room.send({ t: 'touch', on: true }) : end()), AGAIN_MS);
    paint();
  }, HOLD_MS);
  /** The click a long press ends in is no press on the face; a finger that rests opens no picture menu. */
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const noMenu = (e: Event) => e.preventDefault();
  const ends = ['pointerup', 'pointercancel', 'keyup', 'blur'] as const;
  function end(event?: Event): void {
    // Only the window losing the focus; the box somebody was writing in loses it with every press on a face.
    if (event?.type === 'blur' && event.target !== window) return;
    clearTimeout(start);
    clearInterval(again);
    for (const type of ends) removeEventListener(type, end, true);
    removeEventListener('contextmenu', noMenu, true);
    if (mine === null) return;
    mine = null;
    room.send({ t: 'touch', on: false });
    paint();
    addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', swallow, true), 80);
  }
  for (const type of ends) addEventListener(type, end, true);
  addEventListener('contextmenu', noMenu, true);
}

/** Test Lab: what is held now, and a hand held for a moment, as the other one's phone would. */
export function handLab(ctx: HandRoom): LabHooks {
  return {
    commands: [
      { id: 'hand.state', tab: 'status', run: () => { room = ctx; return JSON.stringify({ held: heldOf(mine !== null, theirs !== null), canHold: other(), rings: [...document.querySelectorAll<HTMLElement>('#voice-people [data-hand]')].map((f) => f.dataset.hand) }); } },
      {
        id: 'hand.show',
        tab: 'screen',
        available: () => { room = ctx; return other() !== null || { en: 'there have to be exactly two people here', tr: 'odada tam iki kişi olmalı' }; },
        run: () => { told = -Infinity; handCame({ t: 'touch', by: other()!, on: true }, ctx); },
        undo: () => { if (theirs) handCame({ t: 'touch', by: theirs, on: false }, ctx); },
      },
    ],
  };
}
