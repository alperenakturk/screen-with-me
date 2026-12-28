// Card SRC1: the ⠿ Sources picker beside the link box, on a computer (English) and on a phone's 🔍 Search tab
// (Turkish). Card SRC2: ⠿ opens "What are we watching?" (12 big tiles, chips, Esc, arrow keys; the video's place, a
// sheet on a phone; card SRC-DOCK: a loaded Vimeo / YouTube video moves to the side panel meanwhile, the same player,
// YouTube ≥ 200 × 200, nothing over it, back on close, a hidden side panel shown for the time), the empty room's "🔍 Search a video" opens it too. Card SR2: a result row plays on a tap, its "＋ Queue" button queues without playing (the list stays open),
// and the ♪ TikTok tile opens TikTok, then "📋 Paste and play" plays the copied link. Vimeo's answers are stubbed in the browser (the real route needs the VIMEO_TOKEN secret; without it the
// server says "off", which the last part checks), and the web search's tab never leaves this machine.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/sources/run.cjs [http://localhost:8787] [out-dir]
const { chromium, devices } = require('playwright');
const { phoneReady } = require('../phone-ready.cjs');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};
const TIKTOK_LINK = 'https://www.tiktok.com/@scout2015/video/6718335390845095173';
const VIMEO_ITEMS = [
  { id: '76979871', title: 'A short film about light', user: 'Studio North Collective of Independent Filmmakers', duration: 182, thumb: null },
  { id: '22439234', title: 'Mountains at dawn', user: 'Alex', duration: 3725, thumb: null },
];

(async () => {
  const browser = await chromium.launch();

  async function run(label, options, lang, phone) {
    const ctx = await browser.newContext(options);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: SITE });
    // Card SRC-DOCK: YouTube's stand-in (CI4), so the docked player is there without YouTube's servers.
    await fakeYouTube(ctx);
    await ctx.addInitScript((l) => {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', l);
      localStorage.setItem('opt:autoInvite', '0');
    }, lang);
    // Nothing reaches the web search engine or Vimeo's player from this machine.
    await ctx.route(/www\.google\.com\/search|player\.vimeo\.com|i\.vimeocdn\.com|www\.tiktok\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title>' }));
    let stubVimeo = true;
    await ctx.route('**/api/vimeo/status', (route) => (stubVimeo ? route.fulfill({ json: { on: true } }) : route.fallback()));
    let searched = null;
    await ctx.route('**/api/vimeo/search', (route) => {
      if (!stubVimeo) return route.fallback();
      searched = { method: route.request().method(), body: route.request().postData(), url: route.request().url() };
      return route.fulfill({ json: { items: VIMEO_ITEMS } });
    });
    const page = await ctx.newPage();
    const room = `src${Math.random().toString(36).slice(2, 8)}`;
    await page.goto(`${SITE}/r/${room}?debug=1`);
    await page.fill('#name', label === 'computer' ? 'Alex' : 'Sam');
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room');
    // Card SET1: an empty room opens with YouTube search ready: on a computer the box has the focus (no keyboard on a
    // phone). Card SET1b: a room with a video loaded doesn't (scripts/harness/keys).
    const ready = await page
      .waitForFunction(() => document.activeElement?.id === 'media-input', null, { timeout: phone ? 2500 : 6000 })
      .then(() => true)
      .catch(() => false);
    check(phone ? !ready : ready, `${label}: the room opens with the search box ${phone ? 'not focused (no keyboard popping up)' : 'focused'}`);
    await page.waitForTimeout(800);
    const showSearch = async () => {
      await phoneReady(page);
      if (phone && !(await page.isVisible('#media-input'))) await page.click('#ph-tab-search');
    };
    await showSearch();

    // 1. ⠿ beside the box opens three tiles; YouTube is the default.
    const button = await page.evaluate(() => {
      const b = document.getElementById('media-sources');
      const r = b?.getBoundingClientRect();
      const box = document.getElementById('media-input').getBoundingClientRect();
      return b ? { name: b.getAttribute('aria-label'), w: r.width, h: r.height, near: Math.abs(r.top - box.top) < 4 || r.top >= box.bottom - 2, onScreen: r.left >= 0 && r.right <= innerWidth } : null;
    });
    check(!!button && button.w >= (phone ? 44 : 24) && button.h >= (phone ? 44 : 24) && button.near && button.onScreen, `${label}: ⠿ sits beside the search box, big enough`, JSON.stringify(button));
    const picker = async () => JSON.parse((await page.evaluate(async () => (await window.__swmLab.run('sources.picker')).text)).replace(/^[^{]*/, ''));
    const ALL = 'youtube,shorts,videos,tiktok,vimeo,ytmusic,radio,link,web,extension,games,both';
    // The empty room's "🔍 Search a video" opens the picker (on a phone after the Search tab shows).
    if (phone) await page.click('#ph-tab-room');
    await page.click(phone ? '#empty-search' : '#empty-sources');
    await page.waitForSelector('#sources-pop:not([hidden]) .sources-tile');
    const fromEmpty = await picker();
    check(fromEmpty.open && fromEmpty.placement === (phone ? 'sheet' : 'video'), `${label}: the empty room's "🔍 Search a video" opens the picker (${phone ? 'a sheet' : "the video's place"})`, JSON.stringify(fromEmpty));
    await page.keyboard.press('Escape');
    await showSearch();
    await page.click('#media-sources');
    await page.waitForSelector('#sources-pop:not([hidden]) .sources-tile');
    const pop = await picker();
    const extra = await page.evaluate(() => {
      const p = document.getElementById('sources-pop');
      const r = p.getBoundingClientRect();
      const bar = document.querySelector('.ph-tabs')?.getBoundingClientRect();
      const floor = bar && bar.height > 0 ? bar.top : innerHeight;
      return { aboveBar: r.bottom <= floor + 1, sideways: document.documentElement.scrollWidth > innerWidth + 1, focused: document.activeElement?.dataset.source, pressed: [...p.querySelectorAll('[aria-pressed="true"]')].map((b) => b.dataset.source ?? b.dataset.chip), web: p.querySelector('[data-source="web"]').textContent, logos: p.querySelectorAll('img, svg').length };
    });
    await page.screenshot({ path: `${OUT}/sources-${label}-${lang}.png` });
    check(pop.tiles.join() === ALL && pop.onScreen && !pop.scrolls && extra.aboveBar && !extra.sideways && pop.smallestTile >= (phone ? 56 : 72) && pop.cols === (phone ? 3 : 4), `${label}: "What are we watching?" shows 12 big tiles (UI6d: no Podcasts; APP31: Pick together), ${phone ? 3 : 4} a row, on screen, no scrollbar`, JSON.stringify({ pop, extra }));
    check(extra.focused === 'youtube' && extra.pressed.join() === 'all,youtube' && extra.logos === 0, `${label}: YouTube is the source in use (✓, focused), chip "All", no brand logos`, JSON.stringify(extra));
    const words = lang === 'tr' ? /Web’de ara/ : /Search the web/;
    check(words.test(extra.web), `${label}: the tiles are in ${lang === 'tr' ? 'Turkish' : 'English'}`, extra.web);
    // Chips filter; Games shows under All only.
    await page.click('.srcp-chip[data-chip="music"]');
    const music = await picker();
    await page.click('.srcp-chip[data-chip="shorts"]');
    const shorts = await picker();
    check(music.tiles.join() === 'ytmusic,radio' && shorts.tiles.join() === 'shorts,tiktok' && music.chip === 'music', `${label}: the chips filter the tiles (Music, Shorts)`, `${music.tiles} | ${shorts.tiles}`);
    await page.click('.srcp-chip[data-chip="all"]');
    // Card SRC3: 📻 Radio holds the place the "Dailymotion · Coming" tile had; 🔗 names music and live links too.
    const soon = await picker();
    const lines = await page.evaluate(() => ['radio', 'link'].map((id) => document.querySelector(`.sources-tile[data-source="${id}"]`)?.textContent ?? ''));
    check(soon.open && /Live stations|Canlı istasyonlar/.test(lines[0]) && /music|müzik/.test(lines[1]), `${label}: the 📻 Radio tile and the 🔗 tile's "video, music or live link"`, JSON.stringify(lines));
    // Card UI4: the block sits in the middle of its place (not at the top with space below); one "Subscription
    // services · Coming" row names no service and explains itself.
    check(Math.abs(soon.balance.top - soon.balance.bottom) <= 24, `${label}: the picker's block is centred in its place`, JSON.stringify(soon.balance));
    await page.click('.srcp-subs');
    const subs = await picker();
    const named = /Netflix|Prime|Disney|HBO|Max|Hulu|Apple|Paramount|BluTV|Exxen|Gain|Tabii|MUBI/i;
    check(subs.open && /Subscription services|Abonelik hizmetleri/.test(subs.subs) && !named.test(subs.subs + subs.note) && /extension|eklenti/.test(subs.note), `${label}: "Subscription services · Coming" names no service and says how it will work`, JSON.stringify({ subs: subs.subs, note: subs.note }));
    // Arrow keys move in 2-D; Esc closes and gives the focus back to ⠿.
    await page.focus('.sources-tile[data-source="youtube"]');
    await page.keyboard.press('ArrowDown');
    const down = await page.evaluate(() => document.activeElement?.dataset.source);
    await page.keyboard.press('ArrowRight');
    const right = await page.evaluate(() => document.activeElement?.dataset.source);
    await page.keyboard.press('Escape');
    const esc = await page.evaluate(() => ({ hidden: document.getElementById('sources-pop').hidden, focus: document.activeElement?.id, expanded: document.getElementById('media-sources').getAttribute('aria-expanded') }));
    check(down === (phone ? 'tiktok' : 'vimeo') && right === (phone ? 'vimeo' : 'ytmusic') && esc.hidden && esc.focus === 'media-sources' && esc.expanded === 'false', `${label}: arrow keys move in 2-D, Esc closes and focus goes back to ⠿`, JSON.stringify({ down, right, esc }));
    // An action tile: ▶ Video feed opens the feed window on its tab.
    await page.click('#media-sources');
    await page.click('.sources-tile[data-source="videos"]');
    const feedOpen = await page.waitForSelector('#feed-window', { timeout: 5000 }).then(() => true).catch(() => false);
    check(feedOpen && (await page.isHidden('#sources-pop')), `${label}: ▶ Video feed closes the picker and opens the feed window`);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#feed-window', { state: 'detached', timeout: 3000 }).catch(() => {});
    if (await page.isVisible('#feed-close').catch(() => false)) await page.click('#feed-close');
    await showSearch();
    await page.click('#media-sources');
    await page.waitForSelector('#sources-pop:not([hidden])');

    // 2. Vimeo: the pick lasts for this page; card SET1: a reload is back on YouTube (the pick is never remembered, an
    // old remembered one is removed). Words search Vimeo; a result plays in our Vimeo player.
    await page.click('.sources-tile[data-source="vimeo"]');
    const placeholder = await page.getAttribute('#media-input', 'placeholder');
    check(/Vimeo/.test(placeholder), `${label}: the box now says it searches Vimeo`, placeholder);
    await page.evaluate(() => localStorage.setItem('searchSource', 'vimeo'));
    await page.reload();
    await page.waitForSelector('.room');
    await page.waitForTimeout(600);
    await showSearch();
    const oldPick = await page.evaluate(() => localStorage.getItem('searchSource'));
    const fresh = JSON.parse((await page.evaluate(async () => (await window.__swmLab.run('sources.state')).text)).replace(/^[^{]*/, ''));
    check(fresh.source === 'youtube' && oldPick === null && !/Vimeo/.test(await page.getAttribute('#media-input', 'placeholder')) && fresh.focused === !phone, `${label}: after a reload the search is YouTube again, the old remembered pick is removed`, JSON.stringify(fresh));
    await page.click('#media-sources');
    await page.waitForSelector('#sources-pop:not([hidden])');
    await page.click('.sources-tile[data-source="vimeo"]');
    await page.fill('#media-input', 'light film');
    await page.press('#media-input', 'Enter');
    await page.waitForSelector('#search-results .search-row', { timeout: 8000 }).catch(() => {});
    const rows = await page.evaluate(() => [...document.querySelectorAll('#search-results .search-row .search-title')].map((n) => n.textContent));
    await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-vimeo.png` });
    check(rows.length === 2 && rows[0] === VIMEO_ITEMS[0].title, `${label}: Vimeo results show`, JSON.stringify(rows));
    // QA26 (27 Nov sweep): a long channel name takes the ellipsis; the length beside it always shows whole.
    const tails = await page.evaluate(() =>
      [...document.querySelectorAll('#search-results .search-meta')].map((m) => {
        const tail = m.querySelector('.search-meta-tail');
        return tail ? { text: tail.textContent, whole: tail.scrollWidth <= tail.clientWidth + 1 && tail.getBoundingClientRect().right <= m.getBoundingClientRect().right + 1 } : null;
      }),
    );
    check(tails.length === 2 && tails[0]?.text === ' · 3:02' && tails.every((x) => x?.whole), `${label}: a result's length shows whole beside a long channel name`, JSON.stringify(tails));
    check(searched?.method === 'POST' && /q=light\+film/.test(searched.body ?? '') && !/light/.test(searched.url), `${label}: the words go in the POST body, never in the address`, JSON.stringify(searched));
    // Card SR2: each row has a clear "＋ Queue" beside it; the Test Lab lists both.
    const offer = JSON.parse((await page.evaluate(async () => (await window.__swmLab.run('search.results')).text)).replace(/^[^{]*/, ''));
    const queueWord = lang === 'tr' ? '＋ Sıraya' : '＋ Queue';
    const min = phone ? 44 : 24;
    const okRows = offer.open && offer.rows.length === 2 && offer.rows.every((r) => r.queue === queueWord && Number(r.queueSize.split('×')[0]) >= min && Number(r.queueSize.split('×')[1]) >= min && Number(r.playSize.split('×')[1]) >= min);
    check(okRows, `${label}: search.results — every row plays on a tap and has "${queueWord}" (≥ ${min} px)`, JSON.stringify(offer));
    // A tap on the row plays it now.
    await page.click('#search-results .search-row .search-main');
    const played = await page
      .waitForFunction((id) => [...document.querySelectorAll('iframe')].some((f) => f.src.includes(`player.vimeo.com/video/${id}`)), VIMEO_ITEMS[0].id, { timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    check(played, `${label}: a tap on the row plays it in our Vimeo player`);
    // "＋ Queue" on the other row: queued, nothing else changes, the list stays open with its words.
    await showSearch();
    await page.fill('#media-input', 'light film');
    await page.press('#media-input', 'Enter');
    await page.waitForSelector('#search-results:not([hidden]) .search-row');
    await page.click('#search-results .search-row:nth-child(2) .search-queue');
    // The button says "Added" at once, the count comes back from the server: wait for it, not for a fixed time.
    await page.waitForFunction(() => /1/.test(document.getElementById('queue-count')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {});
    const queued = await page.evaluate((id) => ({
      button: document.querySelector('#search-results .search-row:nth-child(2) .search-queue')?.textContent,
      open: !document.getElementById('search-results').hidden,
      words: document.getElementById('media-input').value,
      count: document.getElementById('queue-count')?.textContent,
      stillFirst: [...document.querySelectorAll('iframe')].some((f) => f.src.includes(`player.vimeo.com/video/${id}`)),
    }), VIMEO_ITEMS[0].id);
    await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-queued.png` });
    const added = lang === 'tr' ? '✓ Eklendi' : '✓ Added';
    check(queued.button === added && queued.open && queued.words === 'light film' && /1/.test(queued.count ?? '') && queued.stillFirst, `${label}: "${queueWord}" queues it without playing; the list stays open`, JSON.stringify(queued));
    await page.keyboard.press('Escape');

    // 3. Search the web: one new tab with the words; back in the room, the "paste the link" hint.
    await showSearch();
    await page.click('#media-sources');
    await page.waitForSelector('#sources-pop:not([hidden])');
    await page.click('.sources-tile[data-source="web"]');
    await page.fill('#media-input', 'cat video');
    const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), page.press('#media-input', 'Enter')]);
    const opened = tab ? new URL(tab.url() === 'about:blank' ? (await tab.waitForURL(/google\.com/, { timeout: 5000 }).catch(() => null), tab.url()) : tab.url()) : null;
    check(!!opened && opened.hostname === 'www.google.com' && opened.pathname === '/search' && opened.searchParams.get('q') === 'cat video' && [...opened.searchParams.keys()].join() === 'q', `${label}: "Search the web" opens one tab with just the words`, opened?.toString());
    if (tab) await tab.close();
    await page.bringToFront();
    await page.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      dispatchEvent(new Event('focus'));
    });
    const hint = await page.waitForFunction(() => document.querySelector('.hint-bubble')?.textContent, null, { timeout: 4000 }).then((h) => h.jsonValue()).catch(() => '');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-paste.png` });
    check(/link/i.test(hint) && (await page.evaluate(() => document.activeElement?.id)) === 'media-input', `${label}: back in the room, a hint says to paste the link and the box has focus`, hint);

    // 5. Without the Vimeo secret (the real server here): the tile says "not available yet", a search says so too.
    stubVimeo = false;
    await page.reload();
    await page.waitForSelector('.room');
    await page.waitForTimeout(600);
    await showSearch();
    await page.click('#media-sources');
    await page.waitForFunction(() => document.querySelector('.sources-tile[data-source="vimeo"]')?.classList.contains('off'), null, { timeout: 5000 }).catch(() => {});
    await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-vimeo-off.png` });
    const off = await page.evaluate(() => document.querySelector('.sources-tile[data-source="vimeo"]')?.textContent ?? '');
    check(lang === 'tr' ? /Henüz kullanılamıyor/.test(off) : /Not available yet/.test(off), `${label}: no Vimeo secret → the tile says "not available yet"`, off);
    await page.click('.sources-tile[data-source="vimeo"]');
    await page.fill('#media-input', 'anything');
    await page.press('#media-input', 'Enter');
    const note = await page.waitForFunction(() => document.querySelector('#search-results .search-note:not(.muted)')?.textContent, null, { timeout: 8000 }).then((h) => h.jsonValue()).catch(() => '');
    check(/Vimeo/.test(note) && /⠿/.test(note), `${label}: a Vimeo search without the secret explains it and points to ⠿`, note);
    // A pasted link still plays whatever the source is.
    await page.fill('#media-input', 'https://vimeo.com/22439234');
    await page.click('#media-form button[value="load"]');
    const link = await page.waitForFunction(() => [...document.querySelectorAll('iframe')].some((f) => f.src.includes('player.vimeo.com/video/22439234')), null, { timeout: 10000 }).then(() => true).catch(() => false);
    check(link, `${label}: a pasted link still plays`);
    // Card SRC-DOCK: with a Vimeo or a YouTube video loaded, the picker takes the video's place and the video sits in
    // the side panel (above the message box), the same player, never covered; a frame player keeps ≥ 200 × 200.
    if (!phone) {
      const docked = async (what) => {
        const before = await page.evaluate(() => (window.__dockNode = document.querySelector('#player .slot:not(.spare) > *'), !!window.__dockNode));
        await page.click('#media-sources');
        await page.waitForSelector('#sources-pop:not([hidden])');
        await page.waitForTimeout(300); // wait-ok: two frames for the dock to follow its spot
        const p = await picker();
        const look = await page.evaluate(() => {
          const pl = document.getElementById('player').getBoundingClientRect();
          const pop = document.getElementById('sources-pop').getBoundingClientRect();
          const side = document.querySelector('.room > .side').getBoundingClientRect();
          const form = document.getElementById('chat-form').getBoundingClientRect();
          const top = document.elementFromPoint(pl.left + pl.width / 2, pl.top + pl.height / 2);
          return {
            inSide: pl.left >= side.left - 1 && pl.right <= side.right + 1,
            aboveBox: pl.bottom <= form.top + 1,
            covered: !top?.closest('#player'),
            overlapsPop: pop.left < pl.right && pl.left < pop.right && pop.top < pl.bottom && pl.top < pop.bottom,
            same: window.__dockNode === document.querySelector('#player .slot:not(.spare) > *'),
            w: Math.round(pl.width),
            h: Math.round(pl.height),
          };
        });
        await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-dock-${what}.png` });
        check(before && p.placement === 'video' && p.dock.docked && look.inSide && look.aboveBox && !look.covered && !look.overlapsPop && look.same && look.w >= 200 && look.h >= 200, `${label}: over a ${what} video the picker takes the video's place; the video plays on in the side panel above the message box (the same player, ≥ 200 × 200, nothing over it)`, JSON.stringify({ placement: p.placement, dock: p.dock, look }));
        await page.keyboard.press('Escape');
        const back = await page.evaluate(() => {
          const pl = document.getElementById('player').getBoundingClientRect();
          const t = document.getElementById('theater').getBoundingClientRect();
          return { inFrame: pl.left >= t.left - 1 && pl.right <= t.right + 1 && pl.top >= t.top - 1, spot: !!document.querySelector('.video-dock'), same: window.__dockNode === document.querySelector('#player .slot:not(.spare) > *') };
        });
        check(back.inFrame && !back.spot && back.same, `${label}: Esc closes the picker and the ${what} video goes back to its place (not re-created)`, JSON.stringify(back));
      };
      await docked('Vimeo');
      await page.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
      await page.click('#media-form button[value="load"]');
      await page.waitForFunction(() => document.querySelector('#player .slot:not(.spare) iframe')?.src.includes('youtube'), null, { timeout: 10000 }).catch(() => {});
      await docked('YouTube');
      // A hidden side panel (cinema, T) is shown for the time and hidden again on close.
      await page.evaluate(() => document.getElementById('side-toggle').click());
      const hidden = await page.evaluate(() => document.querySelector('.room').classList.contains('side-hidden'));
      // (Cinema mode's video covers the top row: the picker opens through the Test Lab, as ⠿ would.)
      await page.evaluate(() => window.__swmLab.run('sources.open'));
      await page.waitForSelector('#sources-pop:not([hidden])');
      const cinema = await picker();
      await page.keyboard.press('Escape');
      const after = await page.evaluate(() => document.querySelector('.room').classList.contains('side-hidden'));
      check(hidden && cinema.dock.docked && after, `${label}: with the side panel hidden the picker shows it for the time (video docked) and hides it again on close`, JSON.stringify({ hidden, docked: cinema.dock.docked, after }));
      if (after) await page.evaluate(() => document.getElementById('side-toggle').click());
      const lab = await page.evaluate(async () => (await window.__swmLab.run('sources.dock')).text);
      check(/"docked":true/.test(lab) && /"sameNode":true/.test(lab) && /"placement":"video"/.test(lab), `${label}: Test Lab sources.dock`, lab.slice(0, 200));
      await page.click('#media-sources');
      await page.waitForSelector('#sources-pop:not([hidden])');
      const yt = await picker();
      const covers = await page.evaluate(() => {
        const a = document.getElementById('sources-pop').getBoundingClientRect();
        const b = document.getElementById('player').getBoundingClientRect();
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      });
      await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-youtube.png` });
      check(!covers && yt.cols === 4 && !yt.scrolls && yt.onScreen, `${label}: with YouTube the picker never covers the player, 4 tiles a row, no scrollbar`, JSON.stringify({ yt, covers }));
      // 🎮 Games: closes and opens the games hall.
      await page.click('.sources-tile[data-source="games"]');
      const hall = await page.waitForSelector('#game-menu:not([hidden])', { timeout: 5000 }).then(() => true).catch(() => false);
      check(hall && (await page.isHidden('#sources-pop')), `${label}: 🎮 Games opens the games hall`);
      await page.keyboard.press('Escape');
    }
    // 6. ♪ TikTok (last: the TikTok plays in the Shorts view, which hides the link box): one tab on TikTok's search for the words; back in the room "📋 Paste and play" plays the copied link.
    await showSearch();
    await page.fill('#media-input', 'dance');
    await page.click('#media-sources');
    await page.waitForSelector('#sources-pop:not([hidden])');
    const [tk] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), page.click('.sources-tile[data-source="tiktok"]')]);
    const tkUrl = tk ? new URL(tk.url() === 'about:blank' ? (await tk.waitForURL(/tiktok\.com/, { timeout: 5000 }).catch(() => null), tk.url()) : tk.url()) : null;
    check(!!tkUrl && tkUrl.hostname === 'www.tiktok.com' && tkUrl.pathname === '/search' && tkUrl.searchParams.get('q') === 'dance', `${label}: ♪ TikTok opens TikTok's search for the words in a new tab`, tkUrl?.toString());
    check(/"source":"vimeo"/.test((await page.evaluate(async () => (await window.__swmLab.run('sources.state')).text))), `${label}: ♪ TikTok is a door, not a source (the pick stays)`);
    if (tk) await tk.close();
    await page.bringToFront();
    await page.evaluate((link) => navigator.clipboard.writeText(link), TIKTOK_LINK);
    await page.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      dispatchEvent(new Event('focus'));
    });
    const paste = await page.waitForSelector('#sources-paste:not([hidden])', { timeout: 4000 }).then(() => page.evaluate(() => {
      const b = document.getElementById('sources-paste');
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { text: b.textContent, h: Math.round(r.height), w: Math.round(r.width), focused: document.activeElement === b, onTop: b.contains(top), inView: r.top >= 0 && r.bottom <= innerHeight };
    })).catch(() => null);
    await page.screenshot({ path: `${OUT}/sources-${label}-${lang}-tiktok-back.png` });
    const pasteWord = lang === 'tr' ? 'Yapıştır ve oynat' : 'Paste and play';
    check(!!paste && paste.text.includes(pasteWord) && paste.h >= 44 && paste.focused && paste.onTop && paste.inView, `${label}: back from TikTok, a big "📋 ${pasteWord}" waits`, JSON.stringify(paste));
    await page.click('#sources-paste');
    const tkPlays = await page.waitForFunction(() => [...document.querySelectorAll('iframe')].some((f) => f.src.includes('tiktok.com/player/v1/6718335390845095173')), null, { timeout: 10000 }).then(() => true).catch(() => false);
    check(tkPlays && (await page.isHidden('#sources-paste')), `${label}: "📋 ${pasteWord}" plays the copied TikTok link and goes away`);

    // 4. The Test Lab hook.
    const lab = await page.evaluate(async () => (await window.__swmLab.run('sources.state')).text);
    check(/"source":"vimeo"/.test(lab) && /"last":\{"source":"tiktok","words":"","result":"pasted"/.test(lab), `${label}: sources.state reports the source and the last action`, lab);

    await ctx.close();
  }

  await run('computer', { viewport: { width: 1366, height: 768 } }, 'en', false);
  await run('phone', { ...devices['Pixel 7'] }, 'tr', true);

  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The ⠿ Sources picker ("What are we watching?") works');
  process.exit(fails ? 1 : 0);
})();
