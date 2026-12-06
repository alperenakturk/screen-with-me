/**
 * Card MUS5 (lazy, loaded only after someone picks, pastes or drops a picture): "📷 Songs from a screenshot". A
 * screenshot of a playlist from any music app becomes song lines: the picture is read on this device (ui/shot-read.ts,
 * it never leaves the device), the lines (@swm/shared/shot-lines) show in a box the person can fix, and "Add" hands
 * them to the room as if they had been pasted (the song list, card MUS3). More screenshots of a long list add their
 * lines below. A browser that can't read pictures says so plainly (use a computer, or paste the names).
 */
import { songLines, SHOT_LINES_MAX } from '@swm/shared/shot-lines';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { loadChunk } from './lazy.ts';
import './shot-list.css';

const TEXT = {
  en: {
    title: '📷 Songs from a screenshot',
    close: 'Close',
    stays: 'The picture stays on your device.',
    first: 'Getting ready… the first time takes a few seconds.',
    reading: 'Reading the song names…',
    check: 'Check the names: one song per line. Fix or delete anything that looks wrong.',
    count: '{n} songs',
    one: '1 song',
    add: 'Add {n} to the queue',
    addOne: 'Add 1 to the queue',
    more: '＋ Another screenshot',
    pick: 'Pick a screenshot',
    none: 'No song list found in this picture. Try a sharper screenshot of the list, or paste the song names.',
    cant: "This browser can't read pictures. Try on a computer, or paste the song names into the box.",
    failed: "The picture couldn't be read. Try again, try on a computer, or paste the song names.",
    max: 'At most {n} songs at once.',
    label: 'Song names, one per line',
    paste: 'Paste or type the song names, one per line (Artist – Title).',
  },
  tr: {
    title: '📷 Ekran görüntüsünden şarkılar',
    close: 'Kapat',
    stays: 'Resim cihazından çıkmaz.',
    first: 'Hazırlanıyor… ilk sefer birkaç saniye sürer.',
    reading: 'Şarkı adları okunuyor…',
    check: 'Adlara bir bak: her satıra bir şarkı. Yanlış görüneni düzelt ya da sil.',
    count: '{n} şarkı',
    one: '1 şarkı',
    add: '{n} şarkıyı sıraya ekle',
    addOne: '1 şarkıyı sıraya ekle',
    more: '＋ Bir ekran görüntüsü daha',
    pick: 'Ekran görüntüsü seç',
    none: 'Bu resimde şarkı listesi bulunamadı. Listenin daha net bir ekran görüntüsünü dene ya da şarkı adlarını yapıştır.',
    cant: 'Bu tarayıcı resimleri okuyamıyor. Bilgisayardan dene ya da şarkı adlarını kutuya yapıştır.',
    failed: 'Resim okunamadı. Yeniden dene, bilgisayardan dene ya da şarkı adlarını yapıştır.',
    max: 'Bir seferde en çok {n} şarkı.',
    label: 'Şarkı adları, her satıra bir tane',
    paste: 'Şarkı adlarını yapıştır ya da yaz, her satıra bir tane (Sanatçı – Şarkı).',
  },
};
type Key = keyof typeof TEXT.en;
const tx = (key: Key, n?: number) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace('{n}', String(n ?? ''));

/** Turkish data too when the site or the browser speaks Turkish (song names keep their ş, ğ, ı). */
const langs = () => (lang() === 'tr' || navigator.languages.some((l) => l.toLowerCase().startsWith('tr')) ? ['eng', 'tur'] : ['eng']);

let open: { backdrop: HTMLElement; addImage: (image: Blob) => Promise<string[]>; area: HTMLTextAreaElement } | null = null;

/**
 * Opens the box (or, when it is open, adds this picture's lines to it); with no picture (MUS2's "Paste the song
 * names"), empty for pasted names. Fewer than two song-like lines (a photo, a random screenshot): "No song list found in
 * this picture" and nothing is added. `onAdd` gets the edited lines as one text,
 * one song per line. Resolves with the lines this picture gave (the Test Lab reads them).
 */
export function openShotList(image: Blob | null, onAdd: (text: string) => void = handToAddBox): Promise<string[]> {
  if (open?.backdrop.isConnected) return image ? open.addImage(image) : (open.area.focus(), Promise.resolve([]));
  const area = el('textarea', { class: 'shot-lines', rows: '9', spellcheck: 'false', 'aria-label': tx('label') }) as HTMLTextAreaElement;
  // The picture is drawn on a canvas (no address made from the file).
  const thumb = el('canvas', { class: 'shot-thumb', 'aria-hidden': 'true', hidden: '' }) as HTMLCanvasElement;
  const status = el('p', { class: 'shot-status muted', role: 'status' });
  const bar = el('div', { class: 'shot-bar', 'aria-hidden': 'true' }, el('span'));
  const count = el('span', { class: 'shot-count muted small' });
  const add = el('button', { type: 'button', class: 'btn primary', 'data-shot': 'add' }) as HTMLButtonElement;
  const more = el('button', { type: 'button', class: 'btn', 'data-shot': 'more' }, tx('more')) as HTMLButtonElement;
  const close = el('button', { type: 'button', class: 'icon-btn shot-close', 'aria-label': tx('close'), title: tx('close') }, '✕');
  const picker = el('input', { type: 'file', accept: 'image/*', hidden: '' }) as HTMLInputElement;
  const dialog = el(
    'div',
    { class: 'shot-dialog card', role: 'dialog', 'aria-modal': 'true', 'aria-label': tx('title') },
    el('div', { class: 'dialog-head' }, el('h3', {}, tx('title')), close),
    el('div', { class: 'shot-body' }, thumb, el('div', { class: 'shot-main' }, status, bar, area, el('p', { class: 'muted small shot-hint' }, tx('check'), ' ', tx('stays')))),
    el('div', { class: 'shot-foot' }, count, more, add),
    picker,
  );
  const backdrop = el('div', { class: 'dialog-backdrop shot-backdrop' }, dialog);
  document.body.append(backdrop);

  const lines = () => area.value.split('\n').map((l) => l.trim()).filter(Boolean);
  const refresh = () => {
    const n = lines().length;
    count.textContent = n > SHOT_LINES_MAX ? tx('max', SHOT_LINES_MAX) : n === 1 ? tx('one') : tx('count', n);
    count.classList.toggle('shot-over', n > SHOT_LINES_MAX);
    add.textContent = n === 1 ? tx('addOne') : tx('add', n);
    add.disabled = n === 0 || n > SHOT_LINES_MAX || busy;
  };
  let busy = false;
  const setBusy = (on: boolean, text = '') => {
    busy = on;
    dialog.classList.toggle('shot-busy', on);
    bar.hidden = !on;
    status.textContent = text;
    status.hidden = !text;
    more.disabled = on;
    refresh();
  };
  const progress = (share: number) => {
    (bar.firstElementChild as HTMLElement).style.width = `${Math.round(share * 100)}%`;
    if (share >= 0.5 && busy) status.textContent = tx('reading');
  };

  const addImage = async (image: Blob): Promise<string[]> => {
    void drawThumb(thumb, image);
    setBusy(true, tx('first'));
    progress(0);
    const reader = await loadChunk(() => import('./shot-read.ts'));
    if (!reader || !reader.canRead()) {
      setBusy(false, tx('cant'));
      return [];
    }
    try {
      const found = songLines(await reader.read(image, langs(), progress));
      const before = lines();
      const fresh = found.filter((line) => !before.includes(line));
      area.value = [...before, ...fresh].join('\n');
      setBusy(false, found.length ? '' : tx('none'));
      if (found.length) {
        // Start at the first new song (the top for the first picture), not at the end where focus puts the caret.
        const at = before.length ? area.value.indexOf(fresh[0] ?? '') : 0;
        area.focus({ preventScroll: true });
        area.setSelectionRange(Math.max(0, at), Math.max(0, at));
        area.scrollTop = before.length ? area.scrollHeight : 0;
      }
      return found;
    } catch {
      setBusy(false, tx('failed'));
      return [];
    }
  };

  const end = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
    open = null;
    void loadChunk(() => import('./shot-read.ts')).then((reader) => reader?.stop());
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && document.querySelector('.dialog-backdrop:last-of-type') === backdrop) {
      event.preventDefault();
      event.stopPropagation();
      end();
    }
  };
  document.addEventListener('keydown', onKey, true);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop && !busy) end();
  });
  close.addEventListener('click', end);
  area.addEventListener('input', refresh);
  more.addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    const file = picker.files?.[0];
    picker.value = '';
    if (file) void addImage(file);
  });
  add.addEventListener('click', () => {
    const text = lines().join('\n');
    if (!text) return;
    end();
    onAdd(text);
  });
  open = { backdrop, addImage, area };
  refresh();
  if (image) return addImage(image);
  // Card MUS2 "Paste the song names": the same box, empty, waiting for the names.
  status.textContent = tx('paste');
  bar.hidden = true;
  area.focus();
  return Promise.resolve([]);
}

/** A small copy of the picture beside the lines (`data-n` counts pictures, for the harness). */
async function drawThumb(canvas: HTMLCanvasElement, image: Blob): Promise<void> {
  try {
    const bitmap = await createImageBitmap(image);
    const scale = Math.min(1, 440 / bitmap.width);
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    canvas.hidden = false;
  } catch {
    canvas.hidden = true;
  }
  canvas.dataset.n = String(Number(canvas.dataset.n ?? 0) + 1);
}

/** The room's 📷 picker changed: its picture opens the box (the picker is emptied, so the same file can be picked again). */
export function pickFrom(picker: HTMLInputElement): void {
  const file = picker.files?.[0];
  picker.value = '';
  if (file) void openShotList(file);
}

/**
 * "Add": the lines go to MUS3's song list (`takeSongs` in its lazy chunk, the same entry a paste in the add box uses):
 * they join the queue as songs still to find. Not a song list there (one line): the text waits in the add box.
 */
function handToAddBox(text: string): void {
  void loadChunk(() => import('./song-list.ts')).then((m) => m?.takeSongs(text));
}

/**
 * Test Lab (`ocr.sample`): the bundled sample screenshot (made-up songs) through the box; how many lines came out
 * right. `nolist`: a picture with no song list (a photo with one caption), which must add nothing. The box closes after
 * the answer (a lab sweep runs every command and must get the keys back), unless the argument has `open`.
 */
export async function labSample(arg?: string): Promise<string> {
  const want = [
    'Alex Rivers – Night Drive',
    'The Paper Lanterns – Golden Hour Again',
    'Mira Stone – Count the Stars',
    'Blue Harbor – Slow Motion Summer',
    'Sam Holloway – Coffee at Midnight',
    'Juniper & June – Letters I Never Sent',
    'Northbound Kids – Running Through Rain',
    'Lena Park – Paper Planes',
    'Echo Valley – Where the River Bends',
  ];
  const nolist = arg?.includes('nolist') ?? false;
  const keep = arg?.includes('open') ?? false;
  const image = await (await fetch(nolist ? '/lab/ocr-nolist.png' : '/lab/ocr-sample.png')).blob();
  const started = performance.now();
  const lines = await openShotList(image);
  const ms = Math.round(performance.now() - started);
  const close = () => {
    if (!keep) document.querySelector<HTMLButtonElement>('.shot-dialog .shot-close')?.click();
  };
  if (nolist) {
    const said = document.querySelector('.shot-status')?.textContent ?? '';
    const box = document.querySelector<HTMLTextAreaElement>('.shot-lines')?.value ?? '';
    close();
    return JSON.stringify({ lines: lines.length, boxEmpty: !box.trim(), said, ok: lines.length === 0 && !box.trim() && said === tx('none'), ms });
  }
  const right = want.filter((line) => lines.includes(line)).length;
  close();
  return JSON.stringify({ lines: lines.length, right: `${right}/${want.length}`, ms, langs: langs() });
}

/**
 * Test Lab (`ocr.paste`, card MUS6): pastes the bundled sample screenshot into the link box as a person would (Ctrl+V),
 * so the room's own paste path opens the box; waits for it to read and answers what came out. `nolist`: the picture
 * with no song list. `drop`: drops it on the box instead. The box closes after the answer unless the argument has `open`.
 */
export async function labPaste(arg?: string): Promise<string> {
  const box = document.querySelector<HTMLInputElement>('#media-input');
  if (!box) return 'no link box';
  const nolist = arg?.includes('nolist') ?? false;
  const blob = await (await fetch(nolist ? '/lab/ocr-nolist.png' : '/lab/ocr-sample.png')).blob();
  const data = new DataTransfer();
  data.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
  const before = document.querySelector<HTMLElement>('.shot-thumb')?.dataset.n ?? '0';
  const drop = arg?.includes('drop') ?? false;
  box.dispatchEvent(drop ? new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }) : new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  const started = performance.now();
  // Read when this picture shows and the box is no longer busy (at most a minute: the first read loads the reader).
  while (performance.now() - started < 60000) {
    const n = document.querySelector<HTMLElement>('.shot-thumb')?.dataset.n ?? '0';
    if (n !== before && !document.querySelector('.shot-busy')) break;
    await new Promise((done) => setTimeout(done, 200));
  }
  const lines = (document.querySelector<HTMLTextAreaElement>('.shot-lines')?.value ?? '').split('\n').filter((l) => l.trim());
  const said = document.querySelector('.shot-status')?.textContent ?? '';
  const opened = !!document.querySelector('.shot-dialog');
  if (!arg?.includes('open')) document.querySelector<HTMLButtonElement>('.shot-dialog .shot-close')?.click();
  const ms = Math.round(performance.now() - started);
  if (nolist) return JSON.stringify({ via: drop ? 'drop' : 'paste', opened, lines: lines.length, said, ok: opened && lines.length === 0 && said === tx('none'), ms });
  return JSON.stringify({ via: drop ? 'drop' : 'paste', opened, lines: lines.length, ok: opened && lines.length >= 9, ms });
}
