// Card SIMP1 (owner, 10 Nov 2026): a calmer room screen and Settings in categories. Grew from card 6b's settings-solo
// check (a section's rows must not wrap word by word or scroll inside the dialog). At phone, tablet, laptop and desktop
// sizes, in English and Turkish:
//   - the room screen has no footer line and no visible room name / people count (the name stays the page's heading
//     for screen readers); the join screen has no footer line, its links sit behind ⓘ;
//   - ⚙️ opens Settings with the category list beside it, the same order everywhere (Me · My screen · Room · Room rules
//     · Film time · Sound & camera · About); "⋯ More" items open at their own category;
//   - every category fits without scrolling inside (Room rules in two groups, Playback / In the room), no row title
//     wraps over 2 lines (computer sizes);
//   - the moved items are there: Room shows the room's name and count, Me has "Move to another device", About shows
//     the version and the privacy / terms links, Sound & camera has the "Who sees what" link to the privacy policy's
//     voice section; the profile menu no longer has "Move to another device";
//   - there is no IP notice: "Join voice" goes straight to the pre-join check.
//
//   NODE_PATH=$(npm root -g) node scripts/harness/settings/run.cjs [site]   (site default http://localhost:8787)
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};

const ORDER = ['me', 'view', 'room', 'rules', 'schedule', 'sound', 'about'];

const MEASURE = () => {
  const dialog = document.querySelector('#settings-dialog .settings-window');
  const main = document.querySelector('#settings-dialog .settings-main');
  const nav = document.querySelector('#settings-dialog .settings-nav');
  const sec = [...document.querySelectorAll('#settings-dialog .settings-sec')].find((s) => !s.hidden);
  const d = dialog.getBoundingClientRect();
  const lines = (el) => {
    const r = el.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
    return Math.round(r.height / lh);
  };
  const titles = [...sec.querySelectorAll('.set-row .set-text > b')].filter((b) => b.getBoundingClientRect().height > 0);
  return {
    dialog: { w: Math.round(d.width), top: Math.round(d.top), bottom: Math.round(d.bottom) },
    sec: sec.dataset.sec,
    nav: getComputedStyle(nav).display !== 'none' && nav.getBoundingClientRect().height > 0,
    order: [...nav.querySelectorAll('[data-sec]')].filter((b) => !b.hidden).map((b) => b.dataset.sec),
    worst: titles.reduce((m, b) => Math.max(m, lines(b)), 0),
    worstText: titles.sort((a, b) => lines(b) - lines(a))[0]?.textContent ?? '',
    over: Math.max(main.scrollHeight - main.clientHeight, dialog.scrollHeight - dialog.clientHeight, nav.scrollWidth - nav.clientWidth),
    vh: innerHeight,
  };
};

const SIZES = [
  ['phone', { ...devices['iPhone 13'] }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ['laptop', { viewport: { width: 1366, height: 768 } }],
  ['desktop', { viewport: { width: 1920, height: 1080 } }],
];

(async () => {
  const browser = await chromium.launch();
  for (const lang of ['en', 'tr']) {
    for (const [size, options] of SIZES) {
      const where = `${lang} ${size}`;
      const ctx = await browser.newContext(options);
      await ctx.addInitScript((lang) => {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', lang);
        localStorage.setItem('opt:autoInvite', '0');
        localStorage.setItem('extUpdateSeen', '9');
      }, lang);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => check(false, `${where}: no page error`, e.message));
      await page.goto(`${SITE}/r/set${Math.random().toString(36).slice(2, 7)}`);
      await page.waitForSelector('#name');

      // The join screen: no footer line; card P-LEGAL-A: privacy and terms visible under the name field (not behind ⓘ).
      const join = await page.evaluate(() => {
        const name = document.querySelector('#name').getBoundingClientRect();
        const line = document.querySelector('.join-legal')?.getBoundingClientRect();
        return { href: document.querySelector('#join-privacy')?.getAttribute('href'), terms: document.querySelector('#join-terms')?.getAttribute('href'), under: !!line && line.top >= name.bottom - 1 && line.height > 0 && line.bottom <= innerHeight };
      });
      check(!(await page.isVisible('.footer')) && (await page.isVisible('#join-privacy')) && (await page.isVisible('#join-terms')) && join.under && join.href === `/privacy.html?lang=${lang}` && join.terms === `/terms.html?lang=${lang}`, `${where} join: no footer line; privacy and terms show under the name field, in the page language`, join);

      await page.fill('#name', 'Alex');
      await page.click('#name-form button.primary');
      await page.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 20000 });
      await page.waitForTimeout(800);

      // The room screen: no footer line, no visible name or count (the name is still the heading for screen readers).
      const top = await page.evaluate(() => {
        const name = document.querySelector('.room-title-name');
        const count = document.querySelector('.room-title-count');
        const seen = (el) => !!el && el.getBoundingClientRect().width > 2 && el.getBoundingClientRect().height > 2;
        return { name: seen(name), count: seen(count), heading: name?.tagName === 'H1' && (name.textContent ?? '').length > 0, version: document.querySelector('.footer-version')?.textContent?.trim() ?? '' };
      });
      check(!(await page.isVisible('.footer')), `${where} room: the footer line is gone`);
      check(!top.name && !top.count && top.heading, `${where} room: the name and count are not shown (the heading stays for screen readers)`, top);
      check(!(await page.isVisible('#profile-move')) && !(await page.$('#profile-move')), `${where} room: the profile menu has no "Move to another device"`);
      check(!(await page.$('#voice-ip')), `${where} room: no "people in voice can see your IP" line`);

      // PH1: a phone has no settings window: the Me tab holds every category as a card, in the same order.
      if (size === 'phone') {
        await page.getByRole('tab', { name: lang === 'tr' ? 'Ben' : 'Me', exact: true }).click();
        await page.waitForTimeout(300);
        const me = await page.evaluate(() => ({
          order: [...document.querySelectorAll('.ph-me .settings-sec')].map((x) => x.dataset.sec),
          shown: [...document.querySelectorAll('.ph-me .settings-sec')].every((x) => x.getBoundingClientRect().height > 0),
          dialog: !document.getElementById('settings-dialog')?.hidden && !!document.querySelector('#settings-dialog[open]'),
          roomName: document.getElementById('settings-room-name')?.textContent ?? '',
          version: document.getElementById('settings-version')?.textContent ?? '',
        }));
        check(JSON.stringify(me.order) === JSON.stringify(['me', 'room', 'sound', 'about']) && me.shown && !me.dialog, `${where}: the Me tab shows me, room, sound and about, no window`, me);
        check(me.roomName.length > 0 && me.roomName === (await page.textContent('.room-title-name')) && /^v\d/.test(me.version), `${where}: Me tab → Room has the room's name, About the version`, me);
        // The phone essentials only: no Speed, Recap, Film time, Room rules, font or "move to another device".
        const extra = await page.evaluate(() => ['#opt-font', '#opt-start', '#opt-hostonly', '#settings-move', '#opt-soundvolume', '#recap-open'].filter((sel) => {
          const n = document.querySelector(`.ph-me ${sel}`);
          return !!n && n.getBoundingClientRect().height > 0;
        }));
        check(extra.length === 0, `${where}: the Me tab holds only the essentials`, extra);
        await ctx.close();
        continue;
      }

      // ⚙️ opens Settings with the categories beside it.
      const openSettings = () => page.click('#settings-open');
      await openSettings();
      await page.waitForSelector('#settings-dialog:not([hidden])');
      await page.waitForTimeout(250);
      const first = await page.evaluate(MEASURE);
      check(first.sec === 'view' && first.nav, `${where}: ⚙️ opens "My screen" with the category list beside it`, { sec: first.sec, nav: first.nav });
      check(JSON.stringify(first.order) === JSON.stringify(ORDER), `${where}: the categories in the same order everywhere (host sees Film time)`, first.order);
      for (const sec of ORDER) {
        await page.click(`#settings-dialog .settings-nav [data-sec="${sec}"]`);
        await page.waitForTimeout(120);
        const m = await page.evaluate(MEASURE);
        check(m.sec === sec, `${where} ${sec}: the right category shows`, m.sec);
        check(m.over <= 1 && m.dialog.top >= 0 && m.dialog.bottom <= m.vh + 1, `${where} ${sec}: fits without scrolling inside`, { over: m.over, ...m.dialog, vh: m.vh });
        if (size === 'laptop' || size === 'desktop') check(m.worst <= 2, `${where} ${sec}: no row title wraps over 2 lines`, { lines: m.worst, title: m.worstText });
        // UI6a: a range slider has no box padding or border (the global input rule squeezed the track, so the fill
        // looked full before 100 % and not empty at 0 %); the thumb then sits at the ends at 0 and 100.
        if (sec === 'sound') {
          const bad = await page.evaluate(() => [...document.querySelectorAll('input[type="range"]')].filter((r) => {
            const s = getComputedStyle(r);
            return ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].some((k) => parseFloat(s[k]) !== 0) || (r.getBoundingClientRect().height > 0 && r.getBoundingClientRect().height < 24);
          }).map((r) => r.id || r.className));
          check(bad.length === 0, `${where} sound: range sliders have no padding or border (fill matches the thumb), ≥ 24 px to hit`, bad);
        }
        // Room rules in two groups (Planner's pick C): the other group fits too, and each shows only its own rows.
        if (sec === 'rules') {
          await page.click('.rules-groups [data-rules="room"]');
          const r = await page.evaluate(MEASURE);
          const rows = await page.evaluate(() => [...document.querySelectorAll('.rules-box .set-row')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.dataset.group));
          check(r.over <= 1 && rows.length === 6 && rows.every((g) => g === 'room'), `${where} rules → In the room: its six rows (FD1 added "Only the host can start a feed"), no scrolling`, { over: r.over, rows });
          await page.click('.rules-groups [data-rules="play"]');
        }
      }

      // What moved in is there.
      const moved = await page.evaluate(() => ({
        roomName: document.getElementById('settings-room-name')?.textContent ?? '',
        heading: document.querySelector('.room-title-name')?.textContent ?? '',
        count: document.getElementById('settings-room-count')?.textContent ?? '',
        move: !!document.getElementById('settings-move'),
        version: document.getElementById('settings-version')?.textContent ?? '',
        privacy: document.getElementById('about-privacy')?.getAttribute('href'),
        terms: document.getElementById('about-terms')?.getAttribute('href'),
        whoSees: document.getElementById('settings-who-sees')?.getAttribute('href'),
        placeholder: document.getElementById('save-name')?.getAttribute('placeholder') ?? '',
      }));
      check(moved.roomName.length > 0 && moved.roomName === moved.heading && /1/.test(moved.count), `${where}: Room shows the room's name and "1 person"`, moved);
      // QA4 (QA-11): the name box's example is a fixed one, never the room's own name shown right above it.
      check(!!moved.placeholder && !moved.placeholder.includes(moved.roomName), `${where}: the name box's example is not the room's own name`, moved);
      // QA26 (27 Nov sweep): the room's "one-time / saved" line is a helper line, muted like the others (it was full white).
      const tone = await page.evaluate(() => {
        const status = document.getElementById('save-status');
        return { status: status && getComputedStyle(status).color, text: getComputedStyle(document.body).color };
      });
      check(!!tone.status && tone.status !== tone.text, `${where}: Room's one-time / saved line is muted, not the full text colour`, tone);
      check(moved.move, `${where}: Me has "Move to another device"`);
      check(moved.version === top.version && /^v\d/.test(moved.version), `${where}: About shows the site's version`, moved.version);
      check(moved.privacy === `/privacy.html?lang=${lang}` && moved.terms === `/terms.html?lang=${lang}`, `${where}: About links privacy and terms in the page language`, moved);
      check(moved.whoSees === `/privacy.html?lang=${lang}#${lang === 'tr' ? 'voice-tr' : 'voice'}`, `${where}: Sound & camera links the policy's voice section`, moved.whoSees);
      await page.keyboard.press('Escape');

      // "⋯ More" items open at their own category (computer sizes have the top-bar menu).
      if (await page.isVisible('#room-more')) {
        for (const [icon, sec] of [['⏰', 'schedule'], ['💾', 'room'], ['👑', 'rules']]) {
          await page.click('#room-more');
          await page.click(`.room-more-pop .room-more-item:has-text("${icon}")`);
          await page.waitForSelector('#settings-dialog:not([hidden])');
          const m = await page.evaluate(MEASURE);
          check(m.sec === sec && m.nav, `${where}: ⋯ More ${icon} opens "${sec}" with the list beside it`, { sec: m.sec, nav: m.nav });
          await page.keyboard.press('Escape');
        }
      }

      // Me → Move to another device opens its window (two clicks from ⚙️).
      await openSettings();
      await page.click('#settings-dialog .settings-nav [data-sec="me"]');
      await page.click('#settings-move');
      const moveOpen = await page.waitForFunction(() => [...document.querySelectorAll('.dialog-backdrop:not([hidden]), dialog[open]')].some((d) => d.id !== 'settings-dialog'), null, { timeout: 6000 }).then(() => true, () => false);
      check(moveOpen && (await page.isHidden('#settings-dialog')), `${where}: Me → Move to another device opens its window`);
      await page.keyboard.press('Escape');
      await ctx.close();
    }
  }

  // Card SET1: About → "Reset this browser's Moviemigo data": Cancel keeps everything; Reset clears local and session
  // storage and the extension's mirrored copy (a stand-in for the extension's bridge answers the site's existing
  // store-hello / store-push messages and keeps its copy here, across the reload), then the page reloads fresh.
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const ext = {};
    await ctx.exposeBinding('__extStore', (_source, op, entries) => {
      if (op === 'push') for (const [k, e] of Object.entries(entries)) if (!ext[k] || ext[k].at < e.at) ext[k] = e;
      return ext;
    });
    await ctx.addInitScript(() => {
      // Like the bridge's content script at document_start: the mark is on <html> before the site's scripts run.
      const mark = () => document.documentElement && (document.documentElement.dataset.swmExtension = '9.9.9');
      if (!mark()) new MutationObserver((_, observer) => mark() && observer.disconnect()).observe(document, { childList: true });
      addEventListener('message', (event) => {
        const d = event.data;
        if (event.source !== window || d?.source !== 'screenwithme-site') return;
        if (d.type === 'store-hello') void window.__extStore('read').then((entries) => postMessage({ source: 'screenwithme-extension', type: 'store', entries }, location.origin));
        if (d.type === 'store-push') void window.__extStore('push', d.entries);
      });
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check(false, 'reset: no page error', e.message));
    const room = `setr${Math.random().toString(36).slice(2, 7)}`;
    await page.goto(`${SITE}/r/${room}`);
    await page.evaluate(() => {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
      localStorage.setItem('extUpdateSeen', '9');
      localStorage.setItem('searchSource', 'vimeo');
    });
    await page.reload();
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 20000 });
    await page.waitForTimeout(800);
    const before = await page.evaluate(() => ({ name: localStorage.getItem('name'), cid: localStorage.getItem('cid'), old: localStorage.getItem('searchSource'), session: sessionStorage.length }));
    check(before.name === 'Alex' && !!before.cid && before.old === null && before.session > 0 && ext.name?.v === 'Alex', 'reset: before, the name, browser id and the extension copy are kept; the old search pick is gone', { before, ext: ext.name });
    await page.click('#settings-open');
    await page.click('#settings-dialog .settings-nav [data-sec="about"]');
    const row = await page.evaluate(() => {
      const b = document.getElementById('settings-reset');
      const r = b?.getBoundingClientRect();
      return b ? { text: b.closest('.set-row').textContent, w: r.width, h: r.height } : null;
    });
    check(!!row && /Reset this browser's Moviemigo data/.test(row.text) && row.w >= 24 && row.h >= 24, 'reset: About has "Reset this browser\'s Moviemigo data"', row);
    await page.click('#settings-reset');
    await page.waitForSelector('.confirm-dialog');
    const dialog = await page.textContent('.confirm-dialog');
    check(/Start fresh on this browser\?/.test(dialog) && /Reset and reload/.test(dialog), 'reset: a confirm dialog asks first', dialog);
    await page.click('.confirm-dialog .confirm-actions .btn:not(.primary)');
    check((await page.evaluate(() => localStorage.getItem('name'))) === 'Alex' && !(await page.$('.confirm-dialog')), 'reset: Cancel keeps everything');
    await page.click('#settings-reset');
    await Promise.all([page.waitForEvent('load', { timeout: 15000 }), page.click('.confirm-dialog .btn.primary')]);
    await page.waitForSelector('#name', { timeout: 15000 });
    await page.waitForTimeout(1500);
    const after = await page.evaluate(() => {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      return { keys, name: document.getElementById('name').value, theme: localStorage.getItem('theme') };
    });
    const left = Object.entries(ext).filter(([, e]) => e.v !== '').map(([k]) => k);
    const stale = after.keys.filter((k) => ['name', 'tipsSeen', 'lastRoom', `me:${room}`, 'meRooms', 'opt:autoInvite', 'searchSource'].includes(k));
    check(after.name === '' && stale.length === 0, 'reset: after the reload the join step is empty and nothing old came back', { after, stale });
    check(!left.some((k) => ['name', 'cid', 'tipsSeen', `me:${room}`, 'meRooms', 'lastRoom'].includes(k)) && ext.name?.v === '', "reset: the extension's copy is emptied too", { left });
    check(after.keys.includes('cid') ? (await page.evaluate(() => localStorage.getItem('cid'))) !== before.cid : true, 'reset: the browser id starts fresh');
    await ctx.close();
  }

  // No IP notice: "Join voice" goes straight to the pre-join check (a fake microphone, on a computer).
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['microphone', 'camera'] });
    await ctx.addInitScript(() => {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/setv${Math.random().toString(36).slice(2, 7)}`);
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    await page.waitForSelector('#voice-join:not([hidden])', { timeout: 20000 });
    await page.click('#voice-join');
    const next = await page
      .waitForFunction(() => (document.querySelector('.voice-check') ? 'check' : document.querySelector('.ip-notice') ? 'notice' : null), null, { timeout: 8000 })
      .then((h) => h.jsonValue(), () => null);
    check(next === 'check', 'voice: "Join voice" opens the pre-join check, no IP notice first', next);
    await ctx.close();
  }

  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ Settings in categories; the room screen is calmer');
  process.exit(failed ? 1 : 0);
})();
