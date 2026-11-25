// PNL0 probe panel: the checklist the owner fills in, plus the mic, PiP, permission and tab tools.
const Q = [
  ['1 · Opening / Açma'],
  ['1a', 'Clicking the toolbar icon opens this panel (one click). / Araç çubuğundaki simgeye tek tık bu paneli açıyor.'],
  ['1b', 'On the test video page, "Open panel" opens it. / Test videosu sayfasında "Paneli aç" açıyor.'],
  ['1c', 'On plyr.io or videojs.com, the yellow page button opens it. / plyr.io ya da videojs.com\'da sarı sayfa düğmesi açıyor.'],
  ['1d', 'On plyr.io or videojs.com, the blue card button opens it. / Mavi kart düğmesi açıyor.'],
  ['2 · Fullscreen / Tam ekran'],
  ['2a', 'Press F11: the panel stays visible. / F11: panel görünür kalıyor.'],
  ['2b', '"Window fullscreen" button: the panel stays visible. / "Pencere tam ekran" düğmesi: panel görünür kalıyor.'],
  ['2c', 'Player ⛶ fullscreen (test video, plyr.io, videojs.com): the panel stays visible. / Oynatıcının ⛶ tam ekranında panel görünür kalıyor.'],
  ['2d', 'The mini window opens (button below). / Mini pencere açılıyor (aşağıdaki düğme).', 'pip'],
  ['2e', 'With the mini window open, go to player ⛶ fullscreen: the mini window stays on top. / Mini pencere açıkken ⛶ tam ekranda mini pencere üstte kalıyor.'],
  ['3 · Microphone / Mikrofon'],
  ['3a', 'Pressing "Test mic" shows a permission prompt. Write its text. / "Mikrofonu dene" bir izin sorusu çıkarıyor. Yazısını yaz.', 'mic'],
  ['3b', 'The green bar moves when you talk. / Konuşunca yeşil çubuk oynuyor.'],
  ['3c', 'Only if 3a/3b failed: after "Allow in a tab", the bar moves here. / Sadece 3a/3b olmadıysa: "Sekmede izin ver"den sonra çubuk oynuyor.'],
  ['4 · Permissions / İzinler'],
  ['4a', 'chrome://extensions → this probe → Details: write what "Permissions" and "Site access" say. / Ayrıntılar\'da "İzinler" ve "Site erişimi" ne yazıyor, yaz.'],
  ['4b', '"Ask for wikipedia.org" shows a prompt. Write its text. / "wikipedia.org iste" bir soru çıkarıyor. Yazısını yaz.', 'perm'],
  ['4c', 'Load the "all-urls" folder too: write its Details "Permissions" text. / "all-urls" klasörünü de yükle; Ayrıntılar\'daki "İzinler" yazısını yaz.'],
  ['5 · Size and tabs / Boyut ve sekmeler'],
  ['5a', 'Drag the panel edge as narrow and as wide as it goes (the numbers at the top record it). / Panel kenarını en dar ve en geniş hale sürükle (üstteki sayılar kaydeder).'],
  ['5b', 'Switch to another tab: the panel stays open. / Başka sekmeye geç: panel açık kalıyor.'],
  ['5c', 'Press "Only this tab", then switch tabs: the panel hides on other tabs and comes back here. / "Sadece bu sekme"ye bas, sekme değiştir: panel diğer sekmelerde gizleniyor, burada geri geliyor.', 'pertab'],
];

const state = { answers: {}, wmin: Infinity, wmax: 0, notes: {} };
const $ = (id) => document.getElementById(id);
const save = () => chrome.storage.local.set({ pnl0: state });

function browserName() {
  if (navigator.brave) return 'Brave';
  const brands = navigator.userAgentData?.brands?.map((b) => b.brand) || [];
  const real = brands.find((b) => !/Chromium|Not/i.test(b)) || brands.find((b) => /Chromium/.test(b)) || 'unknown';
  if (/OPR\//.test(navigator.userAgent)) return 'Opera';
  return real.replace('Google ', '').replace('Microsoft ', '');
}
const version = () => (navigator.userAgent.match(/(?:Chrome|Edg|OPR)\/([\d.]+)/) || [])[1] || '?';
const variant = () => (chrome.runtime.getManifest().host_permissions || []).includes('<all_urls>') ? 'all-urls' : 'optional';

function tools(kind, box) {
  const add = (label, fn) => { const b = document.createElement('button'); b.className = 'tool'; b.textContent = label; b.onclick = fn; box.append(b); return b; };
  const out = document.createElement('div'); out.className = 'info';
  if (kind === 'pip') {
    add('Open mini window / Mini pencere aç', async () => {
      if (!window.documentPictureInPicture) { out.textContent = 'documentPictureInPicture: not available'; return; }
      try {
        const pip = await documentPictureInPicture.requestWindow({ width: 280, height: 160 });
        pip.document.body.style.cssText = 'margin:0;font:14px system-ui;background:#0e1220;color:#eef;padding:10px';
        const p = pip.document.createElement('div');
        p.textContent = 'Mini window: is it on top of fullscreen? / Mini pencere: tam ekranın üstünde mi?';
        const c = pip.document.createElement('div'); c.style.fontSize = '28px';
        pip.document.body.append(p, c);
        const t = setInterval(() => { c.textContent = new Date().toLocaleTimeString(); }, 500);
        pip.addEventListener('pagehide', () => clearInterval(t));
        out.textContent = 'opened ✓';
      } catch (e) { out.textContent = 'error: ' + e.name + ' ' + e.message; }
    });
  }
  if (kind === 'mic') {
    const meter = document.createElement('div'); meter.id = 'meter'; meter.innerHTML = '<div id="bar"></div>';
    add('Test mic / Mikrofonu dene', async () => {
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        out.textContent = 'mic ✓ ' + (st.getAudioTracks()[0]?.label || '');
        const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 512;
        ctx.createMediaStreamSource(st).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const x of buf) m = Math.max(m, Math.abs(x - 128)); $('bar').style.width = Math.min(100, m * 1.6) + '%'; requestAnimationFrame(tick); };
        tick();
      } catch (e) { out.textContent = 'error: ' + e.name + ' ' + e.message; }
    });
    add('Allow in a tab / Sekmede izin ver', () => chrome.tabs.create({ url: 'mic.html' }));
    box.append(meter);
  }
  if (kind === 'perm') {
    add('Ask for wikipedia.org / wikipedia.org iste', () => {
      // A fixed site outside the probe's required hosts, so the browser really asks.
      chrome.permissions.request({ origins: ['https://*.wikipedia.org/*'] })
        .then((ok) => { out.textContent = 'wikipedia.org: ' + (ok ? 'granted ✓' : 'refused'); })
        .catch((e) => { out.textContent = 'error: ' + e.message; });
    });
    add('Give it back / Geri ver', () => chrome.permissions.remove({ origins: ['https://*.wikipedia.org/*'] }).then(() => { out.textContent = 'removed'; }));
  }
  if (kind === 'pertab') {
    add('Only this tab / Sadece bu sekme', async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.sidePanel.setOptions({ tabId: tab.id, path: 'panel.html', enabled: true });
      await chrome.sidePanel.setOptions({ enabled: false });
      out.textContent = 'per-tab on (tab ' + tab.id + ')';
    });
    add('All tabs again / Tekrar tüm sekmeler', async () => {
      await chrome.sidePanel.setOptions({ path: 'panel.html', enabled: true });
      out.textContent = 'global again';
    });
  }
  box.append(out);
}

function render() {
  const list = $('list'); list.textContent = '';
  for (const [id, text, kind] of Q) {
    if (!text) { const h = document.createElement('h2'); h.textContent = id; list.append(h); continue; }
    const box = document.createElement('div'); box.className = 'q';
    const t = document.createElement('div'); t.className = 't'; t.textContent = id + ' · ' + text;
    const y = document.createElement('button'); y.textContent = '✅'; y.setAttribute('aria-label', id + ' yes');
    const n = document.createElement('button'); n.textContent = '❌'; n.setAttribute('aria-label', id + ' no');
    const paint = () => { y.className = state.answers[id] === 'yes' ? 'on y' : ''; n.className = state.answers[id] === 'no' ? 'on n' : ''; };
    y.onclick = () => { state.answers[id] = state.answers[id] === 'yes' ? undefined : 'yes'; paint(); save(); };
    n.onclick = () => { state.answers[id] = state.answers[id] === 'no' ? undefined : 'no'; paint(); save(); };
    const note = document.createElement('input'); note.placeholder = 'note (optional) / not (isteğe bağlı)';
    note.value = state.notes[id] || ''; note.oninput = () => { state.notes[id] = note.value; save(); };
    paint();
    box.append(t, y, document.createTextNode(' '), n, note);
    if (kind) tools(kind, box);
    list.append(box);
  }
}

function width() {
  const w = window.innerWidth;
  state.wmin = Math.min(state.wmin, w); state.wmax = Math.max(state.wmax, w);
  $('w').textContent = w; $('wmin').textContent = state.wmin; $('wmax').textContent = state.wmax;
  save();
}

async function showTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  $('tab').textContent = tab ? '#' + tab.id + ' ' + (tab.title || '(no title access)') : '?';
}

$('openvideo').onclick = () => chrome.tabs.create({ url: 'video.html' });
$('copy').onclick = () => {
  const lines = [`PNL0 probe · ${browserName()} ${version()} · ${navigator.platform} · variant ${variant()}`,
    `panel width min ${state.wmin} / max ${state.wmax} px`,
    `documentPictureInPicture: ${'documentPictureInPicture' in window ? 'yes' : 'no'}`];
  for (const [id, text] of Q) {
    if (!text) continue;
    const a = state.answers[id] === 'yes' ? '✅' : state.answers[id] === 'no' ? '❌' : '–';
    lines.push(`${id} ${a}${state.notes[id] ? ' · ' + state.notes[id] : ''}`);
  }
  const txt = lines.join('\n');
  navigator.clipboard.writeText(txt).then(() => { $('copied').textContent = 'Copied ✓ / Kopyalandı ✓'; },
    () => { $('copied').textContent = txt; });
};
$('reset').onclick = () => { state.answers = {}; state.notes = {}; state.wmin = Infinity; state.wmax = 0; save(); render(); width(); };

chrome.storage.local.get('pnl0').then(({ pnl0 }) => {
  if (pnl0) Object.assign(state, pnl0, { wmin: pnl0.wmin ?? Infinity });
  $('who').textContent = `${browserName()} ${version()} · variant ${variant()}`;
  render(); width(); showTab();
});
window.addEventListener('resize', width);
chrome.tabs.onActivated.addListener(showTab);
chrome.tabs.onUpdated.addListener(showTab);
