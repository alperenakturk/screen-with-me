import type { StoreEntries } from '@swm/shared/shell';
import { lang } from '../i18n.ts';
import { askStore, freezeStore, hasExtension, isShell, postToExtension } from '../storage.ts';
import { confirmDialog } from './confirm.ts';

/**
 * Card SET1 (owner, 22 Nov 2026): Settings → About → "Reset this browser's Moviemigo data" (a lazy chunk, loaded on the
 * click: the room page's size budget). After a confirm it clears everything this site keeps in this browser: local
 * storage (name, avatar, theme, language, saved rooms, each room's name, the browser id `cid`, the `__at` stamps …) and
 * this tab's session storage. With the extension installed, its mirrored copy is emptied with the existing
 * `store-push` message (no new message, no PROTOCOL_VERSION bump, works with every extension version): every key is
 * written again as '' with a newer stamp, which every copy treats as removed (`syncStore` in storage.ts). The
 * extension answers `store-hello` with its copy, so the reset waits (at most `wait` ms) until that copy shows every key
 * empty, then the page reloads. The room itself and what others saw are not touched.
 */
const TEXT = {
  en: {
    title: 'Start fresh on this browser?',
    text: "Everything Moviemigo remembers on this browser is deleted: your name and avatar, saved rooms, settings and game progress (the extension's copy too, if you have it). The page then reloads and Moviemigo starts fresh. Rooms and what others saw stay as they are.",
    yes: 'Reset and reload',
  },
  tr: {
    title: 'Bu tarayıcıda sıfırdan başlansın mı?',
    text: "Moviemigo'nun bu tarayıcıda hatırladığı her şey silinir: adın ve avatarın, kayıtlı odaların, ayarların ve oyunlardaki ilerlemen (eklenti kuruluysa onun kopyası da). Sonra sayfa yenilenir ve Moviemigo sıfırdan başlar. Odalar ve başkalarının gördükleri olduğu gibi kalır.",
    yes: 'Sıfırla ve yenile',
  },
};

export type ResetResult = { keys: number; extension: 'none' | 'cleared' | 'no-answer' };

/** Asks first; on yes clears and reloads. */
export async function askAndReset(button: HTMLButtonElement): Promise<void> {
  const tx = TEXT[lang() === 'tr' ? 'tr' : 'en'];
  if (!(await confirmDialog({ icon: '🧹', title: tx.title, text: tx.text, yes: tx.yes, danger: true, destructive: true }))) return;
  button.disabled = true;
  await resetBrowserData();
  location.reload();
}

export async function resetBrowserData(wait = 2500): Promise<ResetResult> {
  const keys = new Set(freezeStore());
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key !== '__at') keys.add(key);
    }
  } catch {
    // Storage closed: the memory copy only.
  }
  let extension: ResetResult['extension'] = 'none';
  if (hasExtension()) {
    const remote = (await askStore(isShell ? 3000 : 1000)) ?? {};
    for (const key of Object.keys(remote)) if (key !== '__at') keys.add(key);
    const now = Date.now();
    const tomb: StoreEntries = {};
    // The extension keeps keys up to 64 characters (its store.ts); longer ones never reached it.
    for (const key of keys) if (key.length <= 64) tomb[key] = { v: '', at: now };
    extension = Object.keys(tomb).length ? 'no-answer' : 'cleared';
    const until = Date.now() + wait;
    while (extension === 'no-answer' && Date.now() < until) {
      postToExtension({ type: 'store-push', entries: tomb });
      const copy = await askStore(Math.max(200, until - Date.now()));
      if (copy && Object.keys(tomb).every((key) => !copy[key] || copy[key]!.v === '')) extension = 'cleared';
      else await new Promise((r) => setTimeout(r, 150));
    }
  }
  try {
    localStorage.clear();
  } catch {
    // Storage closed: nothing kept there.
  }
  try {
    sessionStorage.clear();
  } catch {
    // Storage closed.
  }
  return { keys: keys.size, extension };
}

/** The Test Lab hook (`settings.resetState`): how many keys this site keeps here, and their names. */
export function storedCounts(): { local: number; session: number; keys: string[] } {
  const keys: string[] = [];
  let session = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i) ?? '');
  } catch {
    // Storage closed.
  }
  try {
    session = sessionStorage.length;
  } catch {
    // Storage closed.
  }
  return { local: keys.length, session, keys: keys.sort() };
}
