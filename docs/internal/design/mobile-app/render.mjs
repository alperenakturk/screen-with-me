// Draws the pictures of this folder from screens.html:
//   node docs/internal/design/mobile-app/render.mjs <path of a Chromium / Chrome binary> [picture ...]
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const here = path.dirname(fileURLToPath(import.meta.url));
const PICTURES = {
  'phone-1-enter': [['first', 'ticket', 'name'], 1330, 916],
  'phone-2-home-room': [['home', 'room', 'cams'], 1330, 916],
  'phone-3-shorts': [['shortA', 'shortChat'], 896, 916],
  'phone-4-find-stub': [['find', 'stubEnd'], 896, 916],
  'phone-5-shorts-faces': [['shortA', 'shortTalk', 'shortMany'], 1330, 916],
  'phone-6-room-states': [['roomChat', 'roomTyping', 'roomMany'], 1330, 916],
  'phone-7-moments': [['roomEmpty', 'paused', 'lost'], 1330, 916],
  'phone-8-safety': [['person', 'report', 'reportNote', 'reportSent'], 1764, 916],
  'phone-9-first-times': [['voice', 'shortHint', 'queue'], 1330, 916],
  'phone-10-sideways': [['land', 'landChat', 'landPaused', 'landLost'], 1804, 896],
  'phone-11-small': [['smallRoom', 'smallShort', 'smallPerson'], 1285, 739],
  'phone-12-settings': [['settings', 'settingsLight', 'settingsDroid'], 1330, 916],
  'phone-13-people': [['cams4', 'cams10', 'people'], 1330, 916],
  'phone-14-large-text': [['roomBig', 'shortBig'], 896, 916],
  'phone-15-small-sheets': [['smallVoice', 'smallReport', 'smallReport2'], 1285, 739],
  'tablet-1-home': [['tHome'], 1252, 892],
  'tablet-2-room': [['tRoom'], 1252, 892],
  'tablet-3-shorts': [['tShort'], 1252, 892],
  'tablet-4-upright': [['tUp'], 892, 1252],
  'tablet-5-cameras': [['tCams'], 1252, 892],
  'tablet-6-shorts-faces': [['tFloat'], 1252, 892],
};
const [chrome, ...only] = process.argv.slice(2);
if (!chrome) throw new Error('give the path of a Chromium binary');
const run = promisify(execFile);
const wanted = Object.entries(PICTURES).filter(([name]) => !only.length || only.includes(name));

async function draw([name, [screens, width, height]]) {
  const page = new URL(`file:///${here.replace(/\\/g, '/').replace(/^\//, '')}/screens.html?s=${screens.join(',')}&w=${width}`);
  const profile = mkdtempSync(path.join(tmpdir(), 'app-designs-')); // one each, so that they can run side by side
  try {
    await run(chrome, ['--headless', '--allow-file-access-from-files', '--hide-scrollbars', '--force-device-scale-factor=1.25', `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`, '--virtual-time-budget=4000', `--screenshot=${path.join(here, `${name}.png`)}`, page.href]);
    console.log(name);
  } finally {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

// Four at a time: quick, and light enough for a laptop.
await Promise.all(Array.from({ length: 4 }, async () => {
  while (wanted.length) await draw(wanted.shift());
}));
