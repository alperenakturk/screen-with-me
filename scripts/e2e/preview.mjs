// Card OG1: link previews (WhatsApp, Telegram, Discord…) read a room page's og tags without running its scripts. A link
// copied in a Turkish room carries `?lang=tr` and the Worker writes the preview's title and line in Turkish; a plain
// room link keeps the page's English ones. Plain HTTP, no room connection.
const base = (process.argv[2] ?? 'ws://localhost:8787').replace(/^ws/, 'http');
const room = 'og' + Math.random().toString(36).slice(2, 8);
const check = (pass, label, detail) => {
  if (!pass) throw new Error('FAIL: ' + label + ' ' + JSON.stringify(detail));
  console.log('ok  ' + label);
};
const tags = async (url) => {
  const res = await fetch(url);
  const html = await res.text();
  const meta = (key) => (html.match(new RegExp(`property="${key}" content="([^"]*)"`)) || [])[1];
  return { status: res.status, csp: res.headers.get('content-security-policy') ?? '', title: meta('og:title'), line: meta('og:description') };
};
const en = await tags(`${base}/r/${room}`);
check(en.status === 200 && /saved you a seat/.test(en.title ?? '') && /Click the link/.test(en.line ?? ''), 'A plain room link has the English preview', en);
const tr = await tags(`${base}/r/${room}?lang=tr`);
check(tr.status === 200 && /koltuk ayırdım/.test(tr.title ?? '') && /Linke tıkla/.test(tr.line ?? ''), 'A ?lang=tr room link has the Turkish preview', tr);
check(tr.csp !== '' && tr.csp === en.csp, 'The rewritten page keeps the page headers (CSP)', [tr.csp.slice(0, 60), en.csp.slice(0, 60)]);
const other = await tags(`${base}/r/${room}?lang=de`);
check(/saved you a seat/.test(other.title ?? ''), 'Another language falls back to English', other);

// Review 9 (W9-3, W9-4): the headers a change of `_headers` could lose without anyone noticing.
const headers = async (path) => {
  const res = await fetch(`${base}${path}`);
  await res.body?.cancel();
  return { status: res.status, csp: res.headers.get('content-security-policy') ?? '', frame: res.headers.get('x-frame-options') ?? '' };
};
const scripts = (csp) => (csp.match(/script-src ([^;]*)/)?.[1] ?? '').split(' ').filter(Boolean);
const OURS = ["'self'", 'https://www.youtube.com/iframe_api', 'https://www.youtube.com/s/player/'];
for (const path of ['/', `/r/${room}`]) {
  const page = await headers(path);
  check(JSON.stringify(scripts(page.csp)) === JSON.stringify(OURS), `${path === '/' ? 'The home page' : 'The room page'} runs our own scripts and YouTube's two script paths, nothing else (R8-16, W9-3)`, page.csp.slice(0, 200));
  // The extension shows these two inside its layer on a film page.
  check(!/frame-ancestors/.test(page.csp) && page.frame === '', 'and the extension may still show it in its layer', page);
}
const reader = await headers('/ocr/worker.min.js');
check(reader.status === 200 && JSON.stringify(scripts(reader.csp)) === JSON.stringify(["'self'", "'wasm-unsafe-eval'"]) && /default-src 'none'/.test(reader.csp), 'The picture reader\'s worker has its own policy, the only one with WebAssembly (MUS5)', reader);
for (const path of ['/help', '/privacy', '/terms', '/thanks', '/extension']) {
  const page = await headers(path);
  check(page.status === 200 && /frame-ancestors 'none'/.test(page.csp) && page.frame === 'DENY', `${path}: no site may show it in a frame (R8-17)`, page);
}
