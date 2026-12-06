// Card MUS5: makes the synthetic playlist screenshots the screenshot reader is tested with. Each one is a page drawn
// to look like a music app's list (phone dark, phone light with numbers, a video-music app with "Song • Artist" lines
// and times, a computer table with an album column), in an English and a Turkish app language, with made-up songs from
// songs.json. No real app's art, logo or font. Writes samples/<name>.png and samples/expected.json; the bundled Test
// Lab sample is apps/web/public/lab/ocr-sample.png (a copy of one of them).
//   NODE_PATH=$(npm root -g) node scripts/harness/ocr-list/make-samples.cjs
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, writeFileSync, copyFileSync } = require('node:fs');
const { join } = require('node:path');

const HERE = __dirname;
const OUT = join(HERE, 'samples');
mkdirSync(OUT, { recursive: true });
const songs = JSON.parse(readFileSync(join(HERE, 'songs.json'), 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const COVERS = ['#e0565b', '#3d8bd9', '#46b37a', '#c48a2c', '#8a5cc9', '#d45fa0', '#2fa7a0', '#7a8a99', '#b5533c', '#5b6fd6'];
const UI = {
  en: { list: 'Playlist', name: 'Weekend Mix', meta: 'Made for you · 10 songs, 38 min', shuffle: 'Shuffle', play: 'Play', album: 'Album', title: 'Title', added: 'Date added', song: 'Song', days: '2 days ago' },
  tr: { list: 'Çalma listesi', name: 'Hafta Sonu', meta: 'Senin için · 10 şarkı, 38 dk', shuffle: 'Karıştır', play: 'Çal', album: 'Albüm', title: 'Başlık', added: 'Eklenme tarihi', song: 'Şarkı', days: '2 gün önce' },
};
const time = (i) => `${2 + (i % 3)}:${String((i * 17) % 60).padStart(2, '0')}`;

const LAYOUTS = {
  // A phone app in dark mode: cover, white title, grey artist (sometimes with an "E" box), ⋯ on the right.
  phoneDark: (ui, list) => ({
    viewport: { width: 390, height: 844 },
    html: `<body style="margin:0;background:#121212;color:#fff;font:15px Inter,sans-serif">
      <div style="height:250px;background:linear-gradient(#4a3b6b,#121212);padding:60px 18px 0;box-sizing:border-box">
        <div style="font-size:12px;color:#bbb">${ui.list}</div>
        <div style="font:700 30px Inter,sans-serif;margin:6px 0">${esc(ui.name)}</div>
        <div style="font-size:12px;color:#aaa">${esc(ui.meta)}</div>
        <div style="display:flex;gap:12px;margin-top:22px"><span style="background:#2b2b2b;border-radius:16px;padding:6px 14px;font-size:13px">${ui.shuffle}</span><span style="margin-left:auto;background:#3c9;color:#000;border-radius:50%;width:44px;height:44px;display:grid;place-items:center">▶</span></div>
      </div>
      ${list.slice(0, 9).map(([artist, title], i) => `<div style="display:flex;align-items:center;gap:12px;padding:8px 18px">
        <div style="width:50px;height:50px;background:${COVERS[i]};flex:none"></div>
        <div style="flex:1;min-width:0"><div style="font-size:16px">${esc(title)}</div>
        <div style="font-size:13px;color:#a7a7a7;margin-top:3px">${i % 3 === 1 ? '<span style="background:#a7a7a7;color:#121212;font-size:9px;padding:0 3px;border-radius:2px;margin-right:5px">E</span>' : ''}${esc(artist)}</div></div>
        <div style="color:#a7a7a7">⋯</div></div>`).join('')}
    </body>`,
  }),
  // A phone app in light mode with track numbers and thin lines between rows.
  phoneLight: (ui, list) => ({
    viewport: { width: 390, height: 844 },
    html: `<body style="margin:0;background:#fff;color:#111;font:15px 'DejaVu Sans',sans-serif">
      <div style="padding:54px 20px 12px;text-align:center">
        <div style="width:150px;height:150px;margin:0 auto 12px;background:linear-gradient(135deg,#f6a,#fa6);border-radius:8px"></div>
        <div style="font:700 21px 'DejaVu Sans',sans-serif">${esc(ui.name)}</div>
        <div style="color:#e0245e;font-size:16px;margin:4px 0">${esc(ui.list)}</div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:10px"><span style="background:#f2f2f2;color:#e0245e;border-radius:9px;padding:9px 34px">▶ ${ui.play}</span><span style="background:#f2f2f2;color:#e0245e;border-radius:9px;padding:9px 30px">${ui.shuffle}</span></div>
      </div>
      ${list.slice(0, 9).map(([artist, title], i) => `<div style="display:flex;align-items:center;gap:14px;padding:7px 20px">
        <div style="width:18px;color:#999;text-align:right">${i + 1}</div>
        <div style="flex:1;min-width:0;border-bottom:1px solid #e5e5e5;padding-bottom:7px"><div style="font-size:16px">${esc(title)}</div>
        <div style="font-size:13px;color:#8a8a8a;margin-top:2px">${esc(artist)}</div></div></div>`).join('')}
    </body>`,
  }),
  // A video-music app: "Song • Artist • time" under the title.
  videoMusic: (ui, list) => ({
    viewport: { width: 412, height: 860 },
    html: `<body style="margin:0;background:#030303;color:#fff;font:15px Inter,sans-serif">
      <div style="padding:40px 16px 18px"><div style="font:700 26px Inter,sans-serif">${esc(ui.name)}</div><div style="color:#aaa;font-size:13px;margin-top:6px">${esc(ui.meta)}</div></div>
      ${list.slice(0, 10).map(([artist, title], i) => `<div style="display:flex;align-items:center;gap:14px;padding:9px 16px">
        <div style="width:56px;height:56px;border-radius:4px;background:${COVERS[(i + 4) % 10]};flex:none"></div>
        <div style="flex:1;min-width:0"><div style="font-size:16px">${esc(title)}</div>
        <div style="font-size:13px;color:#aaa;margin-top:4px">${ui.song} • ${esc(artist)} • ${time(i)}</div></div>
        <div style="color:#aaa;font-size:18px">⋮</div></div>`).join('')}
    </body>`,
  }),
  // A computer app's table: #, cover + title over artist, album, date added, time.
  desktopTable: (ui, list) => ({
    viewport: { width: 1366, height: 768 },
    html: `<body style="margin:0;background:#181818;color:#fff;font:14px Inter,sans-serif">
      <div style="padding:30px 32px 18px;display:flex;gap:24px;align-items:end;background:linear-gradient(#2d5a7b,#181818)">
        <div style="width:160px;height:160px;background:linear-gradient(135deg,#7bd,#36a)"></div>
        <div><div style="font-size:13px">${ui.list}</div><div style="font:800 56px Inter,sans-serif">${esc(ui.name)}</div><div style="color:#ccc">${esc(ui.meta)}</div></div>
      </div>
      <div style="display:grid;grid-template-columns:40px 1.4fr 1fr 160px 60px;color:#aaa;padding:8px 32px;border-bottom:1px solid #333;font-size:13px"><div>#</div><div>${ui.title}</div><div>${ui.album}</div><div>${ui.added}</div><div>⏱</div></div>
      ${list.slice(0, 8).map(([artist, title], i) => `<div style="display:grid;grid-template-columns:40px 1.4fr 1fr 160px 60px;align-items:center;padding:6px 32px;color:#b3b3b3">
        <div>${i + 1}</div>
        <div style="display:flex;gap:12px;align-items:center"><div style="width:40px;height:40px;background:${COVERS[i]}"></div><div><div style="color:#fff;font-size:15px">${esc(title)}</div><div style="font-size:13px;margin-top:2px">${esc(artist)}</div></div></div>
        <div>${esc(title.split(' ').slice(0, 2).join(' '))}</div><div>${ui.days}</div><div>${time(i)}</div></div>`).join('')}
    </body>`,
  }),
};

(async () => {
const browser = await chromium.launch();
const expected = {};
for (const [layout, make] of Object.entries(LAYOUTS)) {
  for (const lang of ['en', 'tr']) {
    // English app language with English songs; Turkish app language with Turkish songs; plus one mixed.
    const list = songs[lang];
    const { viewport, html } = make(UI[lang], list);
    const page = await browser.newPage({ viewport, deviceScaleFactor: viewport.width < 600 ? 3 : 1 });
    await page.setContent(`<!doctype html><meta charset="utf-8">${html}`);
    const name = `${layout}-${lang}`;
    await page.screenshot({ path: join(OUT, `${name}.png`) });
    await page.close();
    const shown = await countRows(layout);
    expected[name] = list.slice(0, shown).map(([artist, title]) => `${artist} – ${title}`);
  }
}
// Not a song list (owner, 6 Dec 2026): a drawn photo (sky, sun, hills) with one caption. It must say "No song list found
// in this picture" and add nothing.
{
  const page = await browser.newPage({ viewport: { width: 480, height: 600 } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0;height:600px;background:linear-gradient(#7fb6e8,#f3d9a4 60%,#5d8a4a 60%,#3f6b33);position:relative;font:600 22px Inter,sans-serif">
    <div style="position:absolute;left:300px;top:90px;width:110px;height:110px;border-radius:50%;background:#ffe27a"></div>
    <div style="position:absolute;left:-60px;top:330px;width:420px;height:200px;border-radius:50%;background:#4f7d3e"></div>
    <div style="position:absolute;left:24px;bottom:22px;color:#fff;text-shadow:0 1px 3px #0008">Sunday at the lake</div></body>`);
  await page.screenshot({ path: join(OUT, 'nolist.png') });
  await page.close();
}
await browser.close();
writeFileSync(join(OUT, 'expected.json'), `${JSON.stringify(expected, null, 2)}\n`);
mkdirSync(join(HERE, '../../../apps/web/public/lab'), { recursive: true });
copyFileSync(join(OUT, 'phoneDark-en.png'), join(HERE, '../../../apps/web/public/lab/ocr-sample.png'));
copyFileSync(join(OUT, 'nolist.png'), join(HERE, '../../../apps/web/public/lab/ocr-nolist.png'));
console.log(`wrote ${Object.keys(expected).length} samples to ${OUT}`);
})();

function countRows(layout) {
  return { phoneDark: 9, phoneLight: 9, videoMusic: 10, desktopTable: 8 }[layout];
}
