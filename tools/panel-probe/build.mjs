// PNL0 throwaway probe: writes two unpacked variants and one zip the owner downloads.
// Run from the repo root: node tools/panel-probe/build.mjs
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';

const here = import.meta.dirname;
const src = join(here, 'src');
const out = join(here, 'dist');
const zipPath = join(here, '../../apps/web/public/probe/panel-probe.zip');

const base = {
  manifest_version: 3,
  name: 'Seatlit panel probe (test only)',
  version: '0.0.1',
  description: 'Throwaway test of the browser side panel. Not the Seatlit extension.',
  icons: { 48: 'icon.png' },
  action: { default_title: 'Panel probe', default_icon: 'icon.png' },
  background: { service_worker: 'background.js' },
  side_panel: { default_path: 'panel.html' },
  permissions: ['sidePanel', 'storage'],
  content_scripts: [{ matches: ['https://plyr.io/*', 'https://videojs.com/*'], js: ['content.js'] }],
  web_accessible_resources: [{ resources: ['card.html'], matches: ['https://plyr.io/*', 'https://videojs.com/*'] }],
};
const variants = {
  'panel-probe-optional': { ...base, optional_host_permissions: ['<all_urls>'] },
  'panel-probe-all-urls': { ...base, name: base.name + ' · all-urls', host_permissions: ['<all_urls>'] },
};

rmSync(out, { recursive: true, force: true });
const files = {};
for (const [dir, manifest] of Object.entries(variants)) {
  mkdirSync(join(out, dir), { recursive: true });
  for (const f of readdirSync(src)) {
    const data = readFileSync(join(src, f));
    writeFileSync(join(out, dir, f), data);
    files[`${dir}/${f}`] = new Uint8Array(data);
  }
  const m = new TextEncoder().encode(JSON.stringify(manifest, null, 2));
  writeFileSync(join(out, dir, 'manifest.json'), m);
  files[`${dir}/manifest.json`] = m;
}
files['README.txt'] = new Uint8Array(readFileSync(join(here, 'README.txt')));
mkdirSync(join(zipPath, '..'), { recursive: true });
// Fixed mtime so the zip only changes when the files do.
writeFileSync(zipPath, zipSync(files, { level: 9, mtime: new Date('2026-11-26T00:00:00Z') }));
console.log('wrote', zipPath);
