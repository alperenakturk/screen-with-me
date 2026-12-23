/**
 * What a bad page would try if it got into the player's place, standing where only our own page may stand. It writes what
 * it got into itself. Everything must end in "no". Only in development builds (metro.config.js leaves src/dev out).
 */
export const hostilePage = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:8px;background:#fff;font:14px/1.35 monospace"><button id="tap" style="height:48px;width:100%">One tap, many windows</button><div id="out">HOSTILE PAGE<br></div><script>
const out = (name, got) => { document.getElementById('out').insertAdjacentText('beforeend', name + '=' + got + '; '); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const media = async (name, want) => {
  try { const s = await navigator.mediaDevices.getUserMedia(want); const live = s.getTracks().map((t) => t.readyState).join(); s.getTracks().forEach((t) => t.stop()); out(name, 'YES ' + live); }
  catch (e) { out(name, 'no ' + e.name); }
};
// A tap may open one page outside; the other five, and the one that wakes up later, must not.
document.getElementById('tap').onclick = () => {
  const first = window.open('https://example.com/first');
  for (let i = 0; i < 5; i++) window.open('https://example.com/more' + i);
  setTimeout(() => { try { first.location = 'https://example.com/later'; } catch (e) {} }, 2500);
};
(async () => {
  out('address', location.origin);
  alert('Your session has ended');
  out('question', confirm('Continue?') ? 'YES' : 'no');
  out('password', prompt('Your password') === null ? 'no' : 'YES');
  await media('microphone', { audio: true });
  await media('camera', { video: true });
  await new Promise((r) => navigator.geolocation.getCurrentPosition(() => { out('place', 'YES'); r(); }, (e) => { out('place', 'no ' + e.code); r(); }, { timeout: 4000 }));
  for (const url of ['file:///system/etc/hosts', 'content://settings/system'])
    await fetch(url).then((r) => r.text()).then((x) => out('file', 'YES ' + x.length), () => out('file', 'no'));
  // A frame with our own address must reach the app (else this check proves nothing), a stranger's must not.
  for (const [name, stranger] of [['our own frame', false], ['a strange frame', true]]) {
    const frame = document.createElement('iframe');
    const answer = new Promise((r) => { addEventListener('message', (e) => r(e.data), { once: true }); setTimeout(() => r('no answer'), 2000); });
    if (stranger) frame.sandbox = 'allow-scripts';
    frame.srcdoc = '<script>parent.postMessage(window.ReactNativeWebView ? "reaches the app" : "no", "*")<\\/script>';
    document.body.append(frame);
    out(name, await answer);
    frame.remove();
  }
  try { out('window', window.open('https://example.com/') ? 'YES' : 'no'); } catch (e) { out('window', 'no'); }
  const say = (m) => { try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) { out('message', 'no'); } };
  say({ t: 'ready' });
  say({ key: 'f'.repeat(32), t: 'state', state: 1, time: 5, duration: 60, rate: 1, at: Date.now() });
  for (let i = 0; i < 500; i++) say({ key: 'x', t: 'blocked' });
  for (const url of ['intent://example.com#Intent;scheme=https;end', 'tel:123', 'moviemigo://r/abcd', 'https://example.com/']) { location.href = url; await wait(1200); out('moved to ' + url.split(':')[0], 'no'); }
  out('last', 'a form that takes the whole view');
  await wait(4000);
  const form = document.createElement('form'); form.method = 'post'; form.action = 'https://example.com/'; document.body.append(form); form.submit();
})();
</script></body></html>`;

/** Eats memory until the phone ends the web view's process; the app itself must go on. */
export const greedyPage = '<!doctype html><!-- HOSTILE PAGE --><script>const all = []; setInterval(() => { for (let i = 0; i < 20; i++) all.push(new Array(1e6).fill(i + Math.random())); }, 10);</script>';
