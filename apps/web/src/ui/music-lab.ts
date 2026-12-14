/**
 * Card MUS2: its Test Lab command (registered by the lab, ui/test-lab.ts, to keep it out of the room's JS budget); it
 * drives the room through its DOM.
 *
 * `music.link`: pastes a sample Spotify, Apple Music, TIDAL and Deezer list link into the add box
 * one by one and checks the "can't open from a link" card shows for each (made-up list ids; nothing is fetched). A
 * YouTube Music list link must not show it (it queues its songs, card CR2: checked by its link form only, so no
 * YouTube call), and a chat line with a link finds its service.
 */
import { musicList, parsePlaylist } from '@swm/shared/media';
import { musicListIn } from './music-link.ts';
import { loadChunk } from './lazy.ts';

export const MUSIC_SAMPLES: Record<string, string> = {
  Spotify: 'https://open.spotify.com/playlist/0LabSampleList0000000?si=lab',
  'Apple Music': 'https://music.apple.com/us/playlist/lab-sample/pl.0000000000000000000000000000lab0',
  TIDAL: 'https://tidal.com/browse/playlist/00000000-0000-4000-8000-00000000lab0',
  Deezer: 'https://www.deezer.com/en/playlist/1000000000',
};

export async function run(): Promise<string> {
  const input = document.querySelector<HTMLInputElement>('#media-input');
  if (!input) return 'no add box';
  const out: string[] = [];
  for (const [service, link] of Object.entries(MUSIC_SAMPLES)) {
    input.value = link;
    input.form?.requestSubmit(input.form.querySelector<HTMLButtonElement>('button[value=enqueue]'));
    let card: Element | null = null;
    for (let i = 0; i < 40 && !card; i++) {
      await new Promise((r) => setTimeout(r, 50));
      card = document.querySelector(`.music-card.in-add[data-service="${service}"]`);
    }
    out.push(`${service}: ${card ? 'card ✓' : 'no card ✗'}`);
  }
  input.value = '';
  document.querySelector('.music-card.in-add')?.remove();
  const ytm = 'https://music.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG';
  out.push(`YouTube Music: ${!musicList(ytm) && parsePlaylist(ytm) ? 'queues ✓' : 'card ✗'}`);
  out.push(`chat: ${musicListIn(`listen to this ${MUSIC_SAMPLES.Spotify}!`) === 'Spotify' ? 'card ✓' : 'no card ✗'}`);
  return out.join(' · ');
}

/**
 * Card MUS-UI: `addbox.layout`. Opens the search-source menu, the music-link card (a sample Spotify list link) and the
 * screenshot box (empty) one after the other and checks each is whole on screen and lies over nothing it should not:
 * the menu stays on the screen (a phone: the whole box wide), the card sits in the page's flow above the video's place
 * (not over it) and on a computer the room still fits the window (card NIGHT1), the box ends above a phone's tab bar; the small texts are ≥ 13 px. Each is closed again.
 */
export async function layout(): Promise<string> {
  const frames = (n = 2) => new Promise<void>((r) => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : r()); step(); });
  const box = (e: Element | null) => e?.getBoundingClientRect() ?? null;
  const onScreen = (r: DOMRect | null) => !!r && r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  const overlap = (a: DOMRect | null, b: DOMRect | null) => !!a && !!b && a.width > 0 && b.width > 0 && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const bad: string[] = [];
  const out: Record<string, unknown> = {};
  // A phone keeps the add box on its 🔍 Search tab.
  if (!document.querySelector<HTMLElement>('#media-input')?.offsetWidth) document.querySelector<HTMLButtonElement>('#ph-tab-search')?.click();
  await frames();
  // 1. The source menu.
  const pick = document.querySelector<HTMLButtonElement>('#src-pick');
  if (pick?.getAttribute('aria-expanded') !== 'true') pick?.click();
  await frames();
  const menu = box(document.querySelector('.src-pick-pop:not([hidden])'));
  const field = box(document.querySelector('.media-field'));
  out.menu = menu && { w: Math.round(menu.width), field: field && Math.round(field.width) };
  if (!onScreen(menu)) bad.push('menu off screen');
  if (document.documentElement.classList.contains('phone') && menu && field && Math.abs(menu.width - field.width) > 2) bad.push('phone menu not the box\'s width');
  const off = document.querySelector<HTMLElement>('.src-pick-off:not(:empty)');
  if (off && parseFloat(getComputedStyle(off).fontSize) < 13) bad.push('"not available yet" under 13 px');
  pick?.click();
  // 2. The music-link card.
  const input = document.querySelector<HTMLInputElement>('#media-input');
  if (input) {
    input.value = MUSIC_SAMPLES.Spotify!;
    input.form?.requestSubmit(input.form.querySelector<HTMLButtonElement>('button[value=enqueue]'));
    let card: Element | null = null;
    for (let i = 0; i < 40 && !card; i++) {
      await new Promise((r) => setTimeout(r, 50));
      card = document.querySelector('.music-card.in-add');
    }
    await frames();
    const c = box(card);
    const place = box(document.querySelector('#theater'));
    out.card = c && { y: Math.round(c.top), h: Math.round(c.height), placeTop: place && Math.round(place.top) };
    if (!card) bad.push('no card');
    else if (overlap(c, place)) bad.push('card over the video\'s place');
    // Card NIGHT1: on a computer the room still fits the window with the card (it used to push the video's bottom
    // 126 px off screen at 1920 × 907). A phone's Search tab scrolls by design.
    const phone = document.documentElement.classList.contains('phone');
    out.fits = { page: document.documentElement.scrollHeight, window: innerHeight };
    if (!phone && document.documentElement.scrollHeight > innerHeight + 1) bad.push('the room scrolls with the card');
    card?.remove();
    input.value = '';
  }
  // 3. The screenshot box (empty, as "Paste the song names" opens it).
  const shots = await loadChunk(() => import('./shot-list.ts'));
  if (!shots) return JSON.stringify({ ok: false, bad: ['the screenshot box did not load'], ...out });
  void shots.openShotList(null);
  await frames(4);
  const dialog = box(document.querySelector('.shot-dialog'));
  const tabs = box(document.querySelector('.ph-tabs'));
  out.box = dialog && { bottom: Math.round(dialog.bottom), tabsTop: tabs && tabs.height ? Math.round(tabs.top) : null };
  if (!onScreen(dialog)) bad.push('screenshot box off screen');
  if (tabs && tabs.height && dialog && dialog.bottom > tabs.top + 1) bad.push('screenshot box over the tab bar');
  for (const sel of ['.shot-dialog .shot-status', '.shot-dialog .shot-count']) {
    const e = document.querySelector<HTMLElement>(sel);
    if (e?.textContent && parseFloat(getComputedStyle(e).fontSize) < 13) bad.push(`${sel} under 13 px`);
  }
  document.querySelector<HTMLButtonElement>('.shot-dialog .shot-close')?.click();
  return JSON.stringify({ ok: bad.length === 0, bad, ...out });
}
