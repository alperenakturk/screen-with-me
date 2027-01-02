/**
 * Card PTT1: picking the push-to-talk key by pressing it, and which keys it can never be. Lazy: loaded with the first
 * press on the "change key" button (`pttKeyButton`, ui/ptt-key.ts) or by the Test Lab.
 */
import { DEFAULT_PTT_CODE, cleanPttCode } from '@swm/shared/embed';
import { labFail } from '../debug-lab.ts';
import { t, type I18nKey } from '../i18n.ts';
import '../i18n-more.ts';
import { flashHint } from './hint.ts';
import { keepPttKey, MODIFIERS, pttCode, pttLabel, pttLayoutCode } from './ptt-key.ts';

/** Keys that can never be the push-to-talk key, and why (the room's own shortcuts, navigation, the OS key). */
const REFUSED: ReadonlyArray<[RegExp, I18nKey]> = [
  [/^(Digit|Numpad)[1-8]$|^Key[PMKT]$|^Slash$/, 'voice.pttKeyTaken'],
  [/^(Tab|Enter|NumpadEnter|Space|Backspace|Delete|Arrow\w+|Page(Up|Down)|Home|End)$/, 'voice.pttKeyTaken'],
  [/^(Meta|OS)(Left|Right)$|^ContextMenu$|^CapsLock$|^F(5|11|12)$|^(Browser|Media|Audio|Launch)\w*$/, 'voice.pttKeySystem'],
];

/** Why this key can't be the push-to-talk key, or null when it can. */
export function refusal(code: string): I18nKey | null {
  if (!cleanPttCode(code)) return 'voice.pttKeySystem';
  for (const [re, why] of REFUSED) if (re.test(code)) return why;
  return null;
}

export function setPttKey(code: string, key = ''): boolean {
  const clean = cleanPttCode(code);
  if (!clean || refusal(clean)) return false;
  keepPttKey(clean, labelOf(clean, key));
  return true;
}

function labelOf(code: string, key: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return `Num ${code.slice(6)}`;
  if (/^F\d{1,2}$/.test(code)) return code;
  const named: Record<string, string> = {
    ShiftLeft: 'Left Shift',
    ShiftRight: 'Right Shift',
    ControlLeft: 'Left Ctrl',
    ControlRight: 'Right Ctrl',
    AltLeft: 'Left Alt',
    AltRight: 'Right Alt',
    Backquote: '`',
    Insert: 'Insert',
    Pause: 'Pause',
    ScrollLock: 'Scroll Lock',
  };
  if (named[code]) return named[code]!;
  // A printing key on this layout (ö, ç, -, =, …): what it prints.
  if (key.length === 1 && key.trim()) return key.toUpperCase();
  return code.replace(/([a-z])([A-Z])/g, '$1 $2');
}

/**
 * Waits for the next key and makes it the push-to-talk key. A modifier alone counts when it is let go without another
 * key; a modifier with a key is a shortcut and refused. `done`: picked, refused, or stopped (Esc, a click elsewhere,
 * the returned function). What came of it is said beside the button.
 */
export function pickPttKey(button: HTMLButtonElement, done: () => void): () => void {
  let modifier = '';
  let modifierKey = '';
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const finish = () => {
    removeEventListener('keydown', onDown, true);
    removeEventListener('keyup', onUp, true);
    removeEventListener('pointerdown', onAway, true);
    removeEventListener('blur', finish);
    done();
  };
  const take = (code: string, key: string) => {
    const why = refusal(code);
    finish();
    if (why) flashHint(button, t(why, { key: labelOf(code, key) }), 3500);
    else if (setPttKey(code, key)) flashHint(button, t('voice.pttKeySet', { key: pttLabel() }), 2200);
  };
  const onDown = (event: KeyboardEvent) => {
    stop(event);
    if (event.repeat) return;
    if (event.key === 'Escape') return finish();
    if (MODIFIERS.has(event.code)) {
      modifier = event.code;
      modifierKey = event.key;
      return;
    }
    if (modifier || event.ctrlKey || event.metaKey || event.altKey) {
      finish();
      flashHint(button, t('voice.pttKeyCombo'), 3500);
      return;
    }
    take(event.code, event.key);
  };
  const onUp = (event: KeyboardEvent) => {
    stop(event);
    if (modifier && event.code === modifier) take(modifier, modifierKey);
  };
  const onAway = (event: PointerEvent) => {
    if (event.target !== button && !button.contains(event.target as Node)) finish();
  };
  addEventListener('keydown', onDown, true);
  addEventListener('keyup', onUp, true);
  addEventListener('pointerdown', onAway, true);
  addEventListener('blur', finish);
  return finish;
}

/**
 * 🐞 Test Lab `voice.pttKey`: reports the key; with a code ("KeyB", "Backquote", "ControlRight") it sets it, `reset` goes
 * back to V. A refused key says why (the picker's own rule).
 */
export function pttLab(arg?: string): { en: string; tr: string } {
  const want = arg?.trim() ?? '';
  if (want === 'reset') setPttKey(DEFAULT_PTT_CODE, 'v');
  else if (want) {
    const why = refusal(want);
    if (why) throw labFail({ en: `refused (${why}): ${want}`, tr: `reddedildi (${why}): ${want}` });
    setPttKey(want);
  }
  const text = JSON.stringify({ code: pttCode(), label: pttLabel(), filmPage: pttLayoutCode() });
  return { en: text, tr: text };
}
