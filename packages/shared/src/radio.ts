// Web radio (card SRC3): words in the link box with ⠿ → 📻 Radio → stations from Radio Browser (a free, keyless
// community directory, https://api.radio-browser.info) through our Worker (`apps/server/src/radio.ts`) → a station is
// `{kind:'radio', url}`, a live stream everyone hears from the moment the room plays ("same station": there is nothing
// to seek in a live stream). These are the pure parts: what is taken from Radio Browser's answer, and its shape.

export const RADIO_RESULTS = 20;
/** Codecs every browser plays in an `<audio>` (HLS stations are left out: the html5 kind plays those as links). */
const CODECS = new Set(['MP3', 'AAC', 'AAC+', 'OGG', 'OPUS']);

export interface RadioStation {
  name: string;
  /** The stream itself (always https: an http stream is blocked on our https page). */
  url: string;
  /** Two-letter country code, '' when not known. */
  country: string;
  /** A few of the station's tags, comma separated. */
  tags: string;
}
export type RadioAnswer = { items: RadioStation[] } | { error: 'busy' | 'failed' };

const text = (value: unknown, max = 120): string =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
function streamUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 2048 ? url.href : null;
  } catch {
    return null;
  }
}

/** Radio Browser's station list → stations that work on our page (https, last check fine, a codec browsers play). */
export function parseRadioBrowser(body: unknown, limit = RADIO_RESULTS): RadioStation[] {
  if (!Array.isArray(body)) return [];
  const stations: RadioStation[] = [];
  const seen = new Set<string>();
  for (const r of body as Record<string, unknown>[]) {
    if (!r || typeof r !== 'object' || r.lastcheckok !== 1 || r.hls === 1) continue;
    if (!CODECS.has(String(r.codec ?? '').toUpperCase())) continue;
    const url = streamUrl(r.url_resolved) ?? streamUrl(r.url);
    const name = text(r.name);
    if (!url || !name || seen.has(url)) continue;
    seen.add(url);
    const country = typeof r.countrycode === 'string' && /^[A-Z]{2}$/.test(r.countrycode) ? r.countrycode : '';
    stations.push({ name, url, country, tags: text(r.tags, 200).split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 3).join(', ') });
    if (stations.length >= limit) break;
  }
  return stations;
}

/** Our Worker's answer, checked again in the page (the same rules). */
export function parseRadioAnswer(body: unknown): RadioAnswer {
  const answer = body as { items?: unknown; error?: unknown } | null;
  if (answer?.error === 'busy' || answer?.error === 'failed') return { error: answer.error };
  if (!Array.isArray(answer?.items)) return { error: 'failed' };
  const items: RadioStation[] = [];
  for (const s of answer.items as Record<string, unknown>[]) {
    const url = streamUrl(s?.url);
    const name = text(s?.name);
    if (url && name) items.push({ name, url, country: typeof s.country === 'string' && /^[A-Z]{2}$/.test(s.country) ? s.country : '', tags: text(s.tags, 200) });
    if (items.length >= RADIO_RESULTS) break;
  }
  return { items };
}
