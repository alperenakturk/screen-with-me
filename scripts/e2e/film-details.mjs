// Card FILM1: "Find film details". The room keeps only a TMDB id per item, set by the host for a film page or a video
// file (never YouTube); a guest is refused; everyone gets it, a late joiner in the welcome; the host can remove it. The
// HTTP routes: status answers, a bad id or empty title is refused, and against a local lab server (no TMDB_TOKEN) the
// search and details come from the made-up films. Nothing here makes a real TMDB call: on live (no lab) the routes are
// only checked for their refusals and their answer shape, never with a title.
const base = process.argv[2] ?? 'ws://localhost:8787';
const http = base.replace(/^ws/, 'http');
const local = /\/\/(localhost|127\.0\.0\.1)[:/]/.test(base);
const room = 'filmdetails' + Math.random().toString(36).slice(2, 8);
const ok = (c, m, x) => {
  if (!c) throw new Error('FAIL: ' + m + (x === undefined ? '' : ' ' + JSON.stringify(x)));
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function client(hello) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, ...hello })));
  const wait = async (pred, label, ms = 15000) => {
    for (let t = 0; t < ms; t += 50) {
      const i = inbox.findIndex(pred);
      if (i >= 0) return inbox.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('timeout ' + label);
  };
  const send = (m) => ws.send(JSON.stringify(m));
  const close = () => new Promise((r) => (ws.readyState === WebSocket.CLOSED ? r() : (ws.addEventListener('close', () => r()), ws.close())));
  return { ws, inbox, wait, send, close };
}

const alex = client({ name: 'Alex', cid: 'filmAlex12345' });
await alex.wait((m) => m.t === 'welcome', 'welcome');
const sam = client({ name: 'Sam', cid: 'filmSam123456' });
await sam.wait((m) => m.t === 'welcome', 'welcome Sam');

alex.send({ t: 'enqueue', media: { kind: 'html5', url: 'https://example.com/video/the-lighthouse-keeper.mp4' } });
const loaded = await sam.wait((m) => m.t === 'state' && m.state.item?.media.kind === 'html5', 'file loaded');
const file = loaded.state.item;
ok(!('film' in file), 'a new item has no film');
alex.send({ t: 'enqueue', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' } });
const queued = await alex.wait((m) => m.t === 'queue' && m.queue.some((q) => q.media.kind === 'youtube'), 'youtube queued');
const yt = queued.queue.find((q) => q.media.kind === 'youtube');
await sleep(300);
ok(!alex.inbox.concat(sam.inbox).some((m) => m.t === 'film'), 'no film message before anyone asks');

sam.send({ t: 'film', itemId: file.id, film: 900001 });
await sam.wait((m) => m.t === 'error' && m.code === 'not_host', 'guest refused');
ok(true, 'a guest cannot set the film');
alex.send({ t: 'film', itemId: yt.id, film: 900001 });
await alex.wait((m) => m.t === 'error' && m.code === 'bad_message', 'youtube refused');
ok(true, 'never for a YouTube item');
alex.send({ t: 'film', itemId: file.id, film: 1.5 });
await alex.wait((m) => m.t === 'error' && m.code === 'bad_message', 'bad id refused');
ok(true, 'a bad id is refused');

alex.send({ t: 'film', itemId: file.id, film: 900001 });
const set = await sam.wait((m) => m.t === 'film', 'film to Sam');
ok(set.itemId === file.id && set.film === 900001, 'the host sets it; everyone gets the id');
ok(Object.keys(set).sort().join() === 'film,itemId,t', 'only the id goes on the wire', set);
alex.send({ t: 'film', itemId: file.id, film: 900002 });
await alex.wait((m) => m.t === 'error' && m.code === 'rate_limited', 'second film too soon');
ok(true, 'a new film within 10 s is refused (security R5-2)');

const kim = client({ name: 'Kim', cid: 'filmKim123456' });
const kimHello = await kim.wait((m) => m.t === 'welcome', 'welcome Kim');
ok(kimHello.state.item?.film === 900001, 'a late joiner gets it with the item', kimHello.state.item);

alex.send({ t: 'chat', text: 'What a film' });
await alex.wait((m) => m.t === 'chat', 'chat');
alex.send({ t: 'recap' });
const recap = await alex.wait((m) => m.t === 'recap', 'recap');
ok(recap.recap.films?.at(-1) === 900001, 'the recap carries the confirmed film', recap.recap.films);

alex.send({ t: 'film', itemId: file.id, film: null });
const removed = await kim.wait((m) => m.t === 'film', 'removed');
ok(removed.film === null, 'the host removes it for everyone');

// HTTP routes.
const status = await (await fetch(`${http}/api/film/status`)).json();
ok(typeof status.on === 'boolean', 'status answers', status);
ok((await fetch(`${http}/api/film/movie?id=abc`)).status === 400, 'a bad id is refused');
ok((await fetch(`${http}/api/film/search`, { method: 'POST', body: 'q=%20%7C%20', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).status === 400, 'an empty title is refused');
ok((await fetch(`${http}/api/film/search`, { method: 'GET' })).status === 405, 'search takes POST only');
ok((await fetch(`${http}/api/film/search`, { method: 'POST', body: 'q=x', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/x-www-form-urlencoded' } })).status === 403, 'another site is refused');
if (local && status.on) {
  const found = await (await fetch(`${http}/api/film/search?hl=en`, { method: 'POST', body: 'q=' + encodeURIComponent('Watch The Lighthouse Keeper (2019) – Example Films'), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).json();
  ok(found.query === 'The Lighthouse Keeper (2019)' && found.items[0]?.id === 900001, 'the title is cleaned and searched (fake TMDB)', found);
  const details = await (await fetch(`${http}/api/film/movie?id=900001&hl=en`)).json();
  ok(details.film?.genres.length > 0 && details.film.similar.length === 3, 'details with genres and 3 films like it (fake TMDB)', details);
}

await Promise.all([alex.close(), sam.close(), kim.close()]);
console.log('film details: all checks passed');
