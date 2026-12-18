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
