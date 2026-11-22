import { formatDuration, normalizeQuery, parseSearchAnswer, type SearchAnswer, type SearchResult, wordsRequest } from '@swm/shared/youtube-search';
import type { Media } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang, t } from '../i18n.ts';
import { loadChunk } from './lazy.ts';
import { resultRow } from './result-row.ts';
import { ytLogo } from './yt-logo.ts';

export type AddMode = 'enqueue' | 'load';

/**
 * YouTube search under the room's link box: words instead of a link + Enter → a list of videos (only on Enter, never
 * while typing: every search costs 1 % of the day's free quota). Pressing a row plays it now; its "＋ Queue" button
 * adds it to the queue (card SR2, `result-row.ts`). Answers are kept for this page so the same words never
 * reach the server twice.
 */
export function createSearch(
  form: HTMLFormElement,
  input: HTMLInputElement,
  /** `short`: the result is a YouTube Short (upright): it opens in the Shorts view, as a pasted Shorts link does. */
  pick: (id: string, title: string, mode: AddMode, short: boolean) => void,
  /** "📱 Shorts akışı": start the endless Shorts feed on these words (0.9.91). */
  feed?: (query: string) => void,
  /** "🎧 Podcasts": the same words searched as podcasts (card P2; its list is a lazy chunk). */
  podcast?: (media: Media, title: string, mode: AddMode) => void,
) {
  const panel = el('div', { class: 'search-results', id: 'search-results', role: 'region', hidden: '' });
  form.append(panel);
  const answers = new Map<string, SearchAnswer>();
  let current = 0;

  function close(): void {
    current++;
    panel.hidden = true;
    panel.replaceChildren();
  }

  function header(text: string): HTMLElement {
    const x = el('button', { type: 'button', class: 'icon-btn search-close', title: t('searchClose'), 'aria-label': t('searchClose') }, '✕');
    x.addEventListener('click', () => {
      close();
      input.focus();
    });
    const head = el('div', { class: 'search-head' }, el('span', { class: 'muted small' }, text));
    if (feed && lastQuery) {
      const query = lastQuery;
      const start = el('button', { type: 'button', class: 'btn small-btn search-feed', title: t('feed.fromSearch') }, `📱 ${t('feed.short')}`);
      start.addEventListener('click', () => {
        close();
        input.value = '';
        feed(query);
      });
      head.append(start);
    }
    if (podcast && lastQuery) {
      const query = lastQuery;
      const pods = el('button', { type: 'button', class: 'btn small-btn search-podcasts' }, t('searchPodcasts'));
      pods.addEventListener('click', () => {
        const mine = ++current;
        void import('./podcasts.ts').then(({ showPodcasts }) => {
          if (mine !== current) return;
          showPodcasts(panel, query, x, (media, title, mode) => {
            if (mode === 'load') {
              close();
              input.value = '';
            }
            podcast(media, title, mode);
          });
        });
      });
      head.append(pods);
      // Card SRC3: "📻 Radio": the same words as a station search (`radio.ts`, a lazy chunk).
      const stations = el('button', { type: 'button', class: 'btn small-btn search-radio' }, t('searchRadio'));
      stations.addEventListener('click', () => void radio(query));
      head.append(stations);
    }
    head.append(x);
    return head;
  }
  /**
   * Card Y1 (YouTube Developer Policies III.F.2): the results say where they come from and link YouTube's Terms. YTQ1
   * (owner, 15 Nov 2026; YouTube Branding Guidelines): the YouTube logo beside them, linking to YouTube.
   */
  function attribution(): HTMLElement {
    const terms = el('a', { href: 'https://www.youtube.com/t/terms', target: '_blank', rel: 'noopener' }, t('yt.terms'));
    return el('p', { class: 'yt-attrib small' }, ytLogo(), el('span', {}, `${t('yt.from')} · `, terms));
  }
  let lastQuery = '';
  /** The list's styles come with a small chunk on the first search (it still works without them). */
  let styled: Promise<unknown> | null = null;
  const styles = () =>
    (styled ??= loadChunk(() => import('./search-list.ts')).then((chunk) => chunk?.watchResults(panel, () => lastQuery)));

  function row(result: SearchResult): HTMLElement {
    const meta = [result.short ? t('searchShort') : '', result.channel, result.live ? t('searchLive') : result.duration ? formatDuration(result.duration) : ''].filter(Boolean).join(' · ');
    const thumb = el('img', { class: 'search-thumb', src: `https://i.ytimg.com/vi/${result.id}/mqdefault.jpg`, alt: '', loading: 'lazy' });
    // No broken-image icon when the picture can't load: the empty grey box stays.
    thumb.addEventListener('error', () => (thumb.style.visibility = 'hidden'), { once: true });
    return resultRow(thumb, result.title, meta, () => choose(result, 'load'), () => pick(result.id, result.title, 'enqueue', result.short === true));
  }

  /** Playing closes the list and empties the box; "＋ Queue" keeps both (several can be queued in a row). */
  function choose(result: SearchResult, mode: AddMode): void {
    close();
    input.value = '';
    pick(result.id, result.title, mode, result.short === true);
  }

  function show(query: string, answer: SearchAnswer): void {
    if ('error' in answer) {
      panel.replaceChildren(header(t('searchFor', { q: query })), el('p', { class: 'search-note' }, t(`searchError.${answer.error}`)));
    } else if (answer.items.length === 0) {
      panel.replaceChildren(header(t('searchFor', { q: query })), el('p', { class: 'search-note' }, t('searchNone')));
    } else {
      panel.replaceChildren(header(t('searchFor', { q: query })), el('ol', { class: 'search-list' }, ...answer.items.map(row)), attribution());
    }
    panel.hidden = false;
  }

  async function search(raw: string): Promise<void> {
    const query = normalizeQuery(raw);
    if (query === null) return;
    const key = `${lang()}|${query}`;
    lastQuery = raw.trim();
    const mine = ++current;
    await styles();
    if (mine !== current) return;
    const known = answers.get(key);
    if (known) return show(raw.trim(), known);
    panel.replaceChildren(header(t('searchFor', { q: raw.trim() })), el('p', { class: 'search-note muted' }, t('searching')));
    panel.hidden = false;
    let answer: SearchAnswer;
    try {
      const response = await fetch(`/api/youtube/search?hl=${lang()}`, wordsRequest(query));
      answer = response.ok ? parseSearchAnswer(await response.json()) : { error: 'failed' };
    } catch {
      answer = { error: 'failed' };
    }
    // Only full answers are remembered: after "busy" or "quota" the same words may be tried again later.
    if ('items' in answer) answers.set(key, answer);
    if (mine === current) show(raw.trim(), answer);
  }

  /**
   * Card SRC1: the same words searched on Vimeo (the ⠿ Sources picker): its list is a lazy chunk; a pick goes to
   * `podcast`'s path (any media with a title). `done` gets the outcome ("off", "3 results", …).
   */
  async function vimeo(raw: string, done: (result: string) => void): Promise<void> {
    const query = normalizeQuery(raw);
    if (query === null || !podcast) return;
    lastQuery = raw.trim();
    const mine = ++current;
    await styles();
    if (mine !== current) return;
    const x = el('button', { type: 'button', class: 'icon-btn search-close', title: t('searchClose'), 'aria-label': t('searchClose') }, '✕');
    x.addEventListener('click', () => {
      close();
      input.focus();
    });
    panel.replaceChildren(el('div', { class: 'search-head' }, el('span', { class: 'muted small' }, t('searching')), x));
    panel.hidden = false;
    const chunk = await loadChunk(() => import('./vimeo-results.ts'));
    if (mine !== current) return;
    if (!chunk) {
      panel.replaceChildren(el('div', { class: 'search-head' }, el('span', { class: 'muted small' }, t('searchFor', { q: raw.trim() })), x), el('p', { class: 'search-note' }, t('searchError.failed')));
      done('failed');
      return;
    }
    await chunk.showVimeo(
      panel,
      query,
      raw.trim(),
      x,
      (media, title, mode) => {
        if (mode === 'load') {
          close();
          input.value = '';
        }
        podcast(media, title, mode);
      },
      () => mine !== current,
      done,
    );
  }

  /** Card SRC2: the same words searched as podcasts when ⠿ points at 🎙 Podcasts (the list is P2's lazy chunk). */
  async function podcasts(raw: string): Promise<void> {
    const query = normalizeQuery(raw);
    if (query === null || !podcast) return;
    lastQuery = raw.trim();
    const mine = ++current;
    await styles();
    const chunk = await loadChunk(() => import('./podcasts.ts'));
    if (mine !== current || !chunk) return;
    const x = el('button', { type: 'button', class: 'icon-btn search-close', title: t('searchClose'), 'aria-label': t('searchClose') }, '✕');
    x.addEventListener('click', () => {
      close();
      input.focus();
    });
    chunk.showPodcasts(panel, query, x, (media, title, mode) => {
      if (mode === 'load') {
        close();
        input.value = '';
      }
      podcast(media, title, mode);
    });
  }

  /** Card SRC3: the words searched as radio stations ("📻 Radio" on the results; a lazy chunk, `radio.ts`). */
  async function radio(raw: string): Promise<void> {
    const query = normalizeQuery(raw);
    if (query === null || !podcast) return;
    lastQuery = raw.trim();
    const mine = ++current;
    await styles();
    const chunk = await loadChunk(() => import('./radio.ts'));
    if (mine !== current || !chunk) return;
    const x = el('button', { type: 'button', class: 'icon-btn search-close', title: t('searchClose'), 'aria-label': t('searchClose') }, '✕');
    x.addEventListener('click', () => {
      close();
      input.focus();
    });
    await chunk.showRadio(
      panel,
      query,
      x,
      (media, title, mode) => {
        if (mode === 'load') {
          close();
          input.value = '';
        }
        podcast(media, title, mode);
      },
      () => mine !== current,
    );
  }

  // Arrow keys move between the input and the results, Esc closes (the box keeps its words).
  function buttons(): HTMLButtonElement[] {
    return [...panel.querySelectorAll<HTMLButtonElement>('.search-main')];
  }
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && !panel.hidden) {
      const first = buttons()[0];
      if (first) {
        event.preventDefault();
        first.focus();
      }
    } else if (event.key === 'Escape' && !panel.hidden) {
      close();
    }
  });
  panel.addEventListener('keydown', (event) => {
    const list = buttons();
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      input.focus();
    } else if (index >= 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const next = index + (event.key === 'ArrowDown' ? 1 : -1);
      if (next < 0) input.focus();
      else list[Math.min(next, list.length - 1)]!.focus();
    }
  });
  // A press anywhere outside the box and the list closes it.
  document.addEventListener('pointerdown', (event) => {
    if (!panel.hidden && !form.contains(event.target as Node)) close();
  });

  return { search, vimeo, podcasts, radio, close };
}
