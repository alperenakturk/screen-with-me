import type { Media } from '@swm/shared/protocol';
import { isTikTokShortLink, parseMediaInput, parseMediaList } from '@swm/shared/media';
import { t } from '../i18n.ts';
import { flashHint } from './hint.ts';
import { loadChunk } from './lazy.ts';
import { createShortsSearch } from './shorts-search.ts';

export interface ShortsAddDeps {
  addMedia: (media: Media, mode: 'load' | 'enqueue') => void;
  addMany: (list: (Media | string)[], skipped: number, mode: 'load' | 'enqueue', anchor: HTMLElement) => void;
  resolveTikTok: (link: string, anchor: HTMLElement) => Promise<Media | null>;
}

let made: { toggle: () => void } | null = null;

/**
 * The Shorts bar's "＋ Add" box (0.9.91.5, owner: add to the queue without going back to the room view): links, one or
 * many (the link box's paths), or words, which list YouTube Shorts only (0.9.91.12, `shorts-search.ts`). A lazy chunk
 * made on the box's first press (card ROOM2: the room's JS budget); `toggle` opens or closes it.
 */
export function shortsAddBox(deps: ShortsAddDeps): { toggle: () => void } {
  if (made) return made;
  const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
  const button = $<HTMLButtonElement>('#shorts-add');
  const form = $<HTMLFormElement>('#shorts-add-form');
  const input = $<HTMLInputElement>('#shorts-add-input');
  const set = (open: boolean) => {
    form.hidden = !open;
    if (!open) form.querySelector('.music-card')?.remove();
    button.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  };
  $('#shorts-add-close').addEventListener('click', () => set(false));
  // Like the ♾ window: a press elsewhere or Esc closes it (on a phone its button is in the ⋯ sheet, 0.9.92.4).
  document.addEventListener('pointerdown', (event) => {
    if (!form.hidden && !(event.target as Element).closest?.('.shorts-add-wrap')) set(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !form.hidden) set(false);
  });
  const search = createShortsSearch($('#shorts-add-results'), (id) => {
    deps.addMedia({ kind: 'youtube', id, short: true }, 'enqueue');
    flashHint(button, t('queuedNote'), 2000);
  });
  const find = (q: string) =>
    search.search(q).catch(() => {
      flashHint(button, t('searchError.failed'), 4000);
      return null;
    });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // Card YTK: "▶ Play now" opens it at once (the link box's path); with several links the first plays, the rest queue.
    const mode = (event.submitter as HTMLButtonElement | null)?.value === 'load' ? 'load' : 'enqueue';
    const queued = (text: string) => mode === 'enqueue' && flashHint(button, text, 2500);
    const done = () => {
      search.clear();
      input.value = '';
      set(false);
    };
    if (isTikTokShortLink(input.value)) {
      void deps.resolveTikTok(input.value, button).then((media) => {
        if (!media) return;
        done();
        deps.addMedia(media, mode);
        queued(t('queuedNote'));
      });
      return;
    }
    const list = parseMediaList(input.value);
    const one = parseMediaInput(input.value);
    if (list.items.length < 2 && one === null) {
      // Words: a search of YouTube Shorts only; the box stays open to add from the list. "Play now" opens the first
      // Short found and closes the box.
      if (!input.value.trim()) return;
      void find(input.value).then((first) => {
        if (mode !== 'load' || !first) return;
        done();
        deps.addMedia({ kind: 'youtube', id: first, short: true }, 'load');
      });
      return;
    }
    const said = input.value;
    done();
    if (list.items.length < 2) {
      const add = () => {
        done();
        deps.addMedia(one!, mode);
        queued(t('queuedNote'));
      };
      // Card VIDEO-WHY: asked about before it goes to everybody, as in the room's link box.
      void loadChunk(() => import('./link-ask.ts')).then(async (ask) => {
        const answer = await ask?.askLink(one!);
        if (!ask || (answer !== 'gone' && answer !== 'locked')) return add();
        set(true);
        input.value ||= said;
        ask.showLinkCard(form, one!, answer, add);
      });
      return;
    }
    deps.addMany(list.items, list.skipped, mode, button);
    queued(t('queuedMany', { n: list.items.length, skipped: list.skipped }));
  });
  made = { toggle: () => set(button.getAttribute('aria-expanded') !== 'true') };
  return made;
}
