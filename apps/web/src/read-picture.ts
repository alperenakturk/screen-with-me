/**
 * Card APP54: the phone app reads a screenshot of a song list with the website's own reader. The app loads this script
 * from a fixed address (`/ocr/read-picture.js`) into a page nobody sees (apps/mobile/src/core/shot-reader.ts) and hands it
 * the picture; the answer is the song lines. The picture stays in that page: nothing here sends anything. That page stands
 * at the app's own address, so `_headers` lets other pages load these files.
 */
import { songLines } from '@swm/shared/shot-lines';
import { canRead, read } from './ui/shot-read.ts';

interface AppPage {
  ReactNativeWebView?: { postMessage(said: string): void };
  readPicture?(data: string, languages: string[]): void;
}
const app = window as unknown as AppPage;
const say = (answer: object) => app.ReactNativeWebView?.postMessage(JSON.stringify(answer));

async function readPicture(data: string, languages: string[]): Promise<void> {
  try {
    const [head = '', letters = ''] = data.split(',');
    const picture = new Blob([Uint8Array.from(atob(letters), (c) => c.charCodeAt(0))], { type: head.slice(5).split(';')[0] ?? '' });
    let told = 0;
    const pieces = await read(picture, languages, (share) => {
      if (share < told + 0.02 && share < 1) return;
      told = share;
      say({ t: 'progress', share });
    }, new URL(import.meta.url).origin);
    say({ t: 'lines', lines: songLines(pieces) });
  } catch {
    say({ t: 'problem' });
  }
}

app.readPicture = (data, languages) => void readPicture(data, languages);
say({ t: canRead() ? 'ready' : 'problem' });
