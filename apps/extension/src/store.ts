// The site's settings are kept in the extension too: name, avatar, theme, language, the browser id, saved rooms, custom
// emojis… On our site the site bridge, in the film tab's overlay shell.html gives them to the site and brings back what
// changed there (`store-client.ts`). Each setting carries the time it was written; where the two differ, the newer wins.
//
// Card E9-9 (review 9): they live in the extension's own IndexedDB, which only its background and pages can open. They
// were in `chrome.storage.local`, which every page's content script can read (so could a broken-into page process).
// Only background.ts imports this file; the others ask it.

import type { StoreEntries } from '@swm/shared/shell';
import { LANG_KEY } from './messages.ts';

/** `chrome.storage.local` of the builds before E9-9: one key per setting, and the still older single object. */
const OLD_PREFIX = 'site:';
const OLD_OBJECT = 'siteStore';

const DB_NAME = 'swm-settings';
const TABLE = 'settings';
/** The most one value may hold (custom emojis are data: addresses). */
const MAX_VALUE = 2_000_000;

type Entry = StoreEntries[string];

function isEntry(x: unknown): x is Entry {
  const e = x as Entry | null;
  return !!e && typeof e.v === 'string' && typeof e.at === 'number';
}

let opened: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
    request.onsuccess = () => {
      // Chrome may close it by itself (its files were cleared): the next call opens it again.
      request.result.onclose = () => (opened = null);
      resolve(request.result);
    };
    request.onerror = () => {
      opened = null;
      reject(request.error);
    };
  });
  return opened;
}

/** Adds the entries that are newer than what is there, in one transaction; resolves once they are on the disk. */
async function put(entries: [string, Entry][]): Promise<void> {
  if (!entries.length) return;
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const change = db.transaction(TABLE, 'readwrite', { durability: 'strict' });
    const table = change.objectStore(TABLE);
    for (const [key, { v, at }] of entries) {
      const old = table.get(key);
      old.onsuccess = () => {
        if (!isEntry(old.result) || old.result.at < at) table.put({ v, at }, key);
      };
    }
    change.oncomplete = () => resolve();
    change.onabort = () => reject(change.error);
  });
  if (entries.some(([key]) => key === 'lang')) await showLang();
}

/**
 * The extension's own few texts (popup, the "Start watching" card, the video picker) need the language, some of them in
 * a content script: the language alone stays in `chrome.storage.local`, as a copy.
 */
async function showLang(): Promise<void> {
  const lang = (await get('lang')) === 'tr' ? 'tr' : 'en';
  await chrome.storage.local.set({ [LANG_KEY]: lang });
}

async function get(key: string): Promise<string | null> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = db.transaction(TABLE).objectStore(TABLE).get(key);
    request.onsuccess = () => resolve(isEntry(request.result) ? request.result.v : null);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Brings the settings of a build before E9-9 over (the newer of its two places wins, and never over a newer one here)
 * and removes them there only after they are saved. Runs at every start: with nothing left it is one small read.
 */
async function moveOld(): Promise<void> {
  const all = await chrome.storage.local.get(null);
  const names = Object.keys(all).filter((name) => name === OLD_OBJECT || name.startsWith(OLD_PREFIX));
  if (!names.length) return;
  const single = all[OLD_OBJECT];
  const found: [string, unknown][] = single && typeof single === 'object' ? Object.entries(single) : [];
  for (const name of names) if (name !== OLD_OBJECT) found.push([name.slice(OLD_PREFIX.length), all[name]]);
  // (The same key twice is fine: `put` keeps the newer one.)
  await put(found.filter((pair): pair is [string, Entry] => isEntry(pair[1])));
  await chrome.storage.local.remove(names);
}

// A failed move (disk full …) leaves the old copy where it was, for the next start.
const moved = moveOld().catch(() => {});

export async function readStore(): Promise<StoreEntries> {
  await moved;
  const db = await open();
  return new Promise((resolve, reject) => {
    const out: StoreEntries = {};
    const request = db.transaction(TABLE).objectStore(TABLE).openCursor();
    request.onsuccess = () => {
      const row = request.result;
      if (!row) return resolve(out);
      if (isEntry(row.value)) out[String(row.key)] = row.value;
      row.continue();
    };
    request.onerror = () => reject(request.error);
  });
}

/** One setting's value (null: never set). */
export async function readValue(key: string): Promise<string | null> {
  await moved;
  return get(key);
}

/** Adds what came from the site; an entry that isn't newer than ours changes nothing. */
export async function mergeStore(entries: unknown): Promise<void> {
  await moved;
  if (!entries || typeof entries !== 'object') return;
  await put(Object.entries(entries).filter((pair): pair is [string, Entry] => pair[0].length <= 64 && isEntry(pair[1]) && pair[1].v.length <= MAX_VALUE));
}
