// Eklentiyi derler: TypeScript dosyalarını tek tek paketler, manifest ve
// popup dosyalarını dist/ klasörüne kopyalar. Chrome'da "Paketlenmemiş öğe
// yükle" ile dist/ klasörü seçilir.
//
//   node build.mjs        → yayındaki siteye bağlanır
//   node build.mjs --dev  → yerel geliştirme sunucusuna (localhost:5173) bağlanır
//   node build.mjs --alt window|tab  → card ALT1's experimental builds (film in a separate window / tab), into
//                                       dist-alt-<kind>/ and ../web/public/seatlit-alt-<kind>.zip; never for the store

import { build } from 'esbuild';
import { zipSync } from 'fflate';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readSiteConfig } from '../../scripts/site-config.mjs';

const dev = process.argv.includes('--dev');
// The site's address comes from site.config.json (card R3-3); aliases are other addresses of the same site.
const site = readSiteConfig();
const SITE_URL = dev ? 'http://localhost:5173' : site.origin;
const SITE_ALIASES = dev ? [] : site.aliases;
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const altAt = process.argv.indexOf('--alt');
const ALT = altAt > 0 ? process.argv[altAt + 1] : '';
if (ALT !== '' && ALT !== 'window' && ALT !== 'tab') throw new Error('--alt window|tab');
const OUT = ALT ? `dist-alt-${ALT}` : 'dist';
const ALT_NAMES = { window: 'Seatlit Alt 1 — film window', tab: 'Seatlit Alt 2 — film tab' };

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

const common = {
  outdir: OUT,
  bundle: true,
  target: 'chrome110',
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  define: { __SITE_URL__: JSON.stringify(SITE_URL), __SITE_ALIASES__: JSON.stringify(SITE_ALIASES), __ALT__: JSON.stringify(ALT) },
  logLevel: 'info',
};
// Arka plan ES modülü olarak yüklenir; sayfalara eklenen betikler ise klasik
// betik olmak zorunda, onlar kendi içine kapalı (iife) paketlenir.
await build({ ...common, entryPoints: ['src/background.ts', 'src/popup.ts', 'src/shell.ts', 'src/offscreen.ts', 'src/mic.ts'], format: 'esm' });
await build({ ...common, entryPoints: ['src/content.ts', 'src/site-bridge.ts', 'src/fullscreen-guard.ts'], format: 'iife' });

const siteMatches = dev
  ? ['http://localhost:5173/*', 'http://localhost:8787/*']
  : [SITE_URL, ...SITE_ALIASES].map((origin) => `${origin}/*`);

const manifest = {
  manifest_version: 3,
  // Mağazadaki başlık ve özet buradan gelir (özet en fazla 132 karakter).
  name: ALT ? `${ALT_NAMES[ALT]}${dev ? ' (dev)' : ''}` : dev ? 'Seatlit (dev)' : 'Seatlit – Watch Videos Together in Sync',
  short_name: ALT ? `Seatlit Alt ${ALT === 'window' ? 1 : 2}` : 'Seatlit',
  version: pkg.version,
  description: ALT
    ? `Experimental (not for the store): the room stays in its own tab, the film opens in a separate ${ALT}. Turn off the other Seatlit extensions while testing.`
    : "A watch party for any site: everyone's video stays in sync, with chat, emoji reactions and voice. Free, no account needed.",
  // WebSocket trafiğinin service worker'ı açık tutması Chrome 116'dan beri var.
  minimum_chrome_version: '116',
  homepage_url: `${site.origin}/extension.html`,
  // Simgeler: node scripts/make-icons.mjs ile üretilir (static/ içinde).
  icons: { 16: 'icon16.png', 32: 'icon32.png', 48: 'icon48.png', 128: 'icon128.png' },
  // offscreen: film sayfasındaki sesli sohbet görünmeyen bir eklenti sayfasında çalışır (izin eklentinin adına).
  // scripting (0.9.91.20): right after a fresh install the site bridge goes into the open tabs of our site, so the
  // room the person came from sees the extension without a reload (no new warning: host access is already asked).
  permissions: ['storage', 'offscreen', 'scripting'],
  host_permissions: ['<all_urls>'],
  // Film sayfasının üstüne açılan oda katmanı (kabuk): içinde sitenin oda sayfası çalışır.
  // use_dynamic_url (card STORE3 / SEC6-3): a page can't probe chrome-extension://<id>/shell.html to learn the
  // extension is installed; content.ts gets the per-session address from chrome.runtime.getURL.
  web_accessible_resources: [{ resources: ['shell.html', 'shell.js'], matches: ['<all_urls>'], use_dynamic_url: true }],
  background: { service_worker: 'background.js', type: 'module' },
  action: {
    default_popup: 'popup.html',
    default_title: ALT ? ALT_NAMES[ALT] : 'Seatlit',
    default_icon: { 16: 'icon16.png', 32: 'icon32.png' },
  },
  content_scripts: [
    {
      matches: ['<all_urls>'],
      exclude_matches: siteMatches,
      js: ['content.js'],
      all_frames: true,
      match_about_blank: true,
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
// Card ALT1: the Alt builds have their own icons (a "1" / "2" badge), so they look different beside the normal one.
if (ALT) cpSync(`static-alt/${ALT}`, OUT, { recursive: true });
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
  if (ALT) {
    writeFileSync(`../web/public/seatlit-alt-${ALT}.zip`, zipSync(files, { level: 9 }));
    console.log(`✓ ../web/public/seatlit-alt-${ALT}.zip yazıldı`);
    process.exit(0);
  }
  writeFileSync('../web/public/screenwithme-extension.zip', zipSync(files, { level: 9 }));
  writeFileSync('../web/public/extension-version.json', JSON.stringify({ version: pkg.version }));
  console.log('✓ ../web/public/screenwithme-extension.zip yazıldı');
}
