import { t, type I18nKey } from '../i18n.ts';
import { debugHooks } from '../debug-lab.ts';
import { isPhoneLayout, isTouch } from '../device.ts';
import { flashHint } from './hint.ts';
import { setReadyBox } from './keys.ts';
import { loadChunk } from './lazy.ts';
import type { Picker } from './sources-pop.ts';
import { createSourcePick } from './source-pick.ts';

/**
 * Card SRC1: the ⠿ Sources button beside the link box (computer room and the phone's 🔍 Search tab) picks what typed
 * words search: YouTube (today's search), Vimeo (our Worker asks Vimeo; "not available yet" without the `VIMEO_TOKEN`
 * secret), 📻 radio stations (card SRC3) or the web (a new tab with one general search engine; back in the room a hint says
 * to paste the link). Card SET1 (owner, 22 Nov 2026): the pick lasts for this page only; every room opens with
 * YouTube search (the old remembered `searchSource` key is removed). No in-page browser, no site list, no site filter:
 * Moviemigo stays a neutral sync tool. Test Lab: `sources.state` (the source, Vimeo on or off, the last search).
 *
 * Card SRC2: ⠿ (and the empty room's "🔍 Search a video") opens "What are we watching?", a big grid of tiles with
 * category chips (a lazy chunk, `sources-pop.ts`): source tiles set the search above, action tiles open the feeds, the
 * ♪ TikTok door (card SR2), the games hall, a link hint or the extension page. It sits in the video's place (card
 * SRC-DOCK: a loaded video moves to the side panel meanwhile), in the side panel's place while a film page shows, or as
 * a bottom sheet on a phone. Test Lab: `sources.picker`, `sources.open`, `sources.dock`.
 */
export type Source = 'youtube' | 'vimeo' | 'radio' | 'web';
const SOURCES: readonly Source[] = ['youtube', 'vimeo', 'radio', 'web'];
/** Card SET1: the old remembered pick (before 22 Nov 2026), removed when a room opens. */
const OLD_KEY = 'searchSource';
/** One general search engine (the owner's pick: Google; no site filters). */
const WEB_SEARCH = 'https://www.google.com/search';
export function webSearchUrl(words: string): string {
  const url = new URL(WEB_SEARCH);
  url.searchParams.set('q', words.trim());
  return url.toString();
}

const TILE: Record<Source, { name: I18nKey; placeholder: I18nKey }> = {
  youtube: { name: 'sources.youtube', placeholder: 'mediaPlaceholder' },
  vimeo: { name: 'sources.vimeo', placeholder: 'sources.vimeoPlaceholder' },
  radio: { name: 'sources.radio', placeholder: 'sources.radioPlaceholder' },
  web: { name: 'sources.web', placeholder: 'sources.webPlaceholder' },
};

/**
 * Where the picker goes: the video's place, the side panel's place (a film page shows), a sheet (phone), or `dock`: the
 * video's place with the loaded video moved to the side panel meanwhile (card SRC-DOCK, ui/video-dock.ts; the picker
 * falls back to `side` for a YouTube video, `video` otherwise, when the dock can't be kept).
 */
export type Placement = 'video' | 'side' | 'sheet' | 'dock';

export interface SourceActions {
  feed: (kind: 'shorts' | 'videos') => void;
  /** Card APP31: "Pick together". */
  both: () => void;
  games: () => void;
  placement: () => Placement;
}

/** Card SET1: forgets the pick older versions remembered (it is never read again). */
function forgetOldPick(): void {
  try {
    localStorage.removeItem(OLD_KEY);
  } catch {
    /* storage closed: nothing stored */
  }
}

export function createSources(form: HTMLFormElement, input: HTMLInputElement, button: HTMLButtonElement, actions: SourceActions) {
  forgetOldPick();
  /** Card SET1: always YouTube when the room opens; a pick lasts for this page. */
  let source: Source = 'youtube';
  /** Vimeo on the server: null until asked (once per page, when the picker first opens or Vimeo is searched). */
  let vimeoOn: boolean | null = null;
  let last: { source: Source | 'tiktok'; words: string; result: string } | null = null;
  /** Set when "Search the web" opened a tab: the next time the room is shown again, the paste hint. */
  let awayForWeb = false;
  /** The big grid and its ♪ TikTok door, from the lazy chunk (null until the first open). */
  let picker: Picker | null = null;

  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'sources-pop');

  function label(): void {
    const name = t(TILE[source].name);
    button.title = t('sources.button', { source: name });
    button.setAttribute('aria-label', t('sources.button', { source: name }));
    button.dataset.source = source;
    input.placeholder = t(TILE[source].placeholder);
    form.dataset.source = source;
    pick?.relabel();
  }
  /** Card SRCPICK: the compact picker inside the box (the same pick as the big tiles). */
  let pick: ReturnType<typeof createSourcePick> | null = null;

  async function checkVimeo(): Promise<boolean> {
    if (vimeoOn !== null) return vimeoOn;
    try {
      const answer = (await (await fetch('/api/vimeo/status')).json()) as { on?: unknown };
      vimeoOn = answer.on === true;
    } catch {
      return false;
    }
    picker?.redraw();
    return vimeoOn;
  }

  /** Opens "What are we watching?"; `opener` gets the focus back on Esc / ✕. */
  async function open(opener: HTMLElement = button): Promise<void> {
    if (!picker) {
      const chunk = await loadChunk(() => import('./sources-pop.ts'));
      if (!chunk) return;
      picker ??= chunk.createPicker({
        form,
        input,
        button,
        source: () => source,
        vimeoOn: () => vimeoOn,
        choose,
        note,
        actions,
        shown: (on) => button.setAttribute('aria-expanded', String(on)),
      });
    }
    picker.open(actions.placement(), opener);
    void checkVimeo();
  }
  function close(focus = false): void {
    picker?.close(focus);
  }

  function choose(value: Source): void {
    if (!SOURCES.includes(value)) return;
    source = value;
    label();
  }

  button.addEventListener('click', () => (picker?.isOpen() ? close(true) : void open(button)));

  /** "Search the web": one new tab with the words; back in the room the box waits for the link. */
  function web(words: string): void {
    const opened = window.open(webSearchUrl(words), '_blank', 'noopener');
    note('web', words, opened === null ? 'opened (no handle)' : 'opened');
    input.value = '';
    awayForWeb = true;
  }
  const back = () => {
    if (document.hidden || picker?.back()) return;
    if (!awayForWeb) return;
    awayForWeb = false;
    input.focus();
    flashHint(input, t('sources.pasteHint'), 4500);
  };
  document.addEventListener('visibilitychange', back);
  addEventListener('focus', back);

  function note(value: Source | 'tiktok', words: string, result: string): void {
    last = { source: value, words, result };
  }

  const field = input.closest<HTMLElement>('.media-field');
  if (field) pick = createSourcePick(field, input, { current: () => source, choose, vimeoOn: () => vimeoOn, checkVimeo });
  label();
  // A language change re-applies the box's default placeholder: put this source's back.
  addEventListener('langchange', () => {
    label();
    picker?.relabel();
  });

  /** Card SET1b (lab `sources.state`): the room opened with a video loaded or queued (or overlay / TV): no focus. */
  let readySkipped: boolean | null = null;
  debugHooks.register('sources', () => ({
    commands: [
      {
        id: 'sources.state',
        tab: 'status',
        run: async () => JSON.stringify({ source, vimeoOn: await checkVimeo(), last, pasteShown: picker?.pasteShown() ?? false, focused: document.activeElement === input, readySkipped }),
      },
      {
        id: 'sources.picker',
        tab: 'status',
        run: () => JSON.stringify({ source, ...(picker?.state() ?? { open: false }) }),
      },
      {
        id: 'sources.open',
        tab: 'screen',
        run: () => open(button),
        undo: () => close(),
      },
      {
        // Card SRC-DOCK: opens the picker over the loaded video; the video's spot in the side panel, the same player node.
        id: 'sources.dock',
        tab: 'screen',
        run: async (arg?: string) => {
          const node = document.querySelector('#player .slot:not(.spare) > *');
          await open(button);
          return picker?.dockLab(node, arg) ?? 'no picker';
        },
        undo: () => close(),
      },
    ],
  }));

  /**
   * Card SET1 (owner, 22 Nov 2026): the room opened, YouTube search is ready. On a computer the box takes the focus; on
   * a touch screen it doesn't (no keyboard popping up). Nothing that already holds the focus (a dialog, a typed chat
   * line) is taken from. `skip`: the film page's overlay, a TV, or (card SET1b) a room with a video loaded or queued,
   * where the keys (Space, arrows, T) must work at once.
   */
  function ready(skip = false): boolean {
    setReadyBox(input);
    readySkipped = skip;
    const active = document.activeElement;
    if (skip || isTouch() || isPhoneLayout() || (active && active !== document.body)) return active === input;
    input.focus({ preventScroll: true });
    return document.activeElement === input;
  }

  return {
    ready,
    get source(): Source {
      return source;
    },
    web,
    note,
    open,
    /** The Vimeo search said "off": the tile shows "not available yet" from now on. */
    vimeoOff(): void {
      vimeoOn = false;
    },
    close,
    relabel: label,
  };
}

