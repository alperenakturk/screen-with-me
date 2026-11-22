// 📻 Radio in the link box's results (card SRC3): the words as a station search (`/api/radio/search`, Radio Browser
// through our Worker) and a station goes to the room as `{kind:'radio', url}` with its name as the title: everyone
// hears the same station from when the room plays. A lazy chunk with its own texts; it reuses the results' row
// classes (arrow keys and Esc work the same).

import { parseRadioAnswer, type RadioAnswer } from '@swm/shared/radio';
import { wordsRequest } from '@swm/shared/youtube-search';
import type { Media } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { resultRow } from './result-row.ts';

const TEXT = {
  en: {
    for: '📻 Radio stations for “{q}”',
    searching: 'Looking for stations…',
    none: 'No stations found for this name.',
    busy: 'Too many searches right now. Try again in a minute.',
    failed: 'Radio stations can’t be reached right now. Try again later.',
    live: 'Live',
  },
  tr: {
    for: '📻 “{q}” için radyo istasyonları',
    searching: 'İstasyonlar aranıyor…',
    none: 'Bu adla istasyon bulunamadı.',
    busy: 'Şu an çok fazla arama var. Bir dakika sonra tekrar dene.',
    failed: 'Radyo istasyonlarına şu an ulaşılamıyor. Sonra tekrar dene.',
    live: 'Canlı',
  },
} as const;
type TextKey = keyof (typeof TEXT)['en'];
function t(key: TextKey, values: Record<string, string> = {}): string {
  const table: Record<string, string> = lang() === 'tr' ? TEXT.tr : TEXT.en;
  return (table[key] ?? TEXT.en[key]).replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? '');
}

type Pick = (media: Media, title: string, mode: 'enqueue' | 'load') => void;
const answers = new Map<string, Promise<RadioAnswer>>();
async function search(query: string): Promise<RadioAnswer> {
  try {
    const response = await fetch('/api/radio/search', wordsRequest(query));
    return response.ok ? parseRadioAnswer(await response.json()) : { error: 'failed' };
  } catch {
    return { error: 'failed' };
  }
}

/** Fills the results panel with stations for these words. `close` is the panel's ✕ (kept in the new head). */
export async function showRadio(panel: HTMLElement, query: string, close: HTMLElement, pick: Pick, stale: () => boolean): Promise<void> {
  const head = () => el('div', { class: 'search-head' }, el('span', { class: 'muted small' }, t('for', { q: query })), close);
  const note = (text: string) => el('p', { class: 'search-note' }, text);
  panel.replaceChildren(head(), note(t('searching')));
  panel.hidden = false;
  const key = query.toLowerCase();
  if (!answers.has(key)) answers.set(key, search(query));
  const answer = await answers.get(key)!;
  if (stale()) return;
  if ('error' in answer) {
    answers.delete(key);
    return void panel.replaceChildren(head(), note(t(answer.error)));
  }
  if (!answer.items.length) return void panel.replaceChildren(head(), note(t('none')));
  panel.replaceChildren(
    head(),
    el(
      'ol',
      { class: 'search-list radio-stations' },
      ...answer.items.map((station) => {
        const media: Media = { kind: 'radio', url: station.url };
        const meta = [`🔴 ${t('live')}`, station.country, station.tags].filter(Boolean).join(' · ');
        const thumb = el('span', { class: 'search-thumb podcast-art', 'aria-hidden': 'true' }, '📻');
        return resultRow(thumb, station.name, meta, () => pick(media, station.name, 'load'), () => pick(media, station.name, 'enqueue'));
      }),
    ),
  );
}
