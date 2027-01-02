// The results list's styles, loaded on the first search (the room page's CSS budget; card SR2), with the Test Lab's
// look at the list (the room page's JS budget).
import './search-list.css';
import { parseSearchAnswer, type SearchAnswer, type SearchResult, wordsRequest, normalizeQuery } from '@swm/shared/youtube-search';
import { debugHooks } from '../debug-lab.ts';
import { el } from '../dom.ts';
import { lang, t } from '../i18n.ts';

/** Card FROM-APP-2: the phone app's first ideas and its "Show more". */
const TEXT = {
  en: { ideas: 'Not sure? Start with one of these:', more: 'Show more', list: ['Party songs', 'Karaoke', 'Stand-up', 'Funny animals', 'Short films', 'Calm music'] },
  tr: { ideas: 'Kararsız mısınız? Bunlardan biriyle başlayın:', more: 'Daha fazla', list: ['Parti şarkıları', 'Karaoke', 'Stand-up', 'Komik hayvanlar', 'Kısa film', 'Sakin müzik'] },
};
const text = () => TEXT[lang() === 'tr' ? 'tr' : 'en'];

/** In the results' place, until something is typed. Nothing is asked of YouTube before one of them is pressed. */
export function ideas(panel: HTMLElement, input: HTMLInputElement, search: (words: string) => unknown): void {
  const box = el('div', { class: 'search-ideas' }, el('p', { class: 'muted small' }, text().ideas));
  for (const words of text().list) {
    const b = el('button', { type: 'button', class: 'btn small-btn search-idea' }, words);
    b.addEventListener('click', () => {
      input.value = words;
      void search(words);
    });
    box.append(b);
  }
  input.addEventListener('input', () => box.isConnected && (panel.hidden = true), { once: true });
  panel.replaceChildren(box);
  panel.hidden = false;
}

/** The next page of the same words, below what is there already (one search of the day's limit, so only on a press). */
export function moreButton(panel: HTMLElement, answer: Extract<SearchAnswer, { items: SearchResult[] }>, row: (result: SearchResult) => HTMLElement, raw: string): HTMLElement | null {
  const query = normalizeQuery(raw);
  if (!answer.next || query === null) return null;
  const box = el('div', { class: 'search-more-box' });
  const button = el('button', { type: 'button', class: 'btn small-btn search-more' }, text().more);
  button.addEventListener('click', () => {
    button.disabled = true;
    void (async () => {
      let next: SearchAnswer = { error: 'failed' };
      try {
        const response = await fetch(`/api/youtube/search?hl=${lang()}&page=${encodeURIComponent(answer.next!)}`, wordsRequest(query));
        if (response.ok) next = parseSearchAnswer(await response.json());
      } catch {
        /* said below */
      }
      // Another search took the place meanwhile.
      if (!box.isConnected) return;
      if ('error' in next) {
        button.disabled = false;
        box.replaceChildren(el('p', { class: 'search-note' }, t(`searchError.${next.error}`)), ...(next.error === 'quota' ? [] : [button]));
        return;
      }
      const known = new Set(answer.items.map((item) => item.id));
      const fresh = next.items.filter((item) => !known.has(item.id));
      // The answer is the one this page remembers, so the same words show all of it again.
      answer.items.push(...fresh);
      answer.next = next.next;
      const rows = fresh.map(row);
      panel.querySelector('.search-list')?.append(...rows);
      if (next.next && fresh.length) {
        button.disabled = false;
        box.replaceChildren(button);
      } else box.remove();
      rows[0]?.querySelector<HTMLElement>('.search-main')?.focus();
    })();
  });
  box.append(button);
  return box;
}

/** Card SR2: Test Lab `search.results`, from the first search on. */
export function watchResults(panel: HTMLElement, query: () => string): void {
  // Card SR2: what the open results list offers, row by row (a row plays; its "＋ Queue" queues).
  debugHooks.register('search', () => ({
    commands: [
      {
        id: 'search.results',
        tab: 'status',
        title: { en: 'Search results: each row and its buttons', tr: 'Arama sonuçları: her satır ve düğmeleri' },
        help: {
          en: 'Writes the open results list into the log: each row’s title, that a tap plays it, its “＋ Queue” button and their sizes.',
          tr: 'Açık sonuç listesini kayda yazar: her satırın başlığı, dokununca açıldığı, “＋ Sıraya” düğmesi ve boyutları.',
        },
        run: () => {
          const size = (node: Element | null) => {
            const r = node?.getBoundingClientRect();
            return r ? `${Math.round(r.width)}×${Math.round(r.height)}` : null;
          };
          const rows = [...panel.querySelectorAll('.search-row')].map((row) => ({
            title: row.querySelector('.search-title')?.textContent ?? '',
            play: row.querySelector('.search-main')?.getAttribute('title') ?? null,
            playSize: size(row.querySelector('.search-main')),
            queue: row.querySelector('.search-queue')?.textContent ?? null,
            queueSize: size(row.querySelector('.search-queue')),
          }));
          return JSON.stringify({ open: !panel.hidden, query: query(), rows });
        },
      },
    ],
  }));
}
