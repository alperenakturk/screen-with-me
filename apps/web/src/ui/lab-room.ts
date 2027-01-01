/**
 * Room lab commands kept out of the room's chunk (the room's JS budget, card ROOM-IDLE): registered by the lab
 * (ui/test-lab.ts) under the room's hook names, they read the room through `debugRoom().lab` and the page.
 *
 * - `rail.speed` (card UI2, moved here unchanged): the room's rate, the ready speeds and ± steps this video allows, the
 *   speed picker and ⋯ menu, the rail's pin.
 * - `join.links` (card P-LEGAL-A / LEGAL2, moved here unchanged): the join card's privacy / terms line, visible under
 *   the name field (KVKK art. 10: the notice one click away where the name is typed): shown, under the name, its links,
 *   its size.
 * - `room.idle` (card ROOM-IDLE): the room pauses as if everyone had left (`{t:'lab', op:'idle-now'}`, a lab server
 *   only), then writes whether the room is paused and marked idle and whether "▶ Continue" shows. `past`: the playing
 *   room's place moves 12 hours on (`idle-past`): the room must move on or empty by itself. `fast`: this room pauses
 *   itself 3 s after the last person leaves (for leaving and coming back by hand).
 * - `room.hold` (card APP16): a pause with a reason (`tea`, `door`, `minute`), `go` (3-2-1 with two or more) or
 *   `expect` (the next video I choose waits for a friend), as a phone sends them, then what the frame says about it.
 * - `party.lights` (card PARTY1): what the party lights do on this screen; `on` / `off` presses the room's switch first,
 *   where a person finds it (⋯ More, a phone's 😀 sheet).
 */
import { fitRate, HOLD_WHYS, type HoldWhy, PRESET_RATES, stepRateFor } from '@swm/shared/protocol';
import { debugRoom, labFail } from '../debug-lab.ts';
import { loadChunk } from './lazy.ts';

export function railSpeed(): string {
  const state = debugRoom()?.lab?.state() ?? null;
  const media = state?.item?.media;
  const menu = document.getElementById('dock-more-pop');
  let pin: string | null = null;
  try {
    pin = localStorage.getItem('opt:railAuto');
  } catch {
    /* private mode */
  }
  return JSON.stringify({
    rate: state?.rate ?? null,
    kind: media?.kind ?? null,
    ready: PRESET_RATES.map((r) => fitRate(media, r)),
    up: stepRateFor(media, state?.rate ?? 1, 1),
    down: stepRateFor(media, state?.rate ?? 1, -1),
    pickerOpen: !document.getElementById('dock-more-picker')?.hidden,
    menuHeight: menu && !menu.hidden ? Math.round(menu.getBoundingClientRect().height) : null,
    railPin: pin === '1' ? 'off (waits for the edge)' : 'on (fixed)',
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function roomIdle(arg?: string): Promise<string> {
  const room = debugRoom()?.lab;
  if (!room) throw labFail({ en: 'not in a room', tr: 'odada değilsin' });
  const word = arg?.trim() ?? '';
  if (word === 'fast') {
    room.labOp('idle-fast');
    return 'this room pauses itself 3 s after the last person leaves';
  }
  const before = room.state();
  if (!before?.item) throw labFail({ en: 'nothing plays in the room', tr: 'odada bir şey oynamıyor' });
  room.labOp(word === 'past' ? 'idle-past' : 'idle-now');
  let state = room.state();
  for (let i = 0; i < 60; i++) {
    await sleep(150);
    state = room.state();
    const done = word === 'past' ? state?.item?.id !== before.item.id : !!state?.idle;
    if (done) break;
  }
  const card = document.getElementById('frame-idle');
  return JSON.stringify({
    item: state?.item?.id ?? null,
    movedOn: state?.item?.id !== before.item.id,
    paused: state?.paused ?? null,
    idle: !!state?.idle,
    position: state ? Math.round(state.position) : null,
    continue: !!card && card.getClientRects().length > 0,
  });
}

export async function roomHold(arg?: string): Promise<string> {
  const room = debugRoom()?.lab;
  if (!room) throw labFail({ en: 'not in a room', tr: 'odada değilsin' });
  const word = arg?.trim() || 'tea';
  const why = (HOLD_WHYS as readonly string[]).includes(word) ? (word as HoldWhy) : null;
  if (word === 'expect') {
    room.hold({ t: 'expect' });
    return 'the next video chosen in this room waits for a friend (alone in the room, for 30 minutes)';
  }
  const before = room.state();
  if (!before?.item) throw labFail({ en: 'nothing plays in the room', tr: 'odada bir şey oynamıyor' });
  if (!why && word !== 'go') throw labFail({ en: 'one of: tea, door, minute, go, expect', tr: 'şunlardan biri: tea, door, minute, go, expect' });
  room.hold(why ? { t: 'hold', why } : { t: 'go' });
  let state = before;
  for (let i = 0; i < 30 && (why ? state.hold?.why !== why : state.paused); i++) {
    await sleep(100);
    state = room.state() ?? state;
  }
  await sleep(200);
  const card = document.getElementById('frame-idle');
  return JSON.stringify({
    paused: state.paused,
    why: state.hold?.why ?? null,
    by: state.hold?.by ?? null,
    says: card && card.getClientRects().length > 0 ? card.innerText.replace(/\s+/g, ' ').trim() : null,
    counting: document.querySelector('.countdown-n')?.textContent ?? null,
  });
}

/** TICKET1: what is written down of this evening; "wait 12": twelve minutes pass for it, as if everything stayed as it is. */
export async function eveningNow(arg?: string): Promise<string> {
  const minutes = Number(/^(?:wait\s+)?(\d{1,3})$/.exec(arg?.trim() || '0')?.[1] ?? NaN);
  if (Number.isNaN(minutes)) throw labFail({ en: 'nothing, or "wait 12"', tr: 'boş ya da "wait 12"' });
  const room = /^\/r\/([\w-]+)/.exec(location.pathname)?.[1];
  if (!room) throw labFail({ en: 'not in a room', tr: 'odada değilsin' });
  return JSON.stringify((await loadChunk(() => import('./evening.ts')))?.eveningLab(room, minutes) ?? 'no chunk');
}

/** FROM-APP: the line after a pause or a jump; a word presses one of its buttons ("tea", "door", "minute", "undo", "go"). */
export async function roomActs(arg?: string): Promise<string> {
  const line = () => document.getElementById('after-act');
  const read = () => {
    const box = line();
    return box && { kind: box.dataset.act, says: box.querySelector('span')?.textContent ?? '', buttons: [...box.querySelectorAll('button')].map((b) => b.textContent?.trim()), where: box.parentElement?.className || box.parentElement?.id, shown: box.getClientRects().length > 0 };
  };
  const before = read();
  const word = arg?.trim();
  if (!word) return JSON.stringify(before ?? 'no line: pause or jump (more than 5 s) with somebody else in the room');
  const at = ['tea', 'door', 'minute', 'undo', 'go'].indexOf(word);
  if (at < 0) throw labFail({ en: 'one of: tea, door, minute, undo, go', tr: 'şunlardan biri: tea, door, minute, undo, go' });
  const button = before && (at < 3 ? before.kind === 'why' : before.kind === (at === 3 ? 'jump' : 'hold')) ? line()!.querySelectorAll('button')[at < 3 ? at : 0] : null;
  if (!button) throw labFail({ en: `no such button now: ${JSON.stringify(before)}`, tr: `şu an böyle bir düğme yok: ${JSON.stringify(before)}` });
  button.click();
  for (let i = 0; i < 30 && line() && read()?.says === before!.says; i++) await sleep(100);
  const state = debugRoom()?.lab?.state();
  return JSON.stringify({ before, after: read(), paused: state?.paused ?? null, why: state?.hold?.why ?? null, position: state ? Math.round(state.position) : null });
}

export async function partyLights(arg?: string): Promise<string> {
  const root = document.documentElement;
  const want = arg?.trim();
  if (want === 'on' || want === 'off') {
    const more = document.getElementById('room-more');
    const sheetRow = document.querySelector<HTMLElement>('html.ph-room .ph-tray-party');
    if (!sheetRow) more?.click();
    const row = sheetRow ?? document.querySelector<HTMLElement>('.room-more-pop:not([hidden]) [role="menuitemcheckbox"]');
    if (!row) throw labFail({ en: 'no party lights switch here', tr: 'burada parti ışıkları düğmesi yok' });
    if ((row.getAttribute('aria-checked') === 'true') !== (want === 'on')) row.click();
    else if (!sheetRow) more?.click();
    // A phone's row closes its open sheet; pressed from here the sheet was shut, so shut it again.
    document.querySelector<HTMLElement>('.toolbar .react-open[aria-expanded="true"]')?.click();
    for (let i = 0; i < 40 && root.classList.contains('party-on') !== (want === 'on'); i++) await sleep(100);
  }
  const layer = document.querySelector<HTMLElement>('.party-lights');
  const moving = layer?.getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a instanceof CSSAnimation) ?? [];
  return JSON.stringify({
    lit: root.classList.contains('party-on'),
    layer: layer ? layer.className : null,
    behind: layer ? getComputedStyle(layer).zIndex === '-1' && getComputedStyle(layer).pointerEvents === 'none' : null,
    shows: !!layer && layer.getClientRects().length > 0,
    moving: moving.length,
    fastest: moving.length ? Math.min(...moving.map((a) => Number(a.effect?.getTiming().duration) / 1000)) + ' s' : null,
    forMe: localStorage.getItem('opt:party') !== '0',
  });
}

export function joinLinks(): string {
  const line = document.querySelector<HTMLElement>('.join-legal');
  const name = document.querySelector<HTMLElement>('#name');
  if (!line || !name) return 'not on the join card';
  const r = line.getBoundingClientRect();
  return JSON.stringify({ visible: r.width > 0 && r.height > 0, underName: r.top >= name.getBoundingClientRect().bottom - 1, links: [...line.querySelectorAll('a')].map((a) => a.getAttribute('href')), font: parseFloat(getComputedStyle(line).fontSize) });
}
