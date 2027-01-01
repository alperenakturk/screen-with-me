/**
 * Card FROM-APP (the phone app's cards APP16 and APP18): one line about the video right after somebody did something to
 * it. I paused and a friend is here: "Tell the others why" (tea, the door, 1 minute). Somebody moved the video: who and
 * where to, with "Undo" for everyone, for some seconds. On a film page, where no card of ours stands in the video's
 * place (ui/idle-card.ts), it also says the reason somebody gave. Lazy: loaded with the room's first pause or jump.
 */
import { JUMP_MS, jumpOf, type Jump } from '@swm/shared/jump';
import { HOLD_WHYS, isShortMedia, personOf, type HoldWhy, type Member, type PlaybackAction, type PlaybackState } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { formatTime } from '../media-info.ts';
import { load } from '../storage.ts';
import { intoOpenTab } from './ask-place.ts';
import { holdGo, holdIsMine, holdWords, type CardRoom } from './idle-card.ts';
import './after-acts.css';

const TEXT = {
  en: {
    why: 'Tell the others why',
    tea: 'Tea',
    door: 'The door',
    minute: '1 minute',
    jumped: '{name} jumped to {time}',
    jumpedMe: 'You jumped to {time}',
    undo: 'Undo',
    undoTitle: 'Back to {time} for everyone',
  },
  tr: {
    why: 'Nedenini söyle',
    tea: 'Çay',
    door: 'Kapı',
    minute: '1 dakika',
    jumped: '{name} {time} anına sardı',
    jumpedMe: '{time} anına sardın',
    undo: 'Geri al',
    undoTitle: 'Herkes için {time} anına dön',
  },
};
const tx = (key: keyof typeof TEXT.en) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];
const ICON: Record<HoldWhy, string> = { tea: '☕', door: '🚪', minute: '⏱' };

/** So long the question stands over a picture that somebody may have paused to look at. */
const WHY_MS = 20_000;

let jump: Jump | null = null;
let jumpEnds: ReturnType<typeof setTimeout> | undefined;
let asking = false;
let askEnds: ReturnType<typeof setTimeout> | undefined;
let box: HTMLElement | null = null;
/** The room as it was told last. */
let room: CardRoom;
/** What the line says now (the same again is not drawn again). */
let says = '';

function line(what: string, text: string, ...buttons: HTMLElement[]): HTMLElement {
  return el('div', { id: 'after-act', class: 'home-ask after-act', role: 'status', 'data-act': what }, el('span', {}, text), ...buttons);
}
function button(label: string, press: () => void, icon = '', title = ''): HTMLElement {
  const b = el('button', { type: 'button', class: 'btn small-btn', ...(title ? { title, 'aria-label': `${label}: ${title}` } : {}) }, ...(icon ? [el('span', { 'aria-hidden': 'true' }, `${icon} `)] : []), label);
  b.addEventListener('click', press);
  return b;
}

function draw(): void {
  const { state, me, may, send } = room;
  const hold = state?.hold;
  const notes = load('opt:actionNotice') !== '0';
  let next: [string, () => HTMLElement] | null = null;
  if (room.away) next = null;
  else if (jump && !jump.small && may && notes) {
    const { by, from, to } = jump;
    next = [`jump ${by.id} ${from} ${to}`, () => {
      const time = formatTime(from);
      // The short "Sam jumped to 5:00" on the video says the same.
      document.getElementById('action-notice')!.hidden = true;
      return line('jump', tx(by.id === me ? 'jumpedMe' : 'jumped').replace('{name}', by.name).replace('{time}', formatTime(to)), // The line goes when the room is back there (`jumpOf` knows the way back from a new jump).
        button(tx('undo'), () => send({ t: 'seek', position: from, at: room.clock.now() }), '↩', tx('undoTitle').replace('{time}', time)));
    }];
  } else if (hold && hold.why !== 'friend' && state.paused && (room.shell || state.item?.media.kind === 'page')) {
    const mine = holdIsMine(room);
    next = [`hold ${hold.why} ${hold.by} ${mine} ${may}`, () => line('hold', holdWords(hold, mine), ...(may ? [button(holdGo(hold, mine), () => send({ t: 'go' }), '▶')] : []))];
  } else if (asking && notes) {
    next = ['why', () => line('why', tx('why'), ...HOLD_WHYS.map((why) => button(tx(why), () => send({ t: 'hold', why }), ICON[why])))];
  }
  const key = next ? `${lang()} ${next[0]}` : '';
  if (key === says) return;
  says = key;
  box?.remove();
  document.getElementById('act-ask')?.remove();
  box = next?.[1]() ?? null;
  if (!box) return;
  room.wrap.append(box);
  intoOpenTab(box, 'act-ask');
}

const end = () => {
  clearTimeout(jumpEnds);
  jump = null;
  draw();
};
const stopAsking = () => {
  asking = false;
  draw();
};

/** The room's state changed (`was` → `room.state`) because of `by` (nobody: I have just come in). */
export function told(now: CardRoom, was: PlaybackState | null, action: PlaybackAction, by?: Member): void {
  room = now;
  const { state, me, may, members } = room;
  if (!state) return;
  const moved = was?.item?.id !== state.item?.id;
  const next = jumpOf({ playback: was, last: null }, { playback: state, last: { action, by: by ?? null } }, jump, room.now);
  // A reason is newer than the jump before it (on a film page both would stand in the same line).
  if (next !== undefined || moved || (action === 'pause' && state.hold)) {
    jump = next ?? null;
    clearTimeout(jumpEnds);
    if (jump) jumpEnds = setTimeout(end, JUMP_MS);
  }
  const { hold } = state;
  if (by && hold && hold.why !== 'friend' && (hold.why !== was?.hold?.why || hold.by !== was.hold.by)) {
    const mine = holdIsMine(room);
    room.log(() => holdWords(hold, mine));
  }
  const self = members.find((m) => m.id === me);
  if (!state.paused || state.hold || moved || !state.item) asking = false;
  else if (action === 'pause' && by?.id === me && may && self && !isShortMedia(state.item.media) && members.some((m) => !m.tv && personOf(m) !== personOf(self))) {
    asking = true;
    clearTimeout(askEnds);
    askEnds = setTimeout(stopAsking, WHY_MS);
  }
  draw();
}
