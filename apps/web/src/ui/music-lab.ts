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
