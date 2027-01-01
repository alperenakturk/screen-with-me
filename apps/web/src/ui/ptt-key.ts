import { DEFAULT_PTT_CODE, cleanPttCode } from '@swm/shared/embed';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { debugHooks } from '../debug-lab.ts';
import { loadChunk } from './lazy.ts';

/**
 * Card PTT1: the push-to-talk key, chosen by pressing it (ui/ptt-pick.ts, loaded with the first press on its button).
 * Matched by `KeyboardEvent.code` (the physical key, so Shift or the keyboard layout never change it); the label is what
 * the key printed when it was picked. Saved per browser (`opt:pttKey`, `opt:pttLabel`); the film page learns it through
 * the overlay's layout (`ShellLayout.ptt`).
 */
const CODE_KEY = 'opt:pttKey';
const LABEL_KEY = 'opt:pttLabel';

export const MODIFIERS = new Set(['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight']);

const listeners = new Set<() => void>();

/** Push-to-talk is on and I'm in voice (set by voice.ts): only then does the film page pass the key on. */
let live = false;

export function setPttLive(on: boolean): void {
  if (live === on) return;
  live = on;
  dispatchEvent(new Event('swm-layout'));
}

/** The key the film page should pass on (the overlay's layout `ptt`), or null while push-to-talk isn't in use. */
export function pttLayoutCode(): string | null {
  return live ? pttCode() : null;
}

export function pttCode(): string {
  return cleanPttCode(load(CODE_KEY)) ?? DEFAULT_PTT_CODE;
}

export function pttLabel(): string {
  const code = pttCode();
  const label = load(LABEL_KEY);
  return code !== DEFAULT_PTT_CODE && label && label.length <= 16 ? label : code.replace(/^Key/, '');
}

/** Something to call when the key changes (the card's text, the overlay's layout, the shortcuts card). */
export function onPttKeyChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Is this key event the push-to-talk key? An old extension forwards only `key: 'v'` (no `code`) from the film page:
 * that still counts when the key is V. Other modifiers held turn it into a shortcut (Ctrl+V pastes), unless the
 * push-to-talk key is itself a modifier.
 */
export function isPttEvent(event: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey'>, down: boolean): boolean {
  const code = pttCode();
  const same = event.code ? event.code === code : code === DEFAULT_PTT_CODE && event.key.toLowerCase() === 'v';
  if (!same) return false;
  if (!down || MODIFIERS.has(code)) return true;
  return !event.ctrlKey && !event.metaKey && !event.altKey;
}

/** The key was picked (ui/ptt-pick.ts): kept in this browser, and everything that names it hears of it. */
export function keepPttKey(code: string, label: string): void {
  save(CODE_KEY, code);
  save(LABEL_KEY, label);
  for (const fn of listeners) fn();
  dispatchEvent(new Event('swm-layout'));
}

/** The "change key" button: shows the key; a press waits for the next one (Esc cancels, a click elsewhere too). */
export function pttKeyButton(button: HTMLButtonElement): void {
  let stop: (() => void) | null = null;
  const draw = () => {
    button.textContent = stop ? t('voice.pttKeyPress') : pttLabel();
    button.title = stop ? t('voice.pttKeyPress') : t('voice.pttKey', { key: pttLabel() });
    button.setAttribute('aria-label', button.title);
    button.classList.toggle('waiting', !!stop);
  };
  onPttKeyChange(draw);
  draw();
  button.addEventListener('click', () => {
    if (stop) return stop();
    void loadChunk(() => import('./ptt-pick.ts')).then((m) => {
      if (!m || stop) return;
      stop = m.pickPttKey(button, () => {
        stop = null;
        draw();
      });
      draw();
    });
  });
}

// 🐞 Test Lab (card PTT1): `voice.pttKey` (ui/ptt-pick.ts).
debugHooks.register('ptt', () => ({ commands: [{ id: 'voice.pttKey', tab: 'status', run: async (arg?: string) => (await loadChunk(() => import('./ptt-pick.ts')))?.pttLab(arg) ?? 'no chunk' }] }));
