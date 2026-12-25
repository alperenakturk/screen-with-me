// Card E9-9 (review 9): the site bridge and the overlay page (shell.html) ask the background for the site's settings
// (`store.ts`); it answers only our own site's page and a room's film tab. No answer (the extension was updated or
// removed under this page): null, and the site goes on with its own copy.

import type { StoreEntries } from '@swm/shared/shell';
import type { StoreMessage } from './messages.ts';

export async function readStore(): Promise<StoreEntries | null> {
  try {
    const reply = (await chrome.runtime.sendMessage({ type: 'store-get' } satisfies StoreMessage)) as { entries?: StoreEntries } | undefined;
    return reply?.entries ?? null;
  } catch {
    return null;
  }
}

export async function mergeStore(entries: StoreEntries): Promise<void> {
  try {
    await chrome.runtime.sendMessage({ type: 'store-put', entries } satisfies StoreMessage);
  } catch {
    // Cut off from the extension: the site keeps its own copy and brings it at the next page load.
  }
}

/**
 * Card EXT9-1b: installed from the Chrome Web Store (Chrome updates it by itself) or unpacked from our zip. A store
 * install's manifest carries `update_url`; an unpacked one has none (content scripts can read the manifest, unlike
 * `chrome.management`).
 */
export function fromStore(): boolean {
  return 'update_url' in chrome.runtime.getManifest();
}
