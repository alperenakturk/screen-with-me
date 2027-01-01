/**
 * Card MUS5: reads the text of a picture in the browser (Tesseract.js, Apache-2.0, a lazy chunk). The picture never
 * leaves the device: it is drawn on a canvas here and handed to a worker from our own address; the worker, its engine
 * and the language data come from `/ocr/` on our own site (scripts/ocr-files.mjs), never from a CDN. The language data
 * is not kept in the browser's storage (`cacheMethod: 'none'`); the browser's normal file cache serves a second use.
 * English always; Turkish too when the site or the browser speaks Turkish.
 */
import type Tesseract from 'tesseract.js';
import Tesseract_ from 'tesseract.js/dist/tesseract.esm.min.js';
import type { ShotPiece } from '@swm/shared/shot-lines';

/** Longest side the reader gets: enough for phone screenshots (3× pixels), quick on a laptop. */
const MAX_SIDE = 2600;
/** Smaller pictures are enlarged: the reader wants text at least ~20 px tall. */
const MIN_WIDTH = 1000;

let worker: Promise<Tesseract.Worker> | null = null;
let workerLangs = '';

/** Can this browser read pictures at all? (WebAssembly, workers, a canvas.) */
export function canRead(): boolean {
  return typeof WebAssembly === 'object' && typeof Worker === 'function' && !!document.createElement('canvas').getContext;
}

function getWorker(langs: string[], progress: (share: number) => void, site: string): Promise<Tesseract.Worker> {
  const key = langs.join('+');
  if (worker && workerLangs === key) return worker;
  void worker?.then((w) => w.terminate()).catch(() => {});
  workerLangs = key;
  const base = `${site}/ocr`;
  worker = Tesseract_.createWorker(langs, 1, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    // A page of another address (the phone app's) may not begin our worker, only one of its own that loads ours.
    workerBlobURL: site !== location.origin,
    cacheMethod: 'none',
    logger: (m: Tesseract.LoggerMessage) => {
      // Loading is the first half of the bar, reading the second (see `read`).
      if (m.status !== 'recognizing text') progress(Math.min(0.5, (m.progress ?? 0) * 0.5));
    },
  }).catch((error: unknown) => {
    worker = null;
    throw error;
  });
  return worker;
}

/** The picture on a canvas, grey, dark mode turned light (the reader likes dark text on light). */
async function prepare(image: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(image);
  let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (bitmap.width * scale < MIN_WIDTH) scale = Math.min(2.5, MIN_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    const grey = 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!;
    px[i] = px[i + 1] = px[i + 2] = grey;
    sum += grey;
  }
  if (sum / (px.length / 4) < 128) for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 255 - px[i]!;
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/**
 * The text pieces in a picture: each line the reader found, split where its words are far apart (a table's columns
 * are separate pieces). `progress` gets 0…1. `site`: where the reader's files are.
 */
export async function read(image: Blob, langs: string[], progress: (share: number) => void = () => {}, site = location.origin): Promise<ShotPiece[]> {
  const canvas = await prepare(image);
  const w = await getWorker(langs, progress, site);
  progress(0.5);
  // Reading has no progress of its own worth showing per word; a slow tick keeps the bar moving.
  let share = 0.5;
  const tick = setInterval(() => progress((share = Math.min(0.95, share + 0.03))), 400);
  try {
    // PSM 11 (sparse text): every bit of text on its own, which suits app screens better than page layout.
    await w.setParameters({ tessedit_pageseg_mode: '11' as Tesseract.PSM, preserve_interword_spaces: '1' });
    const { data } = await w.recognize(canvas, {}, { blocks: true, text: false });
    progress(1);
    return pieces(data);
  } finally {
    clearInterval(tick);
  }
}

function pieces(page: Tesseract.Page): ShotPiece[] {
  const out: ShotPiece[] = [];
  for (const block of page.blocks ?? []) {
    for (const para of block.paragraphs) {
      for (const line of para.lines) {
        const h = line.bbox.y1 - line.bbox.y0;
        let run: Tesseract.Word[] = [];
        const flush = () => {
          if (!run.length) return;
          out.push({
            text: run.map((word) => word.text).join(' '),
            conf: run.reduce((sum, word) => sum + word.confidence, 0) / run.length,
            x0: Math.min(...run.map((word) => word.bbox.x0)),
            y0: Math.min(...run.map((word) => word.bbox.y0)),
            x1: Math.max(...run.map((word) => word.bbox.x1)),
            y1: Math.max(...run.map((word) => word.bbox.y1)),
          });
          run = [];
        };
        for (const word of line.words) {
          const last = run[run.length - 1];
          if (last && word.bbox.x0 - last.bbox.x1 > h * 2) flush();
          run.push(word);
        }
        flush();
      }
    }
  }
  return out;
}

/** Ends the worker (the box closed): its memory goes back. */
export function stop(): void {
  void worker?.then((w) => w.terminate()).catch(() => {});
  worker = null;
  workerLangs = '';
}
