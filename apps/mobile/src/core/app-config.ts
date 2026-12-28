import type { PlainStore } from './stores.ts';

/**
 * A plain file on our site (`apps/web/public/app-config.json`): the oldest build that may still be used on each
 * system, and parts we have switched off because they broke. An app in a store cannot be repaired within minutes, this file can. It only ever
 * takes away; it can never switch anything on. A file that does not arrive or is not what we expect changes nothing.
 */
export const PARTS = ['voice', 'cameras', 'screens', 'shorts', 'search'] as const;
export type Part = (typeof PARTS)[number];
export type System = 'android' | 'ios';
export interface AppConfig { min: Record<System, number>; off: readonly Part[] }

const KEY = 'app-config';
const WAIT_MS = 5000;
const MAX_LENGTH = 4096;
/** The test compares the real file with the build numbers of app.config.ts: a slip of the finger must not lock everybody out. */
const MAX_BUILD = 1_000_000;
const NOTHING: AppConfig = { min: { android: 0, ios: 0 }, off: [] };
const isBuild = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_BUILD;

/** `null` = not our file (our site answers unknown addresses with its start page and "200 OK"). */
export function parseAppConfig(text: string): AppConfig | null {
  if (text.length > MAX_LENGTH) return null;
  let data: unknown;
  try { data = JSON.parse(text); } catch { return null; }
  if (typeof data !== 'object' || data === null) return null;
  const { min, off } = data as { min?: unknown; off?: unknown };
  if (typeof min !== 'object' || min === null || !Array.isArray(off)) return null;
  const { android, ios } = min as { android?: unknown; ios?: unknown };
  if (!isBuild(android) || !isBuild(ios)) return null;
  return { min: { android, ios }, off: PARTS.filter((part) => off.includes(part)) };
}

/** What counted last, at once and without the network. */
export const storedAppConfig = (plain: PlainStore): AppConfig => parseAppConfig(plain.get(KEY) ?? '') ?? NOTHING;

/** Asks the site; after five seconds the last known answer counts, and a late one is kept for the next start. */
export async function loadAppConfig(fetchText: () => Promise<string>, plain: PlainStore): Promise<AppConfig> {
  const asked = fetchText().then((text) => {
    const config = parseAppConfig(text);
    try { if (config) plain.set(KEY, text); } catch { /* A full phone: it counts for this start only. */ }
    return config;
  }).catch(() => null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), WAIT_MS); });
  const answer = await Promise.race([asked, tooLate]);
  clearTimeout(timer);
  return answer ?? storedAppConfig(plain);
}

export const mustUpdate = (config: AppConfig, system: System, build: number): boolean => build < config.min[system];
