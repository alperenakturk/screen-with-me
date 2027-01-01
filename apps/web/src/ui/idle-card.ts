/**
 * Card ROOM-IDLE (owner, 6 Dec 2026): everyone left a playing room; after a grace the server paused it where it was
 * (`PlaybackState.idle`). Whoever comes back finds that video paused with one clear "▶ Continue" in the frame; a press
 * plays it for everyone (and the server drops `idle`, so the card goes for all). Lazy: loaded only when a room is idle.
 * Card APP16: the same card says why somebody paused (`PlaybackState.hold`) or that a new video waits for a friend.
 */
import type { ClientMessage, Hold, Member, PlaybackState } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import './idle-card.css';

const TEXT = {
  en: {
    note: 'The room paused while everyone was away.',
    go: 'Continue',
    host: 'The host can continue it.',
    tea: '{name} is making tea.',
    door: '{name} is at the door.',
    minute: '{name} will be back in a minute.',
    teaMe: 'You are making tea.',
    doorMe: 'You are at the door.',
    minuteMe: 'You will be back in a minute.',
    friend: 'Starts when your friend is here.',
    on: 'Go on',
    back: 'I’m back',
    now: 'Start now',
  },
  tr: {
    note: 'Herkes uzaktayken oda durakladı.',
    go: 'Devam et',
    host: 'Yönetici devam ettirebilir.',
    tea: '{name} çay koyuyor.',
    door: '{name} kapıya bakıyor.',
    minute: '{name} bir dakikaya dönüyor.',
    teaMe: 'Çay koyuyorsun.',
    doorMe: 'Kapıya bakıyorsun.',
    minuteMe: 'Bir dakikaya dönüyorsun.',
    friend: 'Arkadaşın gelince başlar.',
    on: 'Devam et',
    back: 'Geldim',
    now: 'Şimdi başlat',
  },
};
const tx = (key: keyof typeof TEXT.en) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];

/** What the cards about a stopped or moved video know of the room (also ui/after-acts.ts). */
export interface CardRoom {
  /** The video's place. */
  wrap: HTMLElement;
  state: PlaybackState | null;
  me: string | null;
  members: readonly Member[];
  /** I may steer (not as a guest in a host-only room). */
  may: boolean;
  /** Something else than the room's video is in my frame. */
  away: boolean;
  /** On the film page itself. */
  shell: boolean;
  send(message: ClientMessage): void;
  /** A line in the chat's room activity. */
  log(text: () => string): void;
  clock: { now(): number };
  /** The room's clock when this was read. */
  now: number;
}

/** Card APP16: I gave the reason for this pause (by person: two people can have the same name). */
export function holdIsMine({ state, me, members }: CardRoom): boolean {
  const mine = members.find((m) => m.id === me);
  const hold = state?.hold;
  return !!hold && !!mine && (hold.pk ? hold.pk === mine.pk : hold.by === mine.name);
}
export const holdWords = ({ why, by }: Hold, mine: boolean): string => tx(mine && why !== 'friend' ? `${why}Me` : why).replace('{name}', by);
export const holdGo = (hold: Hold, mine: boolean): string => tx(hold.why === 'friend' ? 'now' : mine ? 'back' : 'on');

let card: HTMLElement | null = null;
let shownFor = '';

/** Shows (or hides) the card in the video's place; the answer: does it stand there now? */
export function show(room: CardRoom): boolean {
  const { state, may, send } = room;
  const hold = state?.hold;
  const on = !!state?.item && (!!state.idle || !!hold) && state.paused && state.item.media.kind !== 'page' && !room.away && !room.shell;
  const mine = holdIsMine(room);
  const what = `${hold?.why} ${hold?.by} ${mine} ${may}`;
  if (what !== shownFor) card?.remove();
  shownFor = what;
  if (!on) {
    card?.remove();
    card = null;
    return false;
  }
  if (card?.isConnected) return true;
  const button = may ? el('button', { type: 'button', id: 'frame-idle-btn', class: 'btn primary' }, `▶ ${hold ? holdGo(hold, mine) : tx('go')}`) : el('span', { class: 'muted' }, tx('host'));
  if (may)
    button.addEventListener('click', () => {
      send(hold ? { t: 'go' } : { t: 'play', position: state.position, at: room.clock.now() });
      (button as HTMLButtonElement).disabled = true;
    });
  card = el('div', { id: 'frame-idle', class: 'frame-idle', role: 'status' }, el('span', {}, hold ? holdWords(hold, mine) : tx('note')), button);
  room.wrap.append(card);
  return true;
}
