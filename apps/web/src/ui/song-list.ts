// ♪ Song lists (card MUS3): a pasted list of songs ("Artist – Title" lines, numbered lists, a table copied from a
// music app) goes to the queue as songs still to find; the room finds each on YouTube when it is next. This lazy chunk
// holds the add box's paste step (`addSongList`, also MUS5's way in with a screenshot's lines), the queue rows of
// songs (still to find, why not, "Find" / "Wrong song?") and the now-playing note with "Wrong song?". Its own texts.

import { songLinesFrom, type SongLine } from '@swm/shared/song-list';
import { QUEUE_MAX_LENGTH, type ClientMessage, type QueueItem } from '@swm/shared/protocol';
import { songHold, type SongRoom } from './lazy.ts';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';

const TEXT = {
  en: {
    added: '♪ {n} songs added. The room finds each one on YouTube when its turn comes.',
    full: '♪ The queue is full: {n} songs added.',
    toFind: '♪ Found when it’s next',
    finding: '♪ Looking for it on YouTube…',
    cap: '♪ This room has used up its song lookups for today. Try again tomorrow.',
    quota: '♪ YouTube search is used up for today. Try again tomorrow.',
    busy: '♪ Too many searches right now. Try again in a minute.',
    none: '♪ Not found on YouTube. Add it with different words, or skip it.',
    failed: '♪ The search didn’t work. Try again.',
    off: '♪ YouTube search is off right now.',
    find: 'Find',
    findHint: 'Look for this song on YouTube now',
    found: '♪ From your list: {q}',
    wrong: 'Wrong song?',
    wrongHint: 'Play another YouTube result for this song',
    nowHint: 'From your list: {q}. Play another YouTube result for it',
  },
  tr: {
    added: '♪ {n} şarkı eklendi. Oda her birini sırası gelince YouTube’da bulur.',
    full: '♪ Sıra dolu: {n} şarkı eklendi.',
    toFind: '♪ Sırası gelince bulunur',
    finding: '♪ YouTube’da aranıyor…',
    cap: '♪ Bu oda bugünlük şarkı arama hakkını doldurdu. Yarın tekrar dene.',
    quota: '♪ YouTube araması bugünlük doldu. Yarın tekrar dene.',
    busy: '♪ Şu an çok fazla arama var. Bir dakika sonra tekrar dene.',
    none: '♪ YouTube’da bulunamadı. Farklı yazıp yeniden yapıştır ya da atla.',
    failed: '♪ Arama yapılamadı. Tekrar dene.',
    off: '♪ Bu sunucuda YouTube araması kapalı.',
    find: 'Bul',
    findHint: 'Bu şarkıyı şimdi YouTube’da ara',
    found: '♪ Listenden: {q}',
    wrong: 'Yanlış şarkı mı?',
    wrongHint: 'Bu şarkı için başka bir YouTube sonucu çal',
    nowHint: 'Listenden: {q}. Onun için başka bir YouTube sonucu çal',
  },
} as const;
type TextKey = keyof (typeof TEXT)['en'];
function t(key: TextKey, values: Record<string, string> = {}): string {
  const table: Record<string, string> = lang() === 'tr' ? TEXT.tr : TEXT.en;
  return (table[key] ?? TEXT.en[key]).replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? '');
}

/** The room's context (set when the room starts; the Test Lab may load this chunk before any song arrives). */
function room(): SongRoom {
  if (!songHold.room) throw new Error('song lists need the room');
  return songHold.room;
}

/** The short note under the link box. */
function note(text: string): void {
  const done = document.querySelector<HTMLElement>('#media-done');
  if (!done) return;
  done.textContent = text;
  done.hidden = false;
  setTimeout(() => (done.hidden = true), 5000);
}

/**
 * **The paste entry point** (the room's link box calls it with the raw pasted text; MUS5's screenshot box can too):
 * a song list goes to the queue and the box folds away; anything else goes into the box as words. True when songs
 * were sent.
 */
export function takeSongs(text: string): boolean {
  const sent = addSongList(text) > 0;
  // Sent: a phone's open link box folds away (its ＋ toggle). Not songs: the text goes into the box as words.
  if (sent) document.querySelector<HTMLButtonElement>('#add-toggle[aria-expanded="true"]')?.click();
  else {
    const box = document.querySelector<HTMLInputElement>('#media-input');
    if (box) box.value = text.replace(/\s+/g, ' ').trim();
  }
  return sent;
}

/** The text's songs to the queue as songs still to find. How many were sent; 0 when it is not a song list. */
export function addSongList(text: string): number {
  const songs = songLinesFrom(text);
  if (!songs) return 0;
  const take = songs.slice(0, Math.max(0, QUEUE_MAX_LENGTH - room().queue.length));
  if (!take.length) {
    note(t('full', { n: '0' }));
    return 0;
  }
  room().send({ t: 'songs', list: take });
  note(t(take.length < songs.length ? 'full' : 'added', { n: String(take.length) }));
  return take.length;
}

function small(label: string, hint: string, message: ClientMessage, enabled: boolean): HTMLButtonElement {
  const b = el('button', { type: 'button', class: 'btn small-btn', title: hint }, label);
  b.disabled = !enabled;
  b.addEventListener('click', () => room().send(message));
  return b;
}

/** The second line of a song's queue row: still to find (and why) with "Find", or found with "Wrong song?". */
function songRow(item: QueueItem): HTMLElement {
  const song = item.song!;
  if (item.media.kind === 'song') {
    const miss = song.miss;
    const text = song.finding ? t('finding') : miss ? t(miss) : t('toFind');
    return el(
      'span',
      { class: 'muted small song-row' },
      text,
      miss ? ' ' : '',
      miss && miss !== 'off' ? small(t('find'), t('findHint'), { t: 'song', id: item.id, op: 'find' }, room().can.edit()) : '',
    );
  }
  return el('span', { class: 'muted small song-row' }, t('found', { q: song.q }), el('br'), small(t('wrong'), t('wrongHint'), { t: 'song', id: item.id, op: 'other' }, room().can.edit()));
}

/**
 * The now-playing bar's "♪ Wrong song?" for a song from a list, beside "Next" (no extra line: the video keeps its
 * height); what was pasted is its tooltip. Removed for anything else.
 */
function nowPlaying(item: QueueItem | null): void {
  const bar = document.querySelector<HTMLElement>('#now-playing');
  bar?.querySelector('.song-now')?.remove();
  if (!bar) return;
  if (!item?.song || item.media.kind === 'song') return;
  const b = small(`♪ ${t('wrong')}`, t('nowHint', { q: item.song.q }), { t: 'song', id: item.id, op: 'other' }, room().can.play());
  b.classList.add('song-now');
  b.style.marginLeft = 'auto';
  bar.querySelector('#skip')?.before(b);
}

// Loaded: the queue draws songs' rows and the now-playing bar its button from now on.
if (songHold.room) {
  songHold.room.queue.setSongRow(songRow);
  songHold.room.now = nowPlaying;
  nowPlaying(songHold.room.state()?.item ?? null);
}

/** Test Lab (MUS3): ten classical pieces, the same every time (a local lab server answers made-up matches). */
export const LAB_SONGS: SongLine[] = [
  { q: 'Beethoven – Für Elise' },
  { q: 'Mozart – Eine kleine Nachtmusik' },
  { q: 'Vivaldi – Spring' },
  { q: 'Bach – Air on the G String' },
  { q: 'Pachelbel – Canon in D' },
  { q: 'Debussy – Clair de Lune' },
  { q: 'Satie – Gymnopédie No. 1' },
  { q: 'Grieg – In the Hall of the Mountain King' },
  { q: 'Tchaikovsky – Waltz of the Flowers' },
  { q: 'Chopin – Nocturne Op. 9 No. 2' },
];
const labKeys = new Set(LAB_SONGS.map((s) => s.q));
const fromLab = (item: QueueItem) => !!item.song && labKeys.has(item.song.q);

/** The lab's commands (`songs.<c>`): paste the list (through the same paste step), the state, "Wrong song?", clean up. */
export async function lab(c: string, arg?: string): Promise<string> {
  const r = room();
  const items = () => r.queue.items;
  const state = () => {
    const playing = r.state()?.item ?? null;
    const songs = items().filter(fromLab);
    return {
      queued: songs.length,
      toFind: songs.filter((i) => i.media.kind === 'song').length,
      misses: songs.map((i) => i.song!.miss).filter(Boolean),
      playing: playing?.song ? { q: playing.song.q, pick: playing.song.pick ?? 0, video: playing.media.kind === 'youtube' ? playing.media.id : null } : null,
    };
  };
  // One every 300 ms (the room takes about four commands a second), the last first: the head of the queue changes only
  // at the end, so no song is looked up on the way out.
  const clear = () => {
    const ids = items().filter(fromLab).map((i) => i.id).reverse();
    ids.forEach((id, i) => setTimeout(() => r.send({ t: 'dequeue', id }), i * 300));
    return JSON.stringify({ removed: ids.length });
  };
  if (c === 'paste') {
    const n = Math.min(LAB_SONGS.length, Math.max(2, Number(arg) || LAB_SONGS.length));
    return JSON.stringify({ added: addSongList(LAB_SONGS.slice(0, n).map((s, i) => `${i + 1}. ${s.q}`).join('\n')) });
  }
  if (c === 'wrong') {
    const item = r.state()?.item;
    if (!item?.song) return 'no song plays';
    r.send({ t: 'song', id: item.id, op: 'other' });
    return JSON.stringify({ was: item.song.pick ?? 0 });
  }
  if (c === 'noise') {
    // Misuse check: random pasted text is not a song list, so nothing goes to the queue.
    const noise = [
      'hey did you see the match last night, it was crazy',
      'ok',
      'lol',
      'I will be there in five minutes, wait for me before you start the film please',
      'https://example.com/not-a-song',
    ].join('\n');
    const added = addSongList(noise) + addSongList('just one line - here');
    await new Promise((done) => setTimeout(done, 800));
    const queued = items().filter((i) => /match last night|five minutes|just one line/i.test(i.song?.q ?? '')).length;
    return JSON.stringify({ added, queued });
  }
  if (c === 'skip') {
    // The first lab song that is found plays now (whatever else is queued before it).
    const found = items().find((i) => fromLab(i) && i.media.kind !== 'song');
    if (found) r.send({ t: 'jump', id: found.id });
    return found ? 'jumped' : 'no lab song found yet';
  }
  if (c === 'clear') {
    // After a paste (its Undo) the songs may not be back from the room yet: wait for them, at most 3 s.
    for (let waited = 0; arg === 'wait' && !items().some(fromLab) && waited < 3000; waited += 100) await new Promise((done) => setTimeout(done, 100));
    return clear();
  }
  return JSON.stringify(state());
}
