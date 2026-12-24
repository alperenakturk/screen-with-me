// Eklentiyi derler: TypeScript dosyalarını tek tek paketler, manifest ve
// popup dosyalarını dist/ klasörüne kopyalar. Chrome'da "Paketlenmemiş öğe
// yükle" ile dist/ klasörü seçilir.
//
//   node build.mjs        → yayındaki siteye bağlanır
//   node build.mjs --dev  → yerel geliştirme sunucusuna (localhost:5173) bağlanır
//
// Since card ALT3 (owner, 27 Nov 2026) the one extension is the tab model: the room stays in its own tab and the film
// opens in a new tab beside it (the experimental Alt 1 "film window" build and the in-place overlay are gone).

import { build } from 'esbuild';
import { zipSync } from 'fflate';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readSiteConfig } from '../../scripts/site-config.mjs';
// Card STORE4: the product name and the store title / summary live in one place (a rename is one line there).
import { PRODUCT, listing } from '../../store/listing.mjs';

const dev = process.argv.includes('--dev');
// The site's address comes from site.config.json (card R3-3); aliases are other addresses of the same site.
const site = readSiteConfig();
const SITE_URL = dev ? 'http://localhost:5173' : site.origin;
const SITE_ALIASES = dev ? [] : site.aliases;
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const OUT = 'dist';

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

const common = {
  outdir: OUT,
  bundle: true,
  target: 'chrome110',
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  define: { __SITE_URL__: JSON.stringify(SITE_URL), __SITE_ALIASES__: JSON.stringify(SITE_ALIASES) },
  logLevel: 'info',
};
// Arka plan ES modülü olarak yüklenir; sayfalara eklenen betikler ise klasik
// betik olmak zorunda, onlar kendi içine kapalı (iife) paketlenir.
await build({ ...common, entryPoints: ['src/background.ts', 'src/popup.ts', 'src/shell.ts'], format: 'esm' });
await build({ ...common, entryPoints: ['src/content.ts', 'src/site-bridge.ts', 'src/fullscreen-guard.ts'], format: 'iife' });

const siteMatches = dev
  ? ['http://localhost:5173/*', 'http://localhost:8787/*']
  : [SITE_URL, ...SITE_ALIASES].map((origin) => `${origin}/*`);

const manifest = {
  manifest_version: 3,
  // The store's title and summary come from here, per language (`_locales/<lang>/messages.json`, written below from
  // store/listing.mjs; the summary is at most 132 characters, scripts/store-listing.mjs checks it).
  name: dev ? `${PRODUCT} (dev)` : '__MSG_extName__',
  short_name: PRODUCT,
  version: pkg.version,
  description: '__MSG_extDescription__',
  default_locale: 'en',
  // WebSocket trafiğinin service worker'ı açık tutması Chrome 116'dan beri var.
  minimum_chrome_version: '116',
  homepage_url: `${site.origin}/extension.html`,
  // Simgeler: node scripts/make-icons.mjs ile üretilir (static/ içinde).
  icons: { 16: 'icon16.png', 32: 'icon32.png', 48: 'icon48.png', 128: 'icon128.png' },
  // Card ALT3: no `offscreen` any more: voice and cameras run in the room's own tab (the film tab's layer mirrors it).
  // scripting (0.9.91.20): right after a fresh install the site bridge goes into the open tabs of our site, so the
  // room the person came from sees the extension without a reload (no new warning: host access is already asked).
  permissions: ['storage', 'scripting'],
  host_permissions: ['<all_urls>'],
  // Film sayfasının üstüne açılan oda katmanı (kabuk): içinde sitenin oda sayfası çalışır.
  // use_dynamic_url (card STORE3 / SEC6-3): a page can't probe chrome-extension://<id>/shell.html to learn the
  // extension is installed; content.ts gets the per-session address from chrome.runtime.getURL.
  // Only the overlay's page: it loads its own shell.js, a web page can't (E9-7).
  web_accessible_resources: [{ resources: ['shell.html'], matches: ['<all_urls>'], use_dynamic_url: true }],
  // E9-2 (review 9): the overlay's page may show nothing but our room pages, whoever navigates its frame: a film page can
  // send that nested frame anywhere, and Chrome checks this policy then too.
  content_security_policy: { extension_pages: `script-src 'self'; object-src 'self'; frame-src ${SITE_URL}/r/` },
  background: { service_worker: 'background.js', type: 'module' },
  action: {
    default_popup: 'popup.html',
    default_title: PRODUCT,
    default_icon: { 16: 'icon16.png', 32: 'icon32.png' },
  },
  content_scripts: [
    {
      matches: ['<all_urls>'],
      exclude_matches: siteMatches,
      js: ['content.js'],
      all_frames: true,
      match_about_blank: true,
      // Card NIGHT1: also frames a page builds from a blob: (or data:) address, matched by the page that made them (a
      // player that writes its own frame from a blob ran without us). Our own site stays excluded the same way.
      match_origin_as_fallback: true,
      // Erken çalışır: katman ve video yerleşimi sayfa çizilirken hazır olsun.
      run_at: 'document_start',
    },
    // fullscreen-guard.js is not listed here: background.ts injects it only into a room tab's frames (card STORE3).
    {
      matches: siteMatches,
      js: ['site-bridge.js'],
      run_at: 'document_start',
    },
  ],
};
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
cpSync('static', OUT, { recursive: true });
for (const [lang, text] of Object.entries(listing)) {
  mkdirSync(`${OUT}/_locales/${lang}`, { recursive: true });
  const messages = {
    extName: { message: text.title, description: 'The store title (store/listing.mjs).' },
    extDescription: { message: text.summary, description: 'The store summary, at most 132 characters (store/listing.mjs).' },
  };
  writeFileSync(`${OUT}/_locales/${lang}/messages.json`, JSON.stringify(messages, null, 2));
}
console.log(`\n✓ ${OUT}/ hazır (${dev ? 'geliştirme' : 'yayın'}: ${SITE_URL})`);

// Yayın sürümü, arkadaşların siteden indirebilmesi için zip'lenip sitenin
// public klasörüne konur (site/extension.html sayfasındaki indirme linki).
if (!dev) {
  // Alt klasörler de (avatars/) zip'e girsin.
  const files = {};
  for (const name of readdirSync(OUT, { recursive: true })) {
    const path = String(name).replace(/\\/g, '/');
    if (statSync(`${OUT}/${path}`).isFile()) files[path] = readFileSync(`${OUT}/${path}`);
  }
  writeFileSync('../web/public/screenwithme-extension.zip', zipSync(files, { level: 9 }));
  writeFileSync('../web/public/extension-version.json', JSON.stringify({ version: pkg.version }));
  console.log('✓ ../web/public/screenwithme-extension.zip yazıldı');
}
