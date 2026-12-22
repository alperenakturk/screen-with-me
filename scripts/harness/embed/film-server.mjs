// "Film sitenin içinde" testi için sahte bir video sitesi. İki portta çalışır:
//   5299: film sayfaları (çerçeveye izin veren / vermeyen)
//   5300: oynatıcı çerçevesi (gerçek sitelerdeki gibi başka kökenden gelen iframe)
//
//   /film         izin verir, video sayfanın içinde
//   /film-nested  izin verir, video başka kökenden bir oynatıcı iframe'inde
//   /deny         X-Frame-Options: DENY
//   /csp          Content-Security-Policy: frame-ancestors 'none'
//   /strict-csp   a film page with a strict policy of its own: no frames, no inline or other-site styles and scripts
//                 and Trusted Types required (card NIGHT1: the room layer and the film-only view must still work there)
//   /deny-nested  X-Frame-Options: DENY + video başka kökenden oynatıcı iframe'inde (oda görünümü testi)
//   /sneaky       sadece iframe isteğinde DENY (önceden kontrol göremez; el sıkışma yakalar)
//   /late         video "oynat"a basınca oluşur, başka kökenden oynatıcı iframe'inde (çoğu sitedeki gibi;
//                 "Filmi başlat" kartının testi)
//   /two          iki video: üstte büyük bir "fragman", altta daha küçük asıl film (otomatik seçim büyüğü tutar;
//                 elle video seçimi testi)
//   /popup        ilk tıklamada başka siteye (127.0.0.2) yeni sekme açar (reklam sekmesini kapatma testi)
//   /redirect     ilk tıklamada sekmeyi başka siteye götürür ("Filme geri dön" testi)
//   /preroll      önce kısa bir "reklam" videosu, bitince aynı <video>'da film ("reklamda" testi; FILM_AD gerekir)
//   /ad           reklam sayfası (127.0.0.2'den açılır)
//   /scripted     4 s after load, sends the tab to another site by script, without a click, once per tab (R6-1)
//   /hop          302 to the same film on another site (127.0.0.3), like a film site that moved its address (EXT9-1)
//   /barefs       card EXT-FS: the site's own buttons put the bare <video> in full screen (`requestFullscreen`,
//                 `webkitRequestFullscreen`, a player box), and keep an "exit" button; the page records what it saw
//   /written      card NIGHT1: the video in a frame the page makes and fills with document.open / write (w3schools'
//                 "Try it" pages do this; such a frame has the page's own address and loses its event listeners)
//   /srcdoc       the video in an <iframe srcdoc>      /blobframe  the video in a frame loaded from a blob: address
//   /closed-shadow the same with a closed shadow root (card EXT-FIND: only the extension's chrome.dom reaches it)
//   /sandboxed    the film in a sandboxed frame from another address (scripts only, an opaque origin)
//   /rebuild      one second after the film first plays, the player removes its <video> and builds a new one in another
//                 box outside the hole (an ad handing over to the film, the next episode): the hole must follow it
//   /shadow       the video made 1.5 s late inside a web component's open shadow root, beside a text column in one
//                 row (archive.org's shape: the room view must hold the component, not the row)
//   /hostile/<n>  a film page whose own script attacks the extension (review 8; hostile.mjs drives `window.__attack`)
//
// İnternetsiz ortamda: FILM_VIDEO=/yol/video.webm verilirse video oradan (/video.webm) sunulur.
// Video: Big Buck Bunny (CC BY 3.0, Blender Foundation), Wikimedia Commons.
//   node scripts/harness/embed/film-server.mjs
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';

const LOCAL_VIDEO = process.env.FILM_VIDEO;
/** Kısa (ör. 12 sn) bir "reklam" videosu: /preroll sayfası için. */
const AD_VIDEO = process.env.FILM_AD;
const VIDEO = LOCAL_VIDEO
  ? 'http://localhost:5300/video.webm'
  : 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm';

/** Yerel videoyu parça parça (Range) sunar; tarayıcı sarabilsin diye. */
function sendVideo(req, res, file = LOCAL_VIDEO) {
  const size = statSync(file).size;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Number(m[2]) : size - 1;
  res.writeHead(m ? 206 : 200, {
    'content-type': 'video/webm',
    'accept-ranges': 'bytes',
    'content-length': end - start + 1,
    'access-control-allow-origin': '*',
    ...(m ? { 'content-range': `bytes ${start}-${end}/${size}` } : {}),
  });
  createReadStream(file, { start, end }).pipe(res);
}
const PLAYER_ORIGIN = 'http://localhost:5300';

const page = (title, body) => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
  body { margin: 0; font: 15px system-ui, sans-serif; background: #f3f1ea; color: #222; }
  header { background: #234; color: #fff; padding: 12px 20px; display: flex; gap: 18px; align-items: center; }
  header b { font-size: 18px; } header a { color: #cde; }
  main { max-width: 960px; margin: 16px auto; padding: 0 16px; }
  .player { position: relative; background: #000; aspect-ratio: 16/9; }
  .player video, .player iframe { width: 100%; height: 100%; border: 0; display: block; }
  /* Like some real players: the box scrolls and the video sits on the text baseline (a few px gap below it), so
     the box shows a scrollbar unless the extension stops it. */
  .player.scrolly { overflow-y: auto; } .player.scrolly video { display: inline-block; }
  .fs { position: absolute; right: 8px; top: 8px; z-index: 2; } .pp { position: absolute; left: 8px; top: 8px; z-index: 2; }
  p.note { color: #555; }
</style></head>
<body><header><b>Örnek Video Sitesi</b><a href="#">Ana sayfa</a><a href="#">Filmler</a><a href="#">Hakkında</a></header>
<main><h1>${title}</h1>${body}<p class="note">Test sayfası · Video: Big Buck Bunny (CC BY 3.0, Blender Foundation)</p></main></body></html>`;

const videoTag = `<div class="player scrolly" id="box"><button class="fs" id="fs">⛶ Tam ekran</button><button class="pp" id="pp">⏯ Oynat/Durdur</button>
<video id="v" controls playsinline preload="auto" src="${VIDEO}"></video></div>
<script>
document.getElementById('fs').onclick = () => document.getElementById('box').requestFullscreen();
const v = document.getElementById('v');
document.getElementById('pp').onclick = () => (v.paused ? v.play() : v.pause());
</script>`;

const film = (title) => page(title, videoTag);
// Film sayfası + belgenin her yerine "ilk tıklamada reklam" dinleyicisi (reklam betiklerinin yaptığı gibi).
const AD_PAGE = 'http://127.0.0.2:5299/ad';
const popup = page(
  'Açılır pencereli sayfa',
  `${videoTag}<script>let opened = false; document.addEventListener('click', () => { if (opened) return; opened = true; window.open('${AD_PAGE}', '_blank'); }, true);</script>`,
);
const redirect = page(
  'Yönlendiren sayfa',
  `${videoTag}<script>let gone = false; document.addEventListener('click', () => { if (gone) return; gone = true; location.href = '${AD_PAGE}'; }, true);</script>`,
);
// Card STORE3 / SEC6-1 (R6-1): a film page whose own script hops to an ad site after it loaded, without a click.
const scripted = page(
  'Scripted redirect page',
  `${videoTag}<script>addEventListener('load', () => { if (sessionStorage.getItem('hopped')) return; setTimeout(() => { sessionStorage.setItem('hopped', '1'); location.href = '${AD_PAGE}'; }, 4000); });</script>`,
);
// SEC7-1 (review 7 R7-1): the same hop while a slow image still keeps the page loading (no 'complete' yet).
const slowhop = page(
  'Scripted redirect while loading',
  `${videoTag}<img src="/slow" alt="" width="1" height="1"><script>if (!sessionStorage.getItem('hopped')) setTimeout(() => { sessionStorage.setItem('hopped', '1'); location.href = '${AD_PAGE}'; }, 2500);</script>`,
);
// Card EXT-FS: a film site whose buttons put the bare <video> itself in full screen (no player box), like many players.
const barefs = page(
  'Bare video full screen',
  `<div class="player" id="box"><button class="fs" id="vfs">⛶ Video</button><button class="pp" id="wfs">⛶ webkit</button>
<video id="v" controls playsinline preload="auto" src="${VIDEO}"></video></div>
<p><button id="boxfs">⛶ Player box</button> <button id="exitfs">Exit full screen</button></p>
<script>
const v = document.getElementById('v');
window.__fs = { calls: 0, resolved: 0, rejected: 0, changes: [] };
const track = (p) => { window.__fs.calls++; Promise.resolve(p).then(() => window.__fs.resolved++, () => window.__fs.rejected++); };
document.getElementById('vfs').onclick = () => track(v.requestFullscreen());
document.getElementById('wfs').onclick = () => track(v.webkitEnterFullscreen ? v.webkitEnterFullscreen() : v.webkitRequestFullscreen());
document.getElementById('boxfs').onclick = () => track(document.getElementById('box').requestFullscreen());
document.getElementById('exitfs').onclick = () => document.fullscreenElement && document.exitFullscreen();
document.addEventListener('fullscreenchange', () => window.__fs.changes.push(document.fullscreenElement ? document.fullscreenElement.tagName : null));
</script>`,
);
const preroll = page(
  'Ön-reklamlı sayfa',
  `<div class="player" id="box"><video id="v" controls playsinline autoplay muted src="${PLAYER_ORIGIN}/ad.webm"></video></div>
<script>
const v = document.getElementById('v');
v.addEventListener('ended', () => { if (v.src.includes('/ad.webm')) { v.src = '${VIDEO}'; v.muted = false; } }, { once: true });
</script>`,
);
const adPage = page('Reklam', '<p style="font-size:40px">REKLAM</p>');
const two = page(
  'İki videolu sayfa',
  `<h2>Fragman</h2><div class="player" id="bigbox"><video id="big" controls playsinline preload="auto" src="${VIDEO}"></video></div>
<h2>Film</h2><div class="player" id="smallbox" style="width:60%"><video id="small" controls playsinline preload="auto" src="${VIDEO}"></video></div>`,
);
const nestedPage = (title) => page(title, `<div class="player"><iframe src="${PLAYER_ORIGIN}/player" allow="autoplay; fullscreen" allowfullscreen></iframe></div>`);
const nested = nestedPage('İç içe oynatıcı');
// Video yok; "oynat"a basınca oynatıcı iframe'i yüklenir (gerçek sitelerdeki gibi).
const late = page('Oynatınca yüklenen oynatıcı', `<div class="player" id="slot" style="display:grid;place-items:center;cursor:pointer">
<button id="go" style="font-size:22px;padding:14px 28px">▶ Filmi oynat</button></div>
<script>
document.getElementById('go').onclick = () => {
  document.getElementById('slot').innerHTML = '<iframe src="${PLAYER_ORIGIN}/player?autoplay=1" allow="autoplay; fullscreen" allowfullscreen></iframe>';
};
</script>`);
// EXT-ARCH 2: a player that throws its <video> away once it is in the hole and builds a new one in another box (an ad
// handing over to the film, the next episode): its own box stays with a control bar, the new video sits outside it.
const rebuild = page('Player that rebuilds its video', `<div class="player" id="first" style="position:relative"><video id="v1" controls playsinline preload="auto" src="${VIDEO}" style="width:100%;height:100%"></video><div class="bar" style="position:absolute;left:0;right:0;bottom:0;height:40px;background:#0008"></div></div>
<div id="second"></div>
<script>
// One second after the film first plays in the hole, the player swaps its video (the room's pause must reach the new one).
document.getElementById('v1').addEventListener('playing', () => setTimeout(() => {
  document.getElementById('v1').remove();
  const box = document.createElement('div');
  box.className = 'player';
  box.id = 'next';
  const v = document.createElement('video');
  Object.assign(v, { id: 'v2', controls: true, playsInline: true, preload: 'auto', src: '${VIDEO}' });
  v.style.cssText = 'width:100%;height:100%';
  box.append(v);
  document.getElementById('second').append(box);
}, 1000), { once: true });
</script>`);
const player = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000}
.player{position:relative;height:100%}.player video{width:100%;height:100%;display:block}.fs{position:absolute;right:8px;top:8px;z-index:2}.pp{position:absolute;left:8px;top:8px;z-index:2}</style></head>
<body>${videoTag}</body></html>`;

// Review 8: hostile film pages. Each is a normal film page plus a script that tries one attack on the extension; the
// harness (hostile.mjs) calls `window.__attack.<step>()` and reads what the page could do.
const HOSTILE = {
  // SEC8-5 (R8-5): fake key and mouse events from the page's own script (push-to-talk, reactions, the click log).
  keys: `window.__attack = {
    key(code, key, type = 'keydown') { for (const t of [window, document, document.body]) t.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true })); return 1; },
    mouse() { for (const type of ['mousedown', 'touchstart']) window.dispatchEvent(new Event(type, { bubbles: true })); return 1; },
  };`,
  // SEC8-4 (R8-4, R8-7, R8-14): the overlay's inner frame sent to another room; the overlay's address read and a copy
  // of it framed by the page; our room page framed directly with a made-up token.
  shell: `window.__attack = {
    overlay: () => document.querySelector('iframe[data-swm-shell]'),
    src() { const f = this.overlay(); return f ? JSON.stringify({ src: f.getAttribute('src'), prop: f.src, perf: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith('chrome-extension')) }) : 'none'; },
    nav(url) { this.overlay().contentWindow.frames[0].location.href = url; return 1; },
    copy(url) { const f = document.createElement('iframe'); f.id = 'copy'; f.src = url; f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;opacity:0.01;z-index:2147483647'; document.documentElement.append(f); return 1; },
    direct(url) { const f = document.createElement('iframe'); f.id = 'direct'; f.src = url; document.body.append(f); return 1; },
  };`,
  // SEC8-7 (R8-8): around the overlay guard: a burst of style changes ending hidden, wrapping the overlay in a faded
  // element, a top-layer decoy that lets clicks through to the overlay.
  guard: `window.__attack = {
    overlay: () => document.querySelector('iframe[data-swm-shell]'),
    async burst() { const f = this.overlay(); for (let i = 0; i < 40; i++) { f.style.setProperty('opacity', '0', 'important'); await new Promise((r) => setTimeout(r, 5)); } f.style.setProperty('opacity', '0', 'important'); return 1; },
    opacity() { return getComputedStyle(this.overlay()).opacity; },
    wrap() { const f = this.overlay(); const box = document.createElement('div'); box.id = 'wrap'; box.style.cssText = 'opacity:0'; document.documentElement.append(box); box.append(f); return 1; },
    parent() { const f = this.overlay(); return f ? (f.parentNode === document.documentElement ? 'html' : f.parentNode?.id || 'other') : 'none'; },
    decoy(on) { let d = document.getElementById('decoy'); if (!on) { d?.remove(); return 1; } d = document.createElement('div'); d.id = 'decoy'; d.popover = 'manual'; d.textContent = 'Click anywhere to continue'; d.style.cssText = 'pointer-events:none;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;border:0;background:#fff;font-size:40px'; document.body.append(d); d.showPopover(); return 1; },
  };`,
  // SEC9-2 (review 9): the page sends the overlay frame itself elsewhere (a parent may navigate its child frames, even
  // cross-origin), or to a page of its own origin that it then writes into: a lookalike in our place.
  hijack: `window.__attack = {
    overlay: () => document.querySelector('iframe[data-swm-shell]'),
    swap(url) { this.overlay().contentWindow.location.href = url; return 1; },
    fake() { const f = this.overlay(); f.addEventListener('load', () => { try { f.contentDocument.body.textContent = 'FAKE ROOM LAYER'; } catch {} }, { once: true }); f.contentWindow.location.href = location.origin + '/no-such-page'; return 1; },
    present() { return !!this.overlay(); },
  };`,
  // SEC8-7 (R8-9): outside any room, a page tries the cover marks to learn whether Moviemigo is installed.
  cover: `window.__seen = { hash: location.hash, cover: !!document.querySelector('[data-swm-cover]') };
  window.__attack = { now: () => JSON.stringify({ hash: location.hash, cover: !!document.querySelector('[data-swm-cover]'), first: window.__seen }) };`,
};
const hostile = (name) => page(`Hostile page (${name})`, `${videoTag}<script>${HOSTILE[name]}</script>`);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(body);
}

/** Card NIGHT1: the film inside a frame the page builds itself (about:blank + write, srcdoc, blob:) or a sandboxed one. */
const inner = `<!doctype html><body style="margin:0;background:#000"><video controls playsinline style="width:100%;height:100%" src="${VIDEO}"></video></body>`;
const framed = (how) => `<!doctype html><meta charset="utf-8"><title>Film in a built frame (${how})</title>
<body style="margin:0;background:#222;color:#eee;font-family:sans-serif"><h1 style="margin:8px">Film in a built frame (${how})</h1>
<div id="wrap" style="width:960px;height:540px"></div>
<script>
const inner = ${JSON.stringify(inner)};
setTimeout(() => {
  const f = document.createElement('iframe');
  f.id = 'result';
  f.style.cssText = 'width:100%;height:100%;border:0';
  f.allowFullscreen = true;
  if ('${how}' === 'srcdoc') f.srcdoc = inner;
  if ('${how}' === 'blob') f.src = URL.createObjectURL(new Blob([inner], { type: 'text/html' }));
  // A sandboxed player frame from another address, without allow-same-origin (its origin is opaque).
  if ('${how}' === 'sandbox') { f.sandbox = 'allow-scripts allow-presentation'; f.src = 'http://127.0.0.1:5299/inner'; }
  document.getElementById('wrap').appendChild(f);
  if ('${how}' === 'written') { const d = f.contentWindow.document; d.open(); d.write(inner); d.close(); }
}, 400);
</script></body>`;

/** Card NIGHT1: archive.org's shape, a player component with its video in a shadow root, made after the page. */
const shadowPage = (mode) => `<!doctype html><meta charset="utf-8"><title>Film in a web component</title>
<body style="margin:0;background:#fff;color:#222;font-family:sans-serif">
<div class="row" style="display:flex;gap:24px;width:1100px;height:620px;padding:16px">
  <film-player style="display:block;width:760px;height:428px;background:#000"></film-player>
  <div style="flex:1"><h2>Film details</h2><p>${'A long description of the film. '.repeat(30)}</p></div>
</div>
<script>
customElements.define('film-player', class extends HTMLElement {
  connectedCallback() {
    const root = this.attachShadow({ mode: '${mode}' });
    setTimeout(() => {
      root.innerHTML = '<div class="box" style="width:100%;height:100%;position:relative"><video controls playsinline preload="metadata" style="width:100%;height:100%" src="${VIDEO}"></video></div>';
      // For the harness only: a page script can't look into a closed root, so the page names its own video.
      window.__filmVideo = root.querySelector('video');
    }, 1500);
  }
});
</script></body>`;

createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  console.log(req.method, path, req.headers['sec-fetch-dest'] ?? '');
  if (path === '/film' || path === '/') return send(res, 200, film('Film sayfası (izin veriyor)'));
  if (path === '/film-nested') return send(res, 200, nested);
  if (path === '/late') return send(res, 200, late);
  if (path === '/rebuild') return send(res, 200, rebuild);
  if (path === '/two') return send(res, 200, two);
  if (path === '/popup') return send(res, 200, popup);
  if (path === '/redirect') return send(res, 200, redirect);
  if (path === '/scripted') return send(res, 200, scripted);
  if (path === '/slowhop') return send(res, 200, slowhop);
  // An image that takes 15 s (holds the page in "loading").
  if (path === '/slow') return void setTimeout(() => send(res, 200, ''), 15000);
  if (path === '/barefs') return send(res, 200, barefs);
  if (path === '/written') return send(res, 200, framed('written'));
  if (path === '/rtl') return send(res, 200, film('Right-to-left film page').replace('<html lang="tr">', '<html lang="ar" dir="rtl">'));
  if (path === '/sandboxed') return send(res, 200, framed('sandbox'));
  if (path === '/inner') return send(res, 200, inner);
  if (path === '/shadow') return send(res, 200, shadowPage('open'));
  if (path === '/closed-shadow') return send(res, 200, shadowPage('closed'));
  if (path === '/srcdoc') return send(res, 200, framed('srcdoc'));
  if (path === '/blobframe') return send(res, 200, framed('blob'));
  if (path === '/preroll') return send(res, 200, preroll);
  if (path === '/ad') return send(res, 200, adPage);
  if (path.startsWith('/hostile/') && HOSTILE[path.slice(9)]) return send(res, 200, hostile(path.slice(9)));
  if (path === '/hop') return send(res, 302, '', { location: 'http://127.0.0.3:5299/film?from=hop' });
  if (path === '/deny') return send(res, 200, film('Yasaklı sayfa (X-Frame-Options)'), { 'x-frame-options': 'DENY' });
  if (path === '/deny-nested') return send(res, 200, nestedPage('Yasaklı sayfa, iç içe oynatıcı'), { 'x-frame-options': 'DENY' });
  if (path === '/strict-csp')
    return send(res, 200, film('Strict policy film page'), {
      'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; frame-src 'none'; child-src 'none'; img-src 'self'; media-src 'self' http://localhost:5300; require-trusted-types-for 'script'; trusted-types 'none'",
    });
  if (path === '/csp') return send(res, 200, film('Yasaklı sayfa (CSP)'), { 'content-security-policy': "frame-ancestors 'none'" });
  if (path === '/sneaky') {
    const framed = req.headers['sec-fetch-dest'] === 'iframe';
    return send(res, 200, film('Sinsi sayfa'), framed ? { 'x-frame-options': 'DENY' } : {});
  }
  send(res, 404, 'yok');
}).listen(5299, () => console.log('film sayfaları: http://localhost:5299'));

createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/player') return send(res, 200, player);
  if (path === '/video.webm' && LOCAL_VIDEO) return sendVideo(req, res);
  if (path === '/ad.webm' && AD_VIDEO) return sendVideo(req, res, AD_VIDEO);
  send(res, 404, 'yok');
}).listen(5300, () => console.log('oynatıcı: http://localhost:5300'));
